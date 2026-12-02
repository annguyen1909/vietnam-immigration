import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { prisma } from '@/lib/prisma';
import { findAccountByEmail, hashPassword, validateSession } from '@/lib/auth';
import { landingSourceFromRequest } from '@/lib/landingSource';
import { getServiceFee } from '@/lib/serviceFee';
import { getDiscountedServiceFee } from '@/lib/groupDiscount';
import { resolveUrgencyFeePerPax, type UrgencyValue } from '@/lib/urgency';
import { buildAdditionalChargesDetails } from '@/lib/orderTotal';
import { isVietnamEntryAirport } from '@/data/vietnamEntryAirports';

const WEBSITE = 'Vietnam Local Site';

async function generateUniqueApplicationId(): Promise<string> {
  for (let attempt = 0; attempt < 20; attempt++) {
    const randomDigits = Math.floor(100000 + Math.random() * 900000).toString();
    const applicationId = `VN${randomDigits}`;

    const existingApplication = await prisma.application.findUnique({
      where: { applicationId },
      select: { id: true },
    });

    if (!existingApplication) {
      return applicationId;
    }
  }

  throw new Error('Could not generate a unique application ID');
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      destinationId,
      visaTypeId,
      passengerCount,
      stayingStart,
      stayingEnd,
      fullName,
      email,
      areaCode,
      phoneNumber,
      gender,
      portName,
      urgency,
    } = body;

    // Validate required fields
    if (!destinationId || !visaTypeId || !passengerCount) {
      return NextResponse.json({ error: 'Missing required visa details' }, { status: 400 });
    }

    if (!fullName || !email || !areaCode || !phoneNumber) {
      return NextResponse.json({ error: 'Missing required personal information' }, { status: 400 });
    }

    const portNameValue = typeof portName === 'string' ? portName.trim() : '';
    if (portNameValue && !isVietnamEntryAirport(portNameValue)) {
      return NextResponse.json({ error: 'Please select a valid arrival airport' }, { status: 400 });
    }

    const visaType = await prisma.visaType.findUnique({
      where: { id: visaTypeId },
      select: { fees: true },
    });

    if (!visaType || !visaType.fees) {
      return NextResponse.json({ error: 'Visa type not found or fee not set' }, { status: 400 });
    }

    // Get dynamic service fee from database, minus the automatic group discount (2+ travelers)
    const baseServiceFeePerPax = await getServiceFee(destinationId, visaTypeId);
    const serviceFeePerPax = getDiscountedServiceFee(baseServiceFeePerPax, passengerCount);

    // Calculate total: (visa fee × passenger count) + (service fee × passenger count)
    const governmentFeePerPax = visaType.fees;
    const governmentFee = governmentFeePerPax * passengerCount;
    const serviceFee = serviceFeePerPax * passengerCount;
    const urgencyFeePerPax = await resolveUrgencyFeePerPax(
      (urgency as UrgencyValue) || '',
      async (name) => {
        try {
          const addon = await prisma.addOnConfig.findFirst({
            where: {
              type: { equals: 'urgency', mode: 'insensitive' },
              name,
              isActive: true,
            },
            select: { pricePerPax: true },
          });
          return addon?.pricePerPax ?? null;
        } catch {
          return null;
        }
      }
    );
    const urgencyFee = urgencyFeePerPax * passengerCount;
    const total = governmentFee + serviceFee + urgencyFee;

    let account = await findAccountByEmail(email, WEBSITE);

    if (!account) {
      const hashedPassword = await hashPassword(randomUUID());
      account = await prisma.account.create({
        data: {
          email: email.toLowerCase(),
          fullName,
          areaCode,
          phoneNumber,
          gender: gender || 'Unknown',
          password: hashedPassword,
          websiteCreatedAt: WEBSITE,
        },
      });
    }

    // 2. Generate the application id in format VN + 6 unique random digits
    const newApplicationId = await generateUniqueApplicationId();

    const urgencyValue = (typeof urgency === 'string' ? urgency.trim() : '') as UrgencyValue;
    const passengerIds = Array.from({ length: passengerCount }, () => randomUUID());
    const additionalChargesDetails = buildAdditionalChargesDetails(
      passengerIds.map((id) => ({ id })),
      urgencyValue,
      urgencyFee
    );

    const application = await prisma.application.create({
      data: {
        applicationId: newApplicationId,
        destinationId,
        visaTypeId,
        passengerCount,
        stayingStart: stayingStart ? new Date(stayingStart) : null,
        stayingEnd: stayingEnd ? new Date(stayingEnd) : null,
        accountId: account.id,
        status: 'Lead Open',
        paymentStatus: 'Payment Required',
        total: total,
        additionalCharges: 0,
        ...(urgencyValue ? { urgency: urgencyValue } : {}),
        ...(additionalChargesDetails ? { additionalChargesDetails } : {}),
        portType: portNameValue ? 'Airport' : null,
        portName: portNameValue || null,
        landingSource: landingSourceFromRequest(request),
        // Initialize passengers with snapshot pricing (discounted service fee for groups)
        Passenger: {
          create: passengerIds.map((id) => ({
            id,
            originalGovernmentFee: governmentFeePerPax,
            originalServiceFee: serviceFeePerPax,
          })),
        },
      },
      include: {
        Passenger: {
          select: {
            id: true,
          },
        },
      },
    });

    return NextResponse.json({
      applicationId: application.applicationId,
      accountId: account.id,
      status: application.status,
      total: total,
      urgency: urgencyValue,
      portType: portNameValue ? 'Airport' : null,
      portName: portNameValue || null,
      passengerIds: application.Passenger.map((p) => p.id),
    });
  } catch (error) {
    console.error('Error creating application:', error);
    const message =
      error instanceof Error && process.env.NODE_ENV !== 'production'
        ? error.message
        : 'Failed to create application';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    // Get the current user session
    const sessionToken = request.cookies.get('session_token')?.value;

    if (!sessionToken) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const accountData = await validateSession(sessionToken);

    if (!accountData) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Fetch all applications for the current user
    const applications = await prisma.application.findMany({
      where: {
        accountId: accountData.id,
      },
      include: {
        VisaType: {
          select: {
            name: true,
            fees: true,
          },
        },
        Passenger: {
          select: {
            fullName: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return NextResponse.json({
      applications: applications.map((app) => ({
        id: app.id,
        applicationId: app.applicationId,
        status: app.status,
        paymentStatus: app.paymentStatus,
        passengerCount: app.passengerCount,
        stayingStart: app.stayingStart,
        stayingEnd: app.stayingEnd,
        createdAt: app.createdAt.toISOString(),
        updatedAt: app.updatedAt?.toISOString() || app.createdAt.toISOString(),
        total: app.total,
        VisaType: app.VisaType,
        Passenger: app.Passenger,
      })),
    });
  } catch (error) {
    console.error('Error fetching applications:', error);
    return NextResponse.json({ error: 'Failed to fetch applications' }, { status: 500 });
  }
}
