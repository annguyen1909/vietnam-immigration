import { NextRequest, NextResponse } from 'next/server';
import { Prisma, PrismaClient } from '../../../../../../generated/prisma';
import { AddOn } from '@/types/index';
import {
  buildAdditionalChargesDetails,
  computeFullOrderTotal,
  resolveUrgencyFeeTotal,
  sumInsuranceAddOns,
  syncPassengerFeeSnapshots,
} from '@/lib/orderTotal';
import { type UrgencyValue } from '@/lib/urgency';
import { countries } from '@/data/countries';
import { isNationalityCodeAllowed } from '@/lib/nationalityEligibility';

const prisma = new PrismaClient();

async function savePassengers(
  applicationId: string,
  body: {
    passengers?: Record<string, unknown>[];
    promotionAmount?: number;
    urgency?: string;
  }
) {
  const { passengers, promotionAmount, urgency: urgencyFromBody } = body;

  if (!passengers || !Array.isArray(passengers)) {
    return NextResponse.json(
      { error: 'Passengers data is required and must be an array' },
      { status: 400 }
    );
  }

  const passengersWithoutIds = passengers.filter((p) => !p.id);
  if (passengersWithoutIds.length > 0) {
    return NextResponse.json({ error: 'All passengers must have valid IDs' }, { status: 400 });
  }

  const application = await prisma.application.findUnique({
    where: { applicationId },
    include: {
      VisaType: {
        select: { allowedNationalities: true },
      },
      Passenger: {
        select: { id: true, originalGovernmentFee: true, originalServiceFee: true },
      },
    },
  });

  if (!application) {
    return NextResponse.json({ error: 'Application not found' }, { status: 404 });
  }

  const unsupportedNationality = passengers.find((passenger) => {
    const code = passenger.nationality;
    return (
      typeof code !== 'string' ||
      !countries.some((country) => country.code === code.toUpperCase()) ||
      !isNationalityCodeAllowed(application.VisaType.allowedNationalities, code)
    );
  });

  if (unsupportedNationality) {
    return NextResponse.json(
      { error: 'One or more passengers are not eligible for the selected Vietnam eVisa.' },
      { status: 400 }
    );
  }

  const effectiveUrgency = ((urgencyFromBody || application.urgency || '') as UrgencyValue) || '';

  if (
    application.paymentStatus === 'Payment Completed' ||
    !['Lead Open', 'Waiting for Payment'].includes(application.status)
  ) {
    return NextResponse.json(
      { error: 'Traveler details can only be changed before payment.' },
      { status: 409 }
    );
  }

  const ownedIds = new Set(application.Passenger.map((p) => p.id));
  const invalidPassenger = passengers.find((passengerData) => {
    const id = typeof passengerData.id === 'string' ? passengerData.id : '';
    const fullName =
      typeof passengerData.fullName === 'string' ? passengerData.fullName.trim() : '';
    const rawDob =
      typeof passengerData.dateOfBirth === 'string' ? passengerData.dateOfBirth.trim() : '';
    const parsedDob = rawDob ? new Date(rawDob) : null;
    return (
      !ownedIds.has(id) ||
      !fullName ||
      (rawDob && (!parsedDob || Number.isNaN(parsedDob.getTime())))
    );
  });

  if (invalidPassenger) {
    return NextResponse.json(
      { error: 'Please check each traveler’s full name, nationality, and date of birth.' },
      { status: 400 }
    );
  }

  const updatedPassengers = await Promise.all(
    passengers.map((passengerData) => {
      const addOns = passengerData.addOns as AddOn[] | undefined;
      const rawPassport =
        typeof passengerData.passportNumber === 'string' ? passengerData.passportNumber.trim() : '';
      const rawDob =
        typeof passengerData.dateOfBirth === 'string' ? passengerData.dateOfBirth.trim() : '';
      const rawGender = typeof passengerData.gender === 'string' ? passengerData.gender.trim() : '';
      return prisma.passenger.update({
        where: { id: passengerData.id as string },
        data: {
          fullName: (passengerData.fullName as string).trim(),
          nationality: getCountryNameFromCode(passengerData.nationality as string),
          passportNumber: rawPassport || null,
          dateOfBirth: rawDob ? new Date(rawDob) : null,
          gender: rawGender || null,
          status: 'active',
          addOns:
            addOns && addOns.length > 0
              ? (JSON.parse(JSON.stringify(addOns)) as Prisma.InputJsonValue)
              : Prisma.JsonNull,
        },
      });
    })
  );

  // Re-snapshot per-passenger fees (discounted service fee for groups) for unpaid orders
  if (application.paymentStatus !== 'Payment Completed') {
    await syncPassengerFeeSnapshots(application);
  }

  const insuranceCharges = sumInsuranceAddOns(updatedPassengers);
  const urgencyFeeTotal = await resolveUrgencyFeeTotal(
    effectiveUrgency,
    application.passengerCount || updatedPassengers.length || 1
  );
  const newTotal = await computeFullOrderTotal(application, effectiveUrgency, updatedPassengers);
  const additionalChargesDetails = buildAdditionalChargesDetails(
    updatedPassengers,
    effectiveUrgency,
    urgencyFeeTotal
  );

  const updateData: {
    status: string;
    total: number;
    urgency: string;
    additionalCharges: number;
    additionalChargesDetails?: Prisma.InputJsonValue;
    promotionAmount?: number;
  } = {
    status: 'Waiting for Payment',
    total: newTotal,
    urgency: effectiveUrgency,
    additionalCharges: insuranceCharges,
    additionalChargesDetails,
  };

  if (typeof promotionAmount === 'number' && !isNaN(promotionAmount)) {
    updateData.promotionAmount = promotionAmount;
  }

  await prisma.application.update({
    where: { applicationId },
    data: updateData,
  });

  return NextResponse.json({
    message: 'Passengers updated successfully',
    passengers: updatedPassengers,
    total: newTotal,
    urgency: effectiveUrgency,
    additionalCharges: insuranceCharges,
    ...(typeof promotionAmount === 'number' && !isNaN(promotionAmount) ? { promotionAmount } : {}),
  });
}

