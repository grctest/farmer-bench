/**
 * Land enterprises with this-year cash flows: conservation easements pay
 * annual rent but take a field out of crop production; hunting leases pay a
 * smaller fee with a safety obligation. Both are optional and bounded.
 */
import { isSpecialtyCrop } from '../catalog/crops.ts';
import { cropEconomicIndicators } from '../catalog/economics.ts';
import type { LoadedCatalogBundle } from '../catalog/loader.ts';
import { uniqueNoticeId } from '../core/ids.ts';
import type { SimClock } from './clock.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import { FOUNDATION_BOUNDS } from './state/foundation-seams.ts';
import type { FarmState } from './state/types.ts';

// @lat: [[land-water#Land, leases, and water#Reconsidered land enterprises]]
function nextLandEnrollmentSequence(state: FarmState): number {
  const fromIds = (
    state.extendedSystems?.landEnterprises?.enrollments ?? []
  ).reduce((highest, entry) => {
    const suffix = Number(entry.id.slice(entry.id.lastIndexOf('-') + 1));
    return Number.isSafeInteger(suffix) ? Math.max(highest, suffix) : highest;
  }, 0);
  const prior = state.programsState?.funds?.['land_enrollment_seq'];
  const fromCounter =
    typeof prior === 'number' && Number.isSafeInteger(prior) && prior >= 0
      ? prior
      : 0;
  return Math.max(fromIds, fromCounter) + 1;
}

declare module './state/field-state.ts' {
  interface FieldState {
    /** Acres committed to a land enterprise and excluded from cropping. */
    readonly enrolledAcres?: number;
  }
}

/** Croppable acres after the field's committed land-enterprise acres. */
export function croppingAcresForLandEnterprise(field: {
  readonly acres: number;
  readonly enrolledAcres?: number;
}): number {
  return Math.max(0, field.acres - (field.enrolledAcres ?? 0));
}

export function croppingAcresZoneIds(
  zones: readonly { readonly id: string; readonly acres: number }[],
  field: { readonly acres: number; readonly enrolledAcres?: number },
): readonly string[] {
  const croppingAcres = croppingAcresForLandEnterprise(field);
  let committed = 0;
  return zones
    .filter((zone) => {
      if (committed + zone.acres > croppingAcres) return false;
      committed += zone.acres;
      return true;
    })
    .map((zone) => zone.id);
}

/** Published land enterprises with annual payment bands. */
export const LAND_ENTERPRISES = {
  conservation_easement: {
    label: 'Conservation easement',
    annualPaymentCentsPerAcre: 6_500,
    restrictsCropping: true,
    accountId: 'gov_payments',
    notice: 'Easement Stewardship',
    dutyId: 'stewardship',
    dutyDueDay: 120,
    paymentDueDay: 30,
  },
  hunting_lease: {
    label: 'Hunting lease',
    annualPaymentCentsPerAcre: 2_500,
    restrictsCropping: false,
    accountId: 'other_income',
    notice: 'Hunting Lease Safety',
    dutyId: 'safety',
    dutyDueDay: 90,
    paymentDueDay: 60,
  },
} as const;

/** Published terms for every agent-addressable land enterprise. */
export function publishedLandEnterpriseBands(): readonly {
  readonly id: LandEnterpriseId;
  readonly label: string;
  readonly annualPaymentCentsPerAcre: number;
  readonly restrictsCropping: boolean;
  readonly notice: string;
  /** Stable duty key accepted as an alias by `honour_land_enterprise_duty`. */
  readonly dutyId: string;
  readonly earlyExitClawbackShare: number;
  readonly dutyDueDay: number;
  /** Advertised schedule day; the payment itself posts at enrollment. */
  readonly paymentDueDay: number;
  /** True while the due day is informational only. */
  readonly paymentDueDayAdvisory: true;
  readonly paymentAuthority: 'enrollment';
}[] {
  return Object.entries(LAND_ENTERPRISES).map(([id, profile]) => ({
    id: id as LandEnterpriseId,
    label: profile.label,
    annualPaymentCentsPerAcre: profile.annualPaymentCentsPerAcre,
    restrictsCropping: profile.restrictsCropping,
    notice: profile.notice,
    dutyId: profile.dutyId,
    earlyExitClawbackShare: EARLY_EXIT_CLAWBACK_SHARE,
    dutyDueDay: profile.dutyDueDay,
    paymentDueDay: profile.paymentDueDay,
    paymentDueDayAdvisory: true,
    paymentAuthority: 'enrollment',
  }));
}

