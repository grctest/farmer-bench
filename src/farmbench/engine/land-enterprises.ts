/**
 * Reconsidered land enterprises with this-year cash flows.
 *
 * Conservation easements pay annual rent but take a field out of crop
 * production; hunting leases pay a smaller fee with a safety obligation.
 * Both are optional and bounded. Exchange brokerage, water-quality trading
 * and multi-decade forestry remain out of scope.
 */
import type { SimClock } from './clock.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import { FOUNDATION_BOUNDS } from './state/foundation-seams.ts';
import type { FarmState } from './state/types.ts';

// @lat: [[land-water#Reconsidered land enterprises]]
/** Published land enterprises with annual payment bands. */
export const LAND_ENTERPRISES = {
  conservation_easement: {
    label: 'Conservation easement',
    annualPaymentCentsPerAcre: 6_500,
    restrictsCropping: true,
    accountId: 'gov_payments',
    notice: 'Easement Stewardship',
  },
  hunting_lease: {
    label: 'Hunting lease',
    annualPaymentCentsPerAcre: 2_500,
    restrictsCropping: false,
    accountId: 'other_income',
    notice: 'Hunting Lease Safety',
  },
} as const;

/** One land enterprise id. */
export type LandEnterpriseId = keyof typeof LAND_ENTERPRISES;

/** Share of annual payment clawed back on early termination. */
export const EARLY_EXIT_CLAWBACK_SHARE = 0.2;

/** True when a string names a published land enterprise. */
export function isLandEnterpriseId(value: string): value is LandEnterpriseId {
  return Object.hasOwn(LAND_ENTERPRISES, value);
}

/** One bounded annual land-enterprise enrollment. */
export interface LandEnrollment {
  readonly id: string;
  readonly kind: LandEnterpriseId;
  readonly fieldId: string;
  readonly acres: number;
  readonly enrolledYearIndex: number;
  readonly enrolledDay: number;
  readonly annualPaymentCents: number;
  readonly expiresYearIndex: number;
}

/** Optional farm-level land-enterprise state. */
export interface LandEnterpriseState {
  readonly enrollments: readonly LandEnrollment[];
}

/** Augmentation: land enterprises are optional and canonically omitted. */
declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly landEnterprises?: LandEnterpriseState;
  }
}

/** Result of a land-enterprise action. */
export type LandEnterpriseResult =
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: {
        readonly enrollment: LandEnrollment;
        readonly amountCents: number;
      };
    }
  | { readonly ok: false; readonly code: string };