// Function to convert country code to full country name
function getCountryNameFromCode(code: string): string {
  const country = countries.find((c) => c.code === code.toUpperCase());
  return country ? country.name : code;
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ applicationId: string }> }
) {
  try {
    const { applicationId } = await params;
    const body = await request.json();
    return await savePassengers(applicationId, body);
  } catch (error) {
    console.error('Error updating passengers:', error);
    return NextResponse.json({ error: 'Failed to update passengers' }, { status: 500 });
  } finally {
    await prisma.$disconnect();
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ applicationId: string }> }
) {
  try {
    const { applicationId } = await params;
    const body = await request.json();
    return await savePassengers(applicationId, body);
  } catch (error) {
    console.error('Error updating passengers:', error);
    return NextResponse.json({ error: 'Failed to update passengers' }, { status: 500 });
  } finally {
    await prisma.$disconnect();
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ applicationId: string }> }
) {
  try {
    const { applicationId } = await params;
    const body = await request.json();
    const { passengers } = body as { passengers?: unknown };

    if (!Array.isArray(passengers) || passengers.length === 0) {
      return NextResponse.json({ error: 'Invalid passengers payload' }, { status: 400 });
    }

    const application = await prisma.application.findUnique({
      where: { applicationId },
      select: {
        id: true,
        Passenger: { select: { id: true } },
      },
    });

    if (!application) {
      return NextResponse.json({ error: 'Application not found' }, { status: 404 });
    }

    const ownedIds = new Set(application.Passenger.map((p) => p.id));
    const updates: {
      id: string;
      passportNumber: string;
      dateOfBirth: Date;
      gender: string;
    }[] = [];

    for (const item of passengers) {
      const p = item as Record<string, unknown>;
      const id = typeof p.id === 'string' ? p.id : '';
      const passportNumber = typeof p.passportNumber === 'string' ? p.passportNumber.trim() : '';
      const rawDob = typeof p.dateOfBirth === 'string' ? p.dateOfBirth.trim() : '';
      const parsedDob = rawDob ? new Date(rawDob) : null;
      const gender = typeof p.gender === 'string' ? p.gender.trim() : '';

      if (
        !id ||
        !ownedIds.has(id) ||
        !passportNumber ||
        !parsedDob ||
        Number.isNaN(parsedDob.getTime()) ||
        !gender
      ) {
        return NextResponse.json(
          {
            error: 'Please complete passport number, date of birth, and gender for each traveler.',
          },
          { status: 400 }
        );
      }

      updates.push({
        id,
        passportNumber,
        dateOfBirth: parsedDob,
        gender,
      });
    }

    const updatedPassengers = await prisma.$transaction(
      updates.map(({ id, passportNumber, dateOfBirth, gender }) =>
        prisma.passenger.update({
          where: { id, applicationId: application.id },
          data: { passportNumber, dateOfBirth, gender },
        })
      )
    );

    return NextResponse.json({
      message: 'Passenger passport details completed successfully',
      passengers: updatedPassengers,
    });
  } catch (error) {
    console.error('Error completing passenger passport details:', error);
    return NextResponse.json({ error: 'Failed to update passenger details' }, { status: 500 });
  } finally {
    await prisma.$disconnect();
  }
}