/** One land enterprise id. */
export type LandEnterpriseId = keyof typeof LAND_ENTERPRISES;

/** Share of annual payment clawed back on early termination. */
export const EARLY_EXIT_CLAWBACK_SHARE = 0.2;

/** True when a string names a published land enterprise. */
export function isLandEnterpriseId(value: string): value is LandEnterpriseId {
  return Object.hasOwn(LAND_ENTERPRISES, value);
}

/** One bounded obligation carried by a land-enterprise enrollment. */
export interface LandEnterpriseDuty {
  readonly code: string;
  /** Stable duty key (`stewardship` / `safety`); `code` is the display label. */
  readonly dutyId?: string;
  readonly dueYearIndex: number;
  readonly dueDay: number;
  readonly acknowledgedYearIndex?: number;
  readonly acknowledgedDay?: number;
  readonly breached: boolean;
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
  readonly paymentDueDay?: number;
  readonly paymentDueDayAdvisory?: boolean;
  /**
   * Cumulative cents already clawed back from this annual payment by a duty
   * breach. Purpose: caps the total debited for one enrollment at the greater
   * of the published early-exit share and the unearned rent, so a breach
   * followed by an early exit cannot debit the same rent twice.
   */
  readonly clawedBackCents?: number;
  readonly expiresYearIndex: number;
  readonly duties: readonly LandEnterpriseDuty[];
}

/** One completed enroll/terminate cycle on a field-year, for replay guards. */
export interface LandEnterpriseCycle {
  readonly enrollmentId: string;
  readonly fieldId: string;
  readonly kind: LandEnterpriseId;
  readonly yearIndex: number;
  readonly paidCents: number;
  readonly clawedBackCents: number;
}

/** Optional farm-level land-enterprise state. */
export interface LandEnterpriseState {
  readonly enrollments: readonly LandEnrollment[];
  readonly cycles?: readonly LandEnterpriseCycle[];
}

function landEnterpriseCycles(
  state: FarmState,
): readonly LandEnterpriseCycle[] {
  const cycles = state.extendedSystems?.landEnterprises?.cycles;
  return Array.isArray(cycles) ? cycles : [];
}

