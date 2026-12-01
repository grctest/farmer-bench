/** Estimates parcel property taxes from assessed values and the simulation calendar. */
import { agAssessmentCentsPerAcre } from './calibrated-finance.ts';
import type { SimClock } from './clock.ts';
import { applyEffects } from './effects.ts';
import type { FarmState } from './state/types.ts';
import { propertyTaxLiabilityCents } from './tax.ts';

/** Land property tax cents per acre year, derived from the calibrated assessment band. */
export const PROVISIONAL_LAND_PROPERTY_TAX_CENTS_PER_ACRE_YEAR =
  agAssessmentCentsPerAcre();

/** Structured property tax activity exchanged between property tax callers. */
export interface PropertyTaxActivity {
  readonly state: FarmState;
  readonly accruedCents: number;
  readonly paymentDueCents: number;
  readonly paymentShortfallCents: number;
  readonly liabilityCents?: number;
  readonly propertyTaxLiabilityCents?: number;
}

// @lat: [[finance#Finance and capital#Obligations, tax, and bankruptcy]]
/** Accrues owned-land tax and pays the two canonical annual installments. */
export function applyPropertyTax(
  state: FarmState,
  clock: SimClock,
): PropertyTaxActivity {
  let next = state;
  let accruedCents = 0;
  const ownedAcres = next.land.parcels.reduce(
    (total, parcel) => total + (parcel.tenure === 'owned' ? parcel.acres : 0),
    0,
  );
  const liabilityCents = propertyTaxLiabilityCents(
    ownedAcres,
    PROVISIONAL_LAND_PROPERTY_TAX_CENTS_PER_ACRE_YEAR,
  );
  if (
    clock.day === 1 &&
    next.finance.propertyTaxAccrualYearIndex !== clock.yearIndex
  ) {
    accruedCents = liabilityCents;
    if (accruedCents > 0) {
      next = applyEffects(
        next,
        [
          {
            type: 'post',
            memo: `Annual owned-land property tax ${clock.yearIndex}`,
            entries: [
              {
                accountId: 'taxes',
                direction: 'debit',
                amountCents: accruedCents,
              },
              {
                accountId: 'taxes_payable',
                direction: 'credit',
                amountCents: accruedCents,
              },
            ],
          },
        ],
        clock,
      );
    }
    next = {
      ...next,
      finance: {
        ...next.finance,
        propertyTaxAccrualYearIndex: clock.yearIndex,
        propertyTaxAccruedCents: accruedCents,
        propertyTaxInstallmentsPaid: 0,
      },
    };
  }

  const paidInstallments = next.finance.propertyTaxInstallmentsPaid ?? 0;
  const dueInstallment =
    paidInstallments === 0 && clock.day >= 31
      ? 0
      : paidInstallments === 1 && clock.day >= 214
        ? 1
        : -1;
  if (
    next.finance.propertyTaxAccrualYearIndex !== clock.yearIndex ||
    dueInstallment < 0
  ) {
    return {
      state: next,
      accruedCents,
      paymentDueCents: 0,
      paymentShortfallCents: 0,
      liabilityCents,
      propertyTaxLiabilityCents: liabilityCents,
    };
  }

  const annualTaxCents = next.finance.propertyTaxAccruedCents ?? 0;
  const firstInstallmentCents = Math.ceil(annualTaxCents / 2);
  const paymentDueCents =
    dueInstallment === 0
      ? firstInstallmentCents
      : annualTaxCents - firstInstallmentCents;
  if (paymentDueCents === 0) {
    return {
      state: {
        ...next,
        finance: {
          ...next.finance,
          propertyTaxInstallmentsPaid: dueInstallment + 1,
        },
      },
      accruedCents,
      paymentDueCents,
      paymentShortfallCents: 0,
      liabilityCents,
      propertyTaxLiabilityCents: liabilityCents,
    };
  }

  const availableCreditCents = Math.max(
    0,
    next.finance.operatingLineCents - next.finance.debtCents,
  );
  const paymentShortfallCents = Math.max(
    0,
    paymentDueCents - next.finance.cashCents - availableCreditCents,
  );
  next = applyEffects(
    next,
    [
      {
        type: 'post',
        memo: `Owned-land property tax installment ${dueInstallment + 1}`,
        entries: [
          {
            accountId: 'taxes_payable',
            direction: 'debit',
            amountCents: paymentDueCents,
          },
          {
            accountId: 'cash',
            direction: 'credit',
            amountCents: paymentDueCents,
          },
        ],
      },
    ],
    clock,
  );
  next = {
    ...next,
    finance: {
      ...next.finance,
      propertyTaxInstallmentsPaid: dueInstallment + 1,
    },
  };
  return {
    state: next,
    accruedCents,
    paymentDueCents,
    paymentShortfallCents,
    liabilityCents,
    propertyTaxLiabilityCents: liabilityCents,
  };
}