/** Enrolls field acres for one year and books the annual payment. */
export function enrollLandEnterprise(
  state: FarmState,
  fieldId: string,
  kind: LandEnterpriseId,
  acres: number,
  clock: SimClock,
): LandEnterpriseResult {
  const profile = LAND_ENTERPRISES[kind];
  if (profile === undefined) return { ok: false, code: 'UNKNOWN_PRODUCT' };
  const swept = sweepExpiredLandEnterprises(state, clock);
  const field = swept.fields.find((candidate) => candidate.id === fieldId);
  if (field === undefined) return { ok: false, code: 'UNKNOWN_FIELD' };
  if (!Number.isFinite(acres) || acres <= 0 || acres > field.acres) {
    return { ok: false, code: 'VALIDATION_ERROR' };
  }
  const enrollments = swept.extendedSystems?.landEnterprises?.enrollments ?? [];
  if (enrollments.length >= FOUNDATION_BOUNDS.maxLandEnrollments) {
    return { ok: false, code: 'RECORD_CAP_EXCEEDED' };
  }
  if (
    enrollments.some(
      (entry) =>
        entry.fieldId === fieldId && entry.expiresYearIndex >= clock.yearIndex,
    )
  ) {
    return { ok: false, code: 'PRECONDITION_FAILED' };
  }
  if (
    profile.restrictsCropping &&
    state.fields.some(
      (candidate) =>
        candidate.id === fieldId && candidate.enterpriseUse !== undefined,
    )
  ) {
    return { ok: false, code: 'PRECONDITION_FAILED' };
  }
  const annualPaymentCents = Math.round(
    acres * profile.annualPaymentCentsPerAcre,
  );
  const enrollment: LandEnrollment = {
    id: `LAND-${kind}-${clock.yearIndex}-${enrollments.length + 1}`,
    kind,
    fieldId,
    acres: Math.round(acres * 100) / 100,
    enrolledYearIndex: clock.yearIndex,
    enrolledDay: clock.day,
    annualPaymentCents,
    expiresYearIndex: clock.yearIndex + 1,
  };
  const ledger = postLedgerEntry(
    swept.ledger,
    clock,
    `${profile.label}: ${fieldId}`,
    [
      {
        accountId: profile.accountId,
        direction: 'credit',
        amountCents: annualPaymentCents,
      },
      {
        accountId: 'cash',
        direction: 'debit',
        amountCents: annualPaymentCents,
      },
    ],
  );
  const fields = profile.restrictsCropping
    ? swept.fields.map((candidate) =>
        candidate.id === fieldId
          ? { ...candidate, enterpriseUse: 'conservation_easement' as const }
          : candidate,
      )
    : swept.fields;
  return {
    ok: true,
    state: {
      ...swept,
      fields,
      ledger,
      finance: {
        ...swept.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      notices: [
        ...swept.notices,
        {
          id: `NOTICE-LAND-${enrollment.id}`,
          yearIndex: clock.yearIndex,
          day: clock.day,
          phase: clock.phase,
          code: profile.notice,
          message: `${profile.label} active on ${fieldId}`,
        },
      ],
      extendedSystems: {
        ...swept.extendedSystems,
        landEnterprises: { enrollments: [...enrollments, enrollment] },
      },
    },
    data: { enrollment, amountCents: annualPaymentCents },
  };
}

/** Drops expired enrollments and frees their conservation flags. */
export function sweepExpiredLandEnterprises(
  state: FarmState,
  clock: SimClock,
): FarmState {
  const enrollments = state.extendedSystems?.landEnterprises?.enrollments ?? [];
  const active = enrollments.filter(
    (entry) => entry.expiresYearIndex >= clock.yearIndex,
  );
  if (active.length === enrollments.length) return state;
  const freed = new Set(
    enrollments
      .filter((entry) => entry.expiresYearIndex < clock.yearIndex)
      .map((entry) => entry.fieldId),
  );
  const stillActive = new Set(
    active
      .filter((entry) => LAND_ENTERPRISES[entry.kind].restrictsCropping)
      .map((entry) => entry.fieldId),
  );
  return {
    ...state,
    fields: state.fields.map((field) => {
      if (!freed.has(field.id) || stillActive.has(field.id)) return field;
      const next = { ...field } as { enterpriseUse?: 'conservation_easement' };
      delete next.enterpriseUse;
      return next as typeof field;
    }),
    extendedSystems: {
      ...state.extendedSystems,
      landEnterprises: { enrollments: active },
    },
  };
}

/** Ends an enrollment early, clawing back part of the annual payment. */
export function terminateLandEnterprise(
  state: FarmState,
  enrollmentId: string,
  clock: SimClock,
): LandEnterpriseResult {
  const enrollments = state.extendedSystems?.landEnterprises?.enrollments ?? [];
  const enrollment = enrollments.find((entry) => entry.id === enrollmentId);
  if (enrollment === undefined) return { ok: false, code: 'UNKNOWN_ID' };
  if (enrollment.expiresYearIndex <= clock.yearIndex) {
    return { ok: false, code: 'PRECONDITION_FAILED' };
  }
  const profile = LAND_ENTERPRISES[enrollment.kind];
  const clawbackCents = Math.round(
    enrollment.annualPaymentCents * EARLY_EXIT_CLAWBACK_SHARE,
  );
  if (state.finance.cashCents < clawbackCents) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    `Land enterprise early exit: ${enrollment.kind}`,
    [
      {
        accountId: profile.accountId,
        direction: 'debit',
        amountCents: clawbackCents,
      },
      {
        accountId: 'cash',
        direction: 'credit',
        amountCents: clawbackCents,
      },
    ],
  );
  const remaining = enrollments.filter((entry) => entry.id !== enrollmentId);
  const fields = profile.restrictsCropping
    ? state.fields.map((candidate) => {
        if (candidate.id !== enrollment.fieldId) return candidate;
        const next = { ...candidate } as {
          enterpriseUse?: 'conservation_easement';
        };
        delete next.enterpriseUse;
        return next as typeof candidate;
      })
    : state.fields;
  return {
    ok: true,
    state: {
      ...state,
      fields,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      extendedSystems: {
        ...state.extendedSystems,
        landEnterprises: { enrollments: remaining },
      },
    },
    data: { enrollment, amountCents: -clawbackCents },
  };
}

/** Alerts for active land enterprises and their obligations. */
export function landEnterpriseAlerts(state: FarmState): readonly {
  readonly id: string;
  readonly kind: 'event';
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
}[] {
  return (state.extendedSystems?.landEnterprises?.enrollments ?? []).map(
    (entry) => ({
      id: `land:${entry.id}`,
      kind: 'event' as const,
      message: `${LAND_ENTERPRISES[entry.kind].label} on ${entry.fieldId} through year ${entry.expiresYearIndex}`,
      severity: 'low' as const,
    }),
  );
}