function withLandEnterpriseCycles(
  enrollments: readonly LandEnrollment[],
  cycles: readonly LandEnterpriseCycle[],
): LandEnterpriseState {
  return {
    enrollments,
    ...(cycles.length === 0 ? {} : { cycles }),
  };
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

function firstDutyDueDay(dutyDueDay: number, enrolledDay: number): number {
  if (enrolledDay <= dutyDueDay) return dutyDueDay;
  return Math.min(365, enrolledDay + Math.max(1, dutyDueDay - 1));
}

/**
 * True when the field already carries a standing crop or a live crop work
 * order. A conservation easement cannot be layered over an active crop year
 * (CF-05): the stand or order would keep producing on acres that are supposed
 * to leave production.
 */
function fieldHasLiveCrop(
  state: FarmState,
  field: FarmState['fields'][number],
): boolean {
  if (field.cropStand !== undefined) return true;
  return state.workOrders.some(
    (order) =>
      order.fieldId === field.id &&
      order.effectData !== undefined &&
      !['complete', 'cancelled', 'failed'].includes(order.status),
  );
}

/**
 * Cents clawed back when an enrollment ends early on the given day. The
 * published `EARLY_EXIT_CLAWBACK_SHARE` is a minimum fee; before it, the
 * unearned share of the prorated payment is recovered so a one-day enrollment
 * cannot keep the full year's rent (CF-02).
 */
function earlyExitClawbackCents(
  enrollment: LandEnrollment,
  clock: SimClock,
): number {
  const paymentWindowDays = Math.max(1, 365 - enrollment.enrolledDay + 1);
  const daysServed = Math.max(
    1,
    Math.min(paymentWindowDays, clock.day - enrollment.enrolledDay + 1),
  );
  const unearnedShare = 1 - daysServed / paymentWindowDays;
  const clawbackShare = Math.max(
    EARLY_EXIT_CLAWBACK_SHARE,
    Math.min(1, unearnedShare),
  );
  const grossCents = Math.min(
    enrollment.annualPaymentCents,
    Math.round(enrollment.annualPaymentCents * clawbackShare),
  );
  // CE-10: a duty breach may already have debited part of this payment. The
  // total debited for one enrollment never exceeds the greater of the
  // published share and the unearned rent, so the exit only takes the rest.
  const alreadyClawed = enrollment.clawedBackCents ?? 0;
  return Math.max(0, grossCents - alreadyClawed);
}

/**
 * A field may only earn land-enterprise rent while its tenure is real. F52R-2:
 * `terminate_lease` leaves the parcel and field behind, so a bare `leased`
 * parcel label would otherwise let a terminated lease's field enroll for
 * immediate cash. Owned parcels, or parcels with a live, not-lapsed agreement,
 * are the only admissible tenure.
 */
function hasActiveLandTenure(
  state: FarmState,
  field: FarmState['fields'][number],
  clock: SimClock,
): boolean {
  const parcel = state.land.parcels.find(
    (candidate) => candidate.parcelId === field.parcelId,
  );
  if (parcel !== undefined && parcel.tenure === 'owned') return true;
  return (state.leases?.agreements ?? []).some(
    (lease) =>
      !lease.terminated &&
      (lease.parcelId === field.parcelId || lease.leaseId === field.parcelId) &&
      (lease.renewalYearIndex === undefined ||
        lease.renewalYearIndex >= clock.yearIndex),
  );
}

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
  // F52R-2: no rent from ground the farm no longer controls. The tool handler
  // surfaces this registered code; see the handoff for naming an enabling tool
  // (`create_lease` / `buy_land`) on the registry side.
  if (!hasActiveLandTenure(swept, field, clock)) {
    return { ok: false, code: 'PRECONDITION_FAILED' };
  }
  if (!Number.isFinite(acres) || acres <= 0 || acres > field.acres) {
    return { ok: false, code: 'VALIDATION_ERROR' };
  }
  const enrolledAcres = Math.round(acres * 100) / 100;
  if (enrolledAcres <= 0) {
    return { ok: false, code: 'VALIDATION_ERROR' };
  }
  const enrollments = swept.extendedSystems?.landEnterprises?.enrollments ?? [];
  const cycles = landEnterpriseCycles(swept);
  if (enrollments.length >= FOUNDATION_BOUNDS.maxLandEnrollments) {
    return { ok: false, code: 'RECORD_CAP_EXCEEDED' };
  }
  if (
    enrollments.some(
      (entry) =>
        entry.fieldId === fieldId && entry.expiresYearIndex >= clock.yearIndex,
    ) ||
    cycles.some(
      (cycle) =>
        cycle.fieldId === fieldId && cycle.yearIndex === clock.yearIndex,
    )
  ) {
    return { ok: false, code: 'DUPLICATE_ENROLLMENT' };
  }
  if (profile.restrictsCropping && field.enterpriseUse !== undefined) {
    return { ok: false, code: 'FIELD_ALREADY_ENROLLED' };
  }
  if (profile.restrictsCropping && fieldHasLiveCrop(swept, field)) {
    return { ok: false, code: 'FIELD_CROP_IN_PROGRESS' };
  }
  const remainingDays = Math.max(1, 365 - clock.day + 1);
  const annualPaymentCents = Math.round(
    (acres * profile.annualPaymentCentsPerAcre * remainingDays) / 365,
  );
  const sequence = nextLandEnrollmentSequence(swept);
  const enrollment: LandEnrollment = {
    id: `LAND-${kind}-${clock.yearIndex}-${sequence}`,
    kind,
    fieldId,
    acres: enrolledAcres,
    enrolledYearIndex: clock.yearIndex,
    enrolledDay: clock.day,
    annualPaymentCents,
    paymentDueDay: profile.paymentDueDay,
    paymentDueDayAdvisory: true,
    expiresYearIndex: clock.yearIndex,
    duties: [
      {
        code: profile.notice,
        dutyId: profile.dutyId,
        dueYearIndex: clock.yearIndex,
        dueDay: firstDutyDueDay(profile.dutyDueDay, clock.day),
        breached: false,
      },
    ],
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
    `land-payment:${enrollment.id}`,
  );
  const fields = profile.restrictsCropping
    ? swept.fields.map((candidate) => {
        if (candidate.id !== fieldId) return candidate;
        const committed =
          croppingAcresForLandEnterprise({
            acres: candidate.acres,
            enrolledAcres,
          }) <= 0;
        return {
          ...candidate,
          enrolledAcres,
          ...(committed
            ? { enterpriseUse: 'conservation_easement' as const }
            : {}),
        };
      })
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
      programsState: {
        applications: swept.programsState?.applications ?? [],
        funds: {
          ...(swept.programsState?.funds ?? {}),
          land_enrollment_seq: sequence,
        },
      },
      notices: [
        ...swept.notices,
        {
          id: uniqueNoticeId(`NOTICE-LAND-${enrollment.id}`, swept.notices),
          yearIndex: clock.yearIndex,
          day: clock.day,
          phase: clock.phase,
          code: profile.notice,
          message: `${profile.label} active on ${fieldId}`,
        },
      ],
      extendedSystems: {
        ...swept.extendedSystems,
        landEnterprises: withLandEnterpriseCycles(
          [...enrollments, enrollment],
          cycles,
        ),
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
  const cycles = landEnterpriseCycles(state);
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
      const next = { ...field } as {
        enterpriseUse?: 'conservation_easement';
        enrolledAcres?: number;
      };
      delete next.enterpriseUse;
      delete next.enrolledAcres;
      return next as typeof field;
    }),
    extendedSystems: {
      ...state.extendedSystems,
      landEnterprises: withLandEnterpriseCycles(active, cycles),
    },
  };
}

/**
 * Ends an enrollment early, clawing back part of the annual payment: the field
 * is freed while the full clawback hits the enterprise account - cash pays
 * what it can and the remainder becomes an `accounts_payable` liability rather
 * than being forgiven or blocking the exit. Cash never goes below zero.
 */
export function terminateLandEnterprise(
  state: FarmState,
  enrollmentId: string,
  clock: SimClock,
): LandEnterpriseResult {
  const enrollments = state.extendedSystems?.landEnterprises?.enrollments ?? [];
  const cycles = landEnterpriseCycles(state);
  const enrollment = enrollments.find((entry) => entry.id === enrollmentId);
  if (enrollment === undefined) return { ok: false, code: 'UNKNOWN_ID' };
  if (enrollment.expiresYearIndex < clock.yearIndex) {
    // The annual term already closed: name the expiry instead of a
    // generic precondition so the agent stops looking for an unlock.
    return { ok: false, code: 'EXPIRED' };
  }
  const profile = LAND_ENTERPRISES[enrollment.kind];
  const clawbackCents = earlyExitClawbackCents(enrollment, clock);
  const cycle: LandEnterpriseCycle = {
    enrollmentId: enrollment.id,
    fieldId: enrollment.fieldId,
    kind: enrollment.kind,
    yearIndex: enrollment.enrolledYearIndex,
    paidCents: enrollment.annualPaymentCents,
    clawedBackCents: clawbackCents,
  };
  const paidCents = Math.min(
    Math.max(0, state.finance.cashCents),
    clawbackCents,
  );
  const unpaidCents = clawbackCents - paidCents;
  const ledger =
    clawbackCents > 0
      ? postLedgerEntry(
          state.ledger,
          clock,
          `Land enterprise early exit: ${enrollment.kind}`,
          [
            {
              accountId: profile.accountId,
              direction: 'debit',
              amountCents: clawbackCents,
            },
            ...(paidCents > 0
              ? [
                  {
                    accountId: 'cash' as const,
                    direction: 'credit' as const,
                    amountCents: paidCents,
                  },
                ]
              : []),
            ...(unpaidCents > 0
              ? [
                  {
                    accountId: 'accounts_payable' as const,
                    direction: 'credit' as const,
                    amountCents: unpaidCents,
                  },
                ]
              : []),
          ],
        )
      : state.ledger;
  const remaining = enrollments.filter((entry) => entry.id !== enrollmentId);
  const fields = profile.restrictsCropping
    ? state.fields.map((candidate) => {
        if (candidate.id !== enrollment.fieldId) return candidate;
        const next = { ...candidate } as {
          enterpriseUse?: 'conservation_easement';
          enrolledAcres?: number;
        };
        delete next.enterpriseUse;
        delete next.enrolledAcres;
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
        landEnterprises: withLandEnterpriseCycles(remaining, [
          ...cycles,
          cycle,
        ]),
      },
    },
    data: { enrollment, amountCents: clawbackCents === 0 ? 0 : -clawbackCents },
  };
}

/** True when a caller-supplied duty key names this duty, by label or stable id. */
function dutyMatches(
  entry: LandEnterpriseDuty,
  dutyCode: string,
  kind: LandEnterpriseId,
): boolean {
  const stableId = entry.dutyId ?? LAND_ENTERPRISES[kind].dutyId;
  return entry.code === dutyCode || stableId === dutyCode;
}

/** Acknowledges a stewardship/safety duty before its due day. */
export function honourLandEnterpriseDuty(
  state: FarmState,
  enrollmentId: string,
  dutyCode: string,
  clock: SimClock,
): LandEnterpriseResult {
  const enrollments = state.extendedSystems?.landEnterprises?.enrollments ?? [];
  const enrollment = enrollments.find((entry) => entry.id === enrollmentId);
  if (enrollment === undefined) return { ok: false, code: 'UNKNOWN_ID' };
  if (enrollment.expiresYearIndex < clock.yearIndex) {
    return { ok: false, code: 'EXPIRED' };
  }
  const duty = enrollment.duties.find((entry) =>
    dutyMatches(entry, dutyCode, enrollment.kind),
  );
  if (duty === undefined) return { ok: false, code: 'UNKNOWN_DUTY' };
  if (duty.breached || duty.acknowledgedDay !== undefined) {
    return { ok: false, code: 'ALREADY_RESOLVED' };
  }
  const overdue =
    duty.dueYearIndex < clock.yearIndex ||
    (duty.dueYearIndex === clock.yearIndex && clock.day > duty.dueDay);
  if (overdue) return { ok: false, code: 'DUTY_OVERDUE' };
  const updated: LandEnrollment = {
    ...enrollment,
    duties: enrollment.duties.map((entry) =>
      entry === duty
        ? {
            ...entry,
            acknowledgedYearIndex: clock.yearIndex,
            acknowledgedDay: clock.day,
          }
        : entry,
    ),
  };
  return {
    ok: true,
    state: {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        landEnterprises: withLandEnterpriseCycles(
          enrollments.map((entry) =>
            entry.id === enrollmentId ? updated : entry,
          ),
          landEnterpriseCycles(state),
        ),
      },
      notices: [
        ...state.notices,
        {
          id: uniqueNoticeId(
            `NOTICE-LAND-DUTY-${enrollmentId}-${duty.code}-${clock.yearIndex}`,
            state.notices,
          ),
          yearIndex: clock.yearIndex,
          day: clock.day,
          phase: clock.phase,
          code: `${duty.code} Honoured`,
          message: `${duty.code} honoured for ${enrollment.fieldId}`,
        },
      ],
    },
    data: { enrollment: updated, amountCents: 0 },
  };
}

/**
 * Sweeps expired terms and claws back any duty left unhonoured past due.
 * Purpose: books the full duty clawback once per enrollment; cash pays what it
 * can and the remainder is carried to `accounts_payable` rather than silently
 * capped to available cash. Owner: engine/land-enterprises.ts.
 */
export function advanceLandEnterpriseNight(
  state: FarmState,
  clock: SimClock,
): FarmState {
  if (clock.phase !== 'night') return state;
  // Evaluate unhonoured duties BEFORE the expiry sweep so a duty due on the
  // final day of the term can still breach instead of being swept unseen
  // (CF-04).
  const evaluated = evaluateLandEnterpriseDuties(state, clock);
  return sweepExpiredLandEnterprises(evaluated, clock);
}

function evaluateLandEnterpriseDuties(
  state: FarmState,
  clock: SimClock,
): FarmState {
  let next = state;
  const enrollments = next.extendedSystems?.landEnterprises?.enrollments ?? [];
  let updated: readonly LandEnrollment[] | undefined;
  for (const enrollment of enrollments) {
    const breached = enrollment.duties.filter(
      (duty) =>
        !duty.breached &&
        duty.acknowledgedDay === undefined &&
        (duty.dueYearIndex < clock.yearIndex ||
          (duty.dueYearIndex === clock.yearIndex && clock.day > duty.dueDay)),
    );
    if (breached.length === 0) continue;
    const profile = LAND_ENTERPRISES[enrollment.kind];
    const clawbackCents = Math.round(
      (enrollment.annualPaymentCents *
        EARLY_EXIT_CLAWBACK_SHARE *
        breached.length) /
        Math.max(1, enrollment.duties.length),
    );
    const paidCents = Math.min(
      Math.max(0, next.finance.cashCents),
      clawbackCents,
    );
    const unpaidCents = clawbackCents - paidCents;
    const breachedCodes = new Set(breached.map((duty) => duty.code));
    const revised: LandEnrollment = {
      ...enrollment,
      duties: enrollment.duties.map((duty) =>
        breachedCodes.has(duty.code) ? { ...duty, breached: true } : duty,
      ),
      ...(clawbackCents > 0
        ? {
            clawedBackCents: (enrollment.clawedBackCents ?? 0) + clawbackCents,
          }
        : {}),
    };
    updated = (updated ?? enrollments).map((entry) =>
      entry.id === enrollment.id ? revised : entry,
    );
    const ledger =
      clawbackCents > 0
        ? postLedgerEntry(
            next.ledger,
            clock,
            `Land enterprise duty breach: ${enrollment.kind}`,
            [
              {
                accountId: profile.accountId,
                direction: 'debit',
                amountCents: clawbackCents,
              },
              ...(paidCents > 0
                ? [
                    {
                      accountId: 'cash' as const,
                      direction: 'credit' as const,
                      amountCents: paidCents,
                    },
                  ]
                : []),
              ...(unpaidCents > 0
                ? [
                    {
                      accountId: 'accounts_payable' as const,
                      direction: 'credit' as const,
                      amountCents: unpaidCents,
                    },
                  ]
                : []),
            ],
          )
        : next.ledger;
    next = {
      ...next,
      ledger,
      finance: {
        ...next.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      notices: [
        ...next.notices,
        {
          id: uniqueNoticeId(
            `NOTICE-LAND-BREACH-${enrollment.id}-${clock.yearIndex}`,
            next.notices,
          ),
          yearIndex: clock.yearIndex,
          day: clock.day,
          phase: clock.phase,
          code: 'LAND_ENTERPRISE_BREACH',
          message: `${profile.label}: ${[...breachedCodes].join(', ')} unhonoured; ${clawbackCents}c clawed back${unpaidCents > 0 ? ` (${unpaidCents}c payable)` : ''}`,
        },
      ],
    };
  }
  if (updated === undefined) return next;
  return {
    ...next,
    extendedSystems: {
      ...next.extendedSystems,
      landEnterprises: withLandEnterpriseCycles(
        updated,
        next.extendedSystems?.landEnterprises?.cycles ?? [],
      ),
    },
  };
}

/** Alerts for active land enterprises and their obligations. */
export function landEnterpriseAlerts(state: FarmState): readonly {
  readonly id: string;
  readonly kind: 'event';
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
  readonly enablingTool?: string;
}[] {
  const base = (state.extendedSystems?.landEnterprises?.enrollments ?? []).map(
    (entry) => ({
      id: `land:${entry.id}`,
      kind: 'event' as const,
      message: `${LAND_ENTERPRISES[entry.kind].label} on ${entry.fieldId} through year ${entry.expiresYearIndex}`,
      severity: 'low' as const,
    }),
  );
  const duties = (
    state.extendedSystems?.landEnterprises?.enrollments ?? []
  ).flatMap((entry) =>
    entry.duties.map((duty) => ({
      id: `land-duty:${entry.id}:${duty.code}`,
      kind: 'event' as const,
      message: duty.breached
        ? `${duty.code} breached on ${entry.fieldId}; clawback posted`
        : duty.acknowledgedDay !== undefined
          ? `${duty.code} honoured on ${entry.fieldId}`
          : `${duty.code} due day ${duty.dueDay} on ${entry.fieldId}`,
      severity: duty.breached
        ? ('high' as const)
        : duty.acknowledgedDay !== undefined
          ? ('low' as const)
          : ('medium' as const),
      ...(duty.breached || duty.acknowledgedDay !== undefined
        ? {}
        : { enablingTool: 'honour_land_enterprise_duty' }),
    })),
  );
  return [...base, ...duties];
}

/** One enrollment's early-exit repayment, for previews and status payloads. */
export interface LandEnterpriseClawbackPreview {
  readonly enrollmentId: string;
  readonly clawbackCents: number;
}

/** Status-facing land-enterprise view consumed by readouts and tool payloads. */
export interface LandEnterpriseStatusView {
  readonly enrollments: readonly LandEnrollment[];
  readonly cycles: readonly LandEnterpriseCycle[];
  readonly alerts: ReturnType<typeof landEnterpriseAlerts>;
  readonly bands: ReturnType<typeof publishedLandEnterpriseBands>;
  readonly validKinds: readonly LandEnterpriseId[];
  readonly clawbackPreviews: readonly LandEnterpriseClawbackPreview[];
  /** Published rent per acre against the best catalog crop margin (CE-05). */
  readonly opportunityCost?: readonly LandEnterpriseOpportunityCost[];
  readonly enrolledAcresByField: readonly {
    readonly fieldId: string;
    readonly enrolledAcres: number;
    readonly croppableAcres: number;
  }[];
  /**
   * Per-field tenure orientation: whether the field can carry a land
   * enterprise today, and which tool unlocks one that cannot.
   */
  readonly tenureEligibility: readonly {
    readonly fieldId: string;
    readonly acres: number;
    readonly tenureEligible: boolean;
    readonly enrolledAcres: number;
    readonly croppableAcres: number;
    readonly enablingTool?: string;
  }[];
}

/** Published kinds in catalog order, safe to return on an unknown-kind rejection. */
function landEnterpriseValidKinds(): readonly LandEnterpriseId[] {
  return publishedLandEnterpriseBands().map((band) => band.id);
}

/** Cents repaid if the identified active enrollment is ended early today. */
export function landEnterpriseClawbackPreviewCents(
  state: FarmState,
  enrollmentId: string,
): number {
  const enrollment = (
    state.extendedSystems?.landEnterprises?.enrollments ?? []
  ).find((entry) => entry.id === enrollmentId);
  if (
    enrollment === undefined ||
    enrollment.expiresYearIndex < state.clock.yearIndex
  ) {
    return 0;
  }
  return earlyExitClawbackCents(enrollment, state.clock);
}
/** One enrollment's published rent compared with an estimated crop margin. */
export interface LandEnterpriseOpportunityCost {
  readonly fieldId: string;
  readonly kind: LandEnterpriseId;
  readonly enrolledAcres: number;
  readonly annualPaymentCents: number;
  readonly paymentCentsPerAcre: number;
  readonly bestCropId: string | null;
  readonly bestCropGrossMarginCentsPerAcre: number | null;
  readonly marginDifferenceCentsPerAcre: number | null;
  readonly direction:
    | 'above_best_crop_margin'
    | 'below_best_crop_margin'
    | 'unknown';
  readonly basis: string;
}

const OPPORTUNITY_COST_BASIS =
  'catalog gross-margin estimate for annual field crops (yield ceiling x base price less seed and nitrogen cost); an estimate, not a forecast';

/**
 * Read-only comparison of the published per-acre rent with the best catalog
 * crop gross margin. Purpose: gives the agent the forgone-cropping direction
 * of an enrollment without a live market forecast (CE-05).
 */
function landEnterpriseOpportunityCost(
  state: FarmState,
  catalog: LoadedCatalogBundle | undefined,
): readonly LandEnterpriseOpportunityCost[] | undefined {
  const enrollments = state.extendedSystems?.landEnterprises?.enrollments ?? [];
  if (catalog === undefined || enrollments.length === 0) return undefined;
  let best: { readonly cropId: string; readonly margin: number } | undefined;
  for (const crop of catalog.crops.crops) {
    // Specialty crops carry multi-year establishment economics that a
    // one-year field rotation cannot compare against annual rent.
    if (isSpecialtyCrop(crop.id)) continue;
    const margin = cropEconomicIndicators(
      crop,
      catalog.products,
      catalog.equipment,
    ).grossMarginCentsPerAcre;
    if (margin === null || margin <= 0) continue;
    if (best === undefined || margin > best.margin) {
      best = { cropId: crop.id, margin };
    }
  }
  return enrollments.map((entry) => {
    const paymentCentsPerAcre =
      LAND_ENTERPRISES[entry.kind].annualPaymentCentsPerAcre;
    const margin = best?.margin ?? null;
    return {
      fieldId: entry.fieldId,
      kind: entry.kind,
      enrolledAcres: entry.acres,
      annualPaymentCents: entry.annualPaymentCents,
      paymentCentsPerAcre,
      bestCropId: best?.cropId ?? null,
      bestCropGrossMarginCentsPerAcre: margin,
      marginDifferenceCentsPerAcre:
        margin === null ? null : paymentCentsPerAcre - margin,
      direction:
        margin === null
          ? 'unknown'
          : paymentCentsPerAcre >= margin
            ? 'above_best_crop_margin'
            : 'below_best_crop_margin',
      basis: OPPORTUNITY_COST_BASIS,
    };
  });
}

/**
 * Status-facing readout publishing the bands, the valid kinds and a clawback
 * preview alongside enrollments and alerts. Enrollment and termination tool
 * payloads can source `bands`/`validKinds`/`clawbackCents` from this helper
 * instead of duplicating the published terms. Passing the catalog adds the
 * read-only `opportunityCost` comparison; callers without a catalog omit it.
 */
export function landEnterpriseStatusView(
  state: FarmState,
  catalog?: LoadedCatalogBundle,
): LandEnterpriseStatusView {
  const enrollments = state.extendedSystems?.landEnterprises?.enrollments ?? [];
  return {
    enrollments,
    cycles: landEnterpriseCycles(state),
    alerts: landEnterpriseAlerts(state),
    bands: publishedLandEnterpriseBands(),
    validKinds: landEnterpriseValidKinds(),
    clawbackPreviews: enrollments.map((entry) => ({
      enrollmentId: entry.id,
      clawbackCents: landEnterpriseClawbackPreviewCents(state, entry.id),
    })),
    ...(() => {
      const opportunityCost = landEnterpriseOpportunityCost(state, catalog);
      return opportunityCost === undefined ? {} : { opportunityCost };
    })(),
    enrolledAcresByField: enrollments.map((entry) => {
      const field = state.fields.find(
        (candidate) => candidate.id === entry.fieldId,
      );
      return {
        fieldId: entry.fieldId,
        enrolledAcres: entry.acres,
        croppableAcres: croppingAcresForLandEnterprise({
          acres: field?.acres ?? entry.acres,
          enrolledAcres: field?.enrolledAcres ?? 0,
        }),
      };
    }),
    tenureEligibility: state.fields.map((field) => {
      const tenureEligible = hasActiveLandTenure(state, field, state.clock);
      return {
        fieldId: field.id,
        acres: field.acres,
        tenureEligible,
        enrolledAcres: field.enrolledAcres ?? 0,
        croppableAcres: croppingAcresForLandEnterprise(field),
        ...(tenureEligible ? {} : { enablingTool: 'create_lease' }),
      };
    }),
  };
}

/** Haircut-bucket key for the land-enterprise NAV line. */
export const LAND_ENTERPRISE_NAV_HAIRCUT_KEY = 'landEnterprise' as const;

/**
 * Unpaid contracted rent owed to the farm. Enrollment books the annual
 * payment in full (`paymentAuthority: 'enrollment'`), so an active enrollment
 * has no receivable: its whole payment is already inside `cash`. Reporting the
 * paid contract value here would label the same cash twice (CE-11).
 */
function landEnterpriseNavCents(state: FarmState): number {
  const booked = new Set(
    state.ledger.postings
      .map((posting) => posting.onceKey)
      .filter(
        (key): key is string =>
          typeof key === 'string' && key.startsWith('land-payment:'),
      ),
  );
  return (state.extendedSystems?.landEnterprises?.enrollments ?? [])
    .filter((entry) => entry.expiresYearIndex >= state.clock.yearIndex)
    .filter((entry) => !booked.has(`land-payment:${entry.id}`))
    .reduce((total, entry) => total + entry.annualPaymentCents, 0);
}

// @lat: [[validity-evidence#Validity evidence#Counterfactual lens harness]]
/** Named NAV bucket for scoring to expose with a matching haircut key. */
export function landEnterpriseNavBucket(state: FarmState): {
  readonly key: typeof LAND_ENTERPRISE_NAV_HAIRCUT_KEY;
  readonly valueCents: number;
} {
  return {
    key: LAND_ENTERPRISE_NAV_HAIRCUT_KEY,
    valueCents: landEnterpriseNavCents(state),
  };
}

/**
 * Pre-commit relevance for the `land_enterprise` opportunity lever. When no
 * enrollment exists, a plantable field still makes the published annual band
 * worth discovering; the enrolled case keeps the existing 25-point signal.
 */
export function landEnterpriseOpportunityRelevance(state: FarmState): number {
  const enrollments = state.extendedSystems?.landEnterprises?.enrollments ?? [];
  if (
    enrollments.some((entry) => entry.expiresYearIndex >= state.clock.yearIndex)
  ) {
    return 25;
  }
  return state.fields.some(
    (field) => field.acres > 0 && field.enterpriseUse === undefined,
  )
    ? 30
    : 0;
}
