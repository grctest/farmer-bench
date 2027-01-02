/**
 * Farm waste, disposal and environmental housekeeping duties: missed collections
 * leave waste, spills and dead stock carry reporting deadlines, expired product
 * cannot be applied, and a notice-to-comply has a hard deadline before a fine.
 */

import { DAYS_PER_CROP_YEAR } from '../core/calendar.ts';
import { compareCodeUnits } from '../core/canonical.ts';
import { uniqueNoticeId } from '../core/ids.ts';
import { uniform } from '../core/rng.ts';
import { outstandingDisposalDeaths } from './care.ts';
import type { SimClock } from './clock.ts';
import { isFlowerLot, persistedFlowerSaleGrade } from './flower-contract.ts';
import {
  type LotConsumptionBlock,
  lotConsumptionBlock,
  UNSOUND_LOT_GRADES,
} from './food-safety.ts';
import { WET_BALING_SEVERE_MOISTURE_PCT } from './forage-constants.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import type { FarmState, InventoryLotState } from './state/types.ts';

declare module './state/record-state.ts' {
  interface NoticeState {
    /** Registered tool that resolves this notice; agent-facing only. */
    readonly enablingTool?: string;
  }
}

declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly pollutionRider?: {
      readonly active: boolean;
      readonly capCents: number;
      /** Cover still available after prior spills consumed the cap. */
      readonly remainingCapCents?: number;
    };
  }
}

// @lat: [[environmental-systems#Environmental systems#Waste handling]]
/** Provisional weekly collection cadence assumed when no hauler schedule is on file. */
export const WASTE_COLLECTION_INTERVAL_DAYS = 7;

/** Provisional base penalty (cents per spill-size unit) for an uncontained spill. */
export const WASTE_SPILL_BASE_PENALTY_CENTS = 500;

/** Days a regulator notice-to-comply gives before a fine starts. */
export const NOTICE_TO_COMPLY_DAYS = 14;

/**
 * Provisional daily fine while a notice-to-comply stays overdue (estimate/low).
 * Purpose: gives the published fine helper a rule-owned rate so the Night tick
 * can charge an ignored regulator notice once per crop year. Owner: waste
 * system; Sync: used only by `advanceWasteNightTick`; replace under M2-14/20
 * if a calibrated schedule lands.
 */
export const NOTICE_TO_COMPLY_DAILY_FINE_CENTS = 500;

/** Hours within which a reportable spill must be contained and reported. */
export const SPILL_RESPONSE_HOURS = 24;

/** Provisional quantity at or above which a spill must be reported. */
export const SPILL_REPORT_THRESHOLD_QUANTITY = 1;

/** Whole hours between two clock stamps, used by the spill response gate. */
export function spillHoursElapsed(from: SimClock, to: SimClock): number {
  const ordinal = (clock: SimClock): number =>
    clock.yearIndex * 365 + clock.day;
  return Math.max(0, (ordinal(to) - ordinal(from)) * 24);
}

/** Published window for dead-stock disposal: 24 to 72 hours after death. */
export const DEAD_STOCK_DEADLINE_MIN_HOURS = 24;
/** Shared dead stock deadline max hours constant used across waste system calculations. */
export const DEAD_STOCK_DEADLINE_MAX_HOURS = 72;

/** Waste and disposal duty kinds recognised by the upkeep ledger. */
export type WasteDutyKind =
  | 'container_return'
  | 'chemical_disposal'
  | 'spill_cleanup'
  | 'used_oil'
  | 'tyres_batteries'
  | 'plastic_twine'
  | 'dead_stock'
  | 'manure_storage'
  | 'dust_control'
  | 'well_decommission'
  | 'noxious_weeds'
  | 'flower_cull';

/** All published waste duties in a stable order for seeded inspection samples. */
export const WASTE_DUTY_KINDS: readonly WasteDutyKind[] = [
  'container_return',
  'chemical_disposal',
  'spill_cleanup',
  'used_oil',
  'tyres_batteries',
  'plastic_twine',
  'dead_stock',
  'manure_storage',
  'dust_control',
  'well_decommission',
  'noxious_weeds',
  'flower_cull',
];

/** Published sample size for one Night waste inspection. */
export const WASTE_INSPECTION_SAMPLE_SIZE = 3;

/** Provisional cost bands in cents per occurrence, before any fine. */
const DUTY_COST_CENTS: Record<WasteDutyKind, number> = {
  container_return: 4000,
  chemical_disposal: 12_000,
  spill_cleanup: 45_000,
  used_oil: 2500,
  tyres_batteries: 3000,
  plastic_twine: 1500,
  dead_stock: 22_000,
  manure_storage: 8000,
  dust_control: 6000,
  well_decommission: 350_000,
  noxious_weeds: 9000,
  flower_cull: 6000,
};

/**
 * Zero-based absolute run-day ordinal for a waste date. The due day may run
 * past the crop-year end, so this accepts any non-negative day rather than
 * clamping to 365.
 */
function wasteDayOrdinal(yearIndex: number, day: number): number {
  if (!Number.isSafeInteger(yearIndex) || yearIndex < 0) {
    throw new RangeError('year index must be a non-negative safe integer');
  }
  requireDay(day, 'day');
  return yearIndex * DAYS_PER_CROP_YEAR + day - 1;
}

/** Checks whether accumulated waste is due for collection, across year rollovers. */
export function wasteCollectionDue(
  day: number,
  collectionDay: number,
  yearIndex = 0,
  collectionYearIndex = 0,
): boolean {
  return (
    wasteDayOrdinal(yearIndex, day) >=
    wasteDayOrdinal(collectionYearIndex, collectionDay)
  );
}

/** Returns the next collection day at or after `day` in a fixed schedule. */
export function nextCollectionDay(
  day: number,
  readonlyScheduleDays: readonly number[],
): number | null {
  requireDay(day, 'day');
  if (readonlyScheduleDays.length === 0) return null;
  const sorted = [...readonlyScheduleDays].sort((left, right) => left - right);
  for (const scheduled of sorted) {
    requireDay(scheduled, 'scheduled collection day');
    if (scheduled >= day) return scheduled;
  }
  return null;
}

/** Reports whether a scheduled collection was missed entirely, across year rollovers. */
export function collectionMissed(
  day: number,
  scheduledDay: number,
  yearIndex = 0,
  scheduledYearIndex = 0,
): boolean {
  return (
    wasteDayOrdinal(yearIndex, day) >
    wasteDayOrdinal(scheduledYearIndex, scheduledDay)
  );
}

/** Returns the provisional handling cost of a waste duty. */
export function wasteDutyCostCents(kind: WasteDutyKind): number {
  const cost = DUTY_COST_CENTS[kind];
  if (cost === undefined) {
    throw new RangeError(`unknown waste duty: ${kind}`);
  }
  return cost;
}

// @lat: [[environmental-systems#Environmental systems#Waste handling#Night-bound inspection and advisory separation]]
/**
 * Posts the published handling cost of one waste duty, so collection, containment
 * and disposal actually debit cash from one cost authority. A supplied `onceKey`
 * makes the charge idempotent across retries.
 */
export function chargeWasteDuty(
  state: FarmState,
  clock: SimClock,
  kind: WasteDutyKind,
  onceKey?: string,
): FarmState {
  const cents = wasteDutyCostCents(kind);
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    `Waste duty: ${kind}`,
    [
      { accountId: 'utilities', direction: 'debit', amountCents: cents },
      { accountId: 'cash', direction: 'credit', amountCents: cents },
    ],
    onceKey,
  );
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
}

/** Calculates the penalty charged for a reportable spill. */
export function spillPenaltyCents(
  spillSize: number,
  basePenaltyCents: number,
): number {
  if (!Number.isFinite(spillSize) || spillSize < 0) {
    throw new RangeError('spill size must be finite and non-negative');
  }
  if (!Number.isFinite(basePenaltyCents) || basePenaltyCents < 0) {
    throw new RangeError('base penalty must be finite and non-negative');
  }
  return Math.max(0, Math.round(spillSize * basePenaltyCents));
}

/**
 * Reports whether a spill must be reported to the regulator.
 *
 * The reporting threshold is a published quantity; below it the spill is a
 * cleanup duty only, above it a report and a standing hit follow.
 */
export function spillReportable(spillSize: number, threshold: number): boolean {
  if (!Number.isFinite(spillSize) || spillSize < 0) {
    throw new RangeError('spill size must be finite and non-negative');
  }
  if (!Number.isFinite(threshold) || threshold < 0) {
    throw new RangeError('threshold must be finite and non-negative');
  }
  return spillSize >= threshold;
}

/** Reports whether spill containment met the published response deadline. */
export function spillResponseMet(hoursElapsed: number): boolean {
  if (!Number.isFinite(hoursElapsed) || hoursElapsed < 0) {
    throw new RangeError('elapsed hours must be finite and non-negative');
  }
  return hoursElapsed <= SPILL_RESPONSE_HOURS;
}

/**
 * Provisional per-tick cap (cents) on one spill's Night-pass liability
 * accrual (estimate/low): a single tick never books more than this against
 * one release, so a large penalty accrues across ticks instead of spiking one
 * Night ledger. Pending calibration.
 */
export const WASTE_NIGHT_LIABILITY_CAP_CENTS = 50_000;

/**
 * Read-side spill report status: whether a recorded spill meets the
 * published reporting threshold. Purpose: the stored record keeps its
 * `unconfigured` marker for the invariant hub, while readers (Night pass,
 * observations, tools) resolve reportability from the same quantity math.
 * Owner: waste system.
 */
export function spillReportStatus(spill: { readonly quantity: number }): {
  readonly reportable: boolean;
  readonly threshold: number;
} {
  return {
    reportable: spillReportable(
      spill.quantity,
      SPILL_REPORT_THRESHOLD_QUANTITY,
    ),
    threshold: SPILL_REPORT_THRESHOLD_QUANTITY,
  };
}

/**
 * Deterministic per-tick liability posting marker for one spill. Single stamp
 * shared by the Night pass and any tool-time posting, so one tick's accrual
 * for one release posts once while later ticks can accrue the remainder.
 */
export function wasteLiabilityStamp(spillId: string, clock: SimClock): string {
  return `waste_liability_posted:${spillId}:${clock.yearIndex}:${clock.day}:${clock.phase}`;
}

/**
 * Persisted cumulative liability already posted for one spill. The counter is
 * not year-scoped, so a remainder carried past a rollover is never re-charged
 * or lost.
 */
export function wasteLiabilityPostedKey(spillId: string): string {
  return `waste_liability_posted:${spillId}`;
}

/**
 * Persisted pollution-rider cover consumed by one spill. Purpose: a purchased
 * rider cap is spent once across spills instead of re-absorbing every spill.
 */
export function wasteLiabilityCoverKey(spillId: string): string {
  return `waste_liability_cover:${spillId}`;
}

/**
 * Stable ledger marker binding one waste charge to its domain coordinate.
 * Purpose: the programs-state stamps keep notices single, while this key
 * keeps the cash posting single even when a stamp is dropped by a repair.
 * Owner: waste system; Sync: callers pass the same coordinate as their stamp.
 */
export function wasteChargeOnceKey(kind: string, coordinate: string): string {
  if (kind.length === 0 || coordinate.length === 0) {
    throw new RangeError('waste charge kind and coordinate must not be empty');
  }
  return `settlement:waste:${kind}:${coordinate}`;
}

/**
 * Clamped per-tick pollution-liability accrual for one uncontained reportable spill:
 * the rider-netted liability less what already posted, floored at zero and capped.
 * Posting callers stamp with `wasteLiabilityStamp` first.
 */
export function wasteNightLiabilityAccrualCents(input: {
  readonly spillSize: number;
  readonly alreadyPostedCents: number;
  readonly riderActive?: boolean;
  readonly riderCapCents?: number;
  readonly basePenaltyCentsPerUnit?: number;
  readonly capCents?: number;
}): number {
  if (
    !Number.isSafeInteger(input.alreadyPostedCents) ||
    input.alreadyPostedCents < 0
  ) {
    throw new RangeError(
      'already-posted liability must be non-negative whole cents',
    );
  }
  const cap =
    input.capCents === undefined
      ? WASTE_NIGHT_LIABILITY_CAP_CENTS
      : input.capCents;
  if (!Number.isSafeInteger(cap) || cap < 0) {
    throw new RangeError('per-tick cap must be non-negative whole cents');
  }
  const liability = pollutionLiabilityCents({
    spillSize: input.spillSize,
    ...(input.basePenaltyCentsPerUnit === undefined
      ? {}
      : { basePenaltyCentsPerUnit: input.basePenaltyCentsPerUnit }),
    riderActive: input.riderActive ?? false,
    ...(input.riderCapCents === undefined
      ? {}
      : { riderCapCents: input.riderCapCents }),
  });
  return Math.max(0, Math.min(cap, liability - input.alreadyPostedCents));
}

/**
 * Carcass-condition severity (0..1) derived from the herd's health and disease
 * at death. Healthy stock gets the 24 h end of the window; sick/infected stock
 * gets the full 72 h. This replaces a hard-coded midpoint severity so the real
 * hours in the published window are sampled.
 */
export function deadStockConditionSeverity(input: {
  readonly healthPct?: number | undefined;
  readonly diseaseSeverity?: number | undefined;
}): number {
  const disease = Number.isFinite(input.diseaseSeverity)
    ? Math.max(0, Math.min(1, input.diseaseSeverity as number))
    : null;
  if (disease !== null) return disease;
  const health = Number.isFinite(input.healthPct)
    ? Math.max(0, Math.min(100, input.healthPct as number))
    : null;
  // Healthy stock without a recorded condition keeps the published midpoint;
  // a recorded health deficit samples the real 24-72 h window.
  if (health === null || health >= 100) return 0.5;
  return Math.round(((100 - health) / 100) * 1000) / 1000;
}

/** Returns the disposal deadline for dead stock, within the 24–72 h window. */
export function deadStockDeadlineHours(conditionSeverity: number): number {
  if (
    !Number.isFinite(conditionSeverity) ||
    conditionSeverity < 0 ||
    conditionSeverity > 1
  ) {
    throw new RangeError('condition severity must be between 0 and 1');
  }
  const span = DEAD_STOCK_DEADLINE_MAX_HOURS - DEAD_STOCK_DEADLINE_MIN_HOURS;
  return Math.round(DEAD_STOCK_DEADLINE_MIN_HOURS + span * conditionSeverity);
}

/** Reports whether dead stock was disposed of inside its deadline. */
export function deadStockCompliance(
  conditionSeverity: number,
  hoursElapsed: number,
): boolean {
  if (!Number.isFinite(hoursElapsed) || hoursElapsed < 0) {
    throw new RangeError('elapsed hours must be finite and non-negative');
  }
  return hoursElapsed <= deadStockDeadlineHours(conditionSeverity);
}

/**
 * Reports whether an expired product was applied.
 *
 * Applying expired chemical is a label violation regardless of rate, which is
 * the compliance half of the waste rules.
 */
export function expiredProductApplied(
  expired: boolean,
  applied: boolean,
): boolean {
  return expired && applied;
}

/** Returns the day a regulator notice-to-comply expires. */
export function noticeToComplyDeadline(issuedDay: number): number {
  requireDay(issuedDay, 'issued day');
  return issuedDay + NOTICE_TO_COMPLY_DAYS;
}

/** Reports whether a notice-to-comply deadline has passed. */
export function noticeToComplyPassed(
  issuedDay: number,
  currentDay: number,
): boolean {
  requireDay(currentDay, 'current day');
  return currentDay > noticeToComplyDeadline(issuedDay);
}

/** Persisted stamp recording that one notice-to-comply was complied with. */
export function noticeToComplyComplyKey(noticeId: string): string {
  return `notice_to_comply_complied:${noticeId}`;
}

// @lat: [[environmental-systems#Environmental systems#Manure storage and valorization]]
/** Returns the fine accrued while a notice-to-comply is ignored. */
export function noticeFineCents(
  issuedDay: number,
  currentDay: number,
  dailyFineCents: number,
): number {
  if (!Number.isFinite(dailyFineCents) || dailyFineCents < 0) {
    throw new RangeError('daily fine must be finite and non-negative');
  }
  const daysLate = Math.max(0, currentDay - noticeToComplyDeadline(issuedDay));
  return Math.round(daysLate * dailyFineCents);
}

/**
 * Reports whether manure storage has the required freeboard before spring.
 *
 * The freeboard margin keeps the store from topping over; a store filled past
 * it is a spill waiting to happen and a spread drawn from it is penalised as
 * an unsafe-freeboard runoff risk.
 */
export function manureStorageSafe(
  capacityMm: number,
  levelMm: number,
  requiredFreeboardMm: number,
): boolean {
  for (const [name, value] of [
    ['capacity', capacityMm],
    ['level', levelMm],
    ['freeboard', requiredFreeboardMm],
  ] as const) {
    if (!Number.isFinite(value) || value < 0) {
      throw new RangeError(`${name} must be finite and non-negative`);
    }
  }
  if (levelMm > capacityMm) return false;
  return capacityMm - levelMm >= requiredFreeboardMm;
}

/** Standing points lost when a waste duty is missed on inspection. */
export function wasteStandingHit(missedDuties: number): number {
  if (!Number.isSafeInteger(missedDuties) || missedDuties < 0) {
    throw new RangeError('missed duties must be a non-negative safe integer');
  }
  return Math.min(100, missedDuties * 5);
}

/** Totals the provisional handling cost of a set of duties. */
export function wasteDutyTotalCents(kinds: readonly WasteDutyKind[]): number {
  return kinds.reduce((total, kind) => total + wasteDutyCostCents(kind), 0);
}

/**
 * Nightly waste tick: a missed collection emits a once-per-due-event
 * COLLECTION_MISSED notice, and each uncontained spill posts its capped
 * liability accrual plus a neighbour-complaint notice through the standard
 * notice path (no new event types). Absent waste state is a no-op.
 */
export function advanceWasteNightTick(
  state: FarmState,
  clock: SimClock,
): FarmState {
  const waste = state.extendedSystems?.waste;
  if (waste === undefined) return state;
  let next = state;
  const applications = [...(next.programsState?.applications ?? [])];
  const funds = { ...(next.programsState?.funds ?? {}) };
  let applicationsChanged = false;
  let fundsChanged = false;

  // Missed collection: the last recorded pickup plus the provisional weekly
  // cadence is the next due date on the absolute run-day axis, so a miss that
  // straddles a year rollover is still seen. A miss accrues once per due event
  // with an idempotency stamp keyed on the due ordinal, so each missed due date
  // posts exactly one notice.
  const lastCollectionDay = waste.lastCollectionDay;
  const lastCollectionYearIndex = waste.lastCollectionYearIndex;
  // With no persisted pickup the published interval still schedules the first
  // collection from the opening day: day `WASTE_COLLECTION_INTERVAL_DAYS`.
  // `get_waste_status` reports that due date, so the Night pass must act on it
  // once instead of staying a no-op until a first manual pickup.
  const dueOrdinal =
    lastCollectionDay !== undefined && lastCollectionYearIndex !== undefined
      ? wasteDayOrdinal(lastCollectionYearIndex, lastCollectionDay) +
        WASTE_COLLECTION_INTERVAL_DAYS
      : WASTE_COLLECTION_INTERVAL_DAYS - 1;
  const dueYearIndex = Math.floor(dueOrdinal / DAYS_PER_CROP_YEAR);
  const dueDay = (dueOrdinal % DAYS_PER_CROP_YEAR) + 1;
  // Duty charged by the missed-pickup block this tick: the inspection loop
  // below must not charge the same duty a second time for the same missed due
  // event (one charge per missed due event).
  let missedPickupDutyCharged: WasteDutyKind | undefined;
  if (collectionMissed(clock.day, dueDay, clock.yearIndex, dueYearIndex)) {
    const marker = `waste_collection_missed:${dueOrdinal}`;
    if (!applications.includes(marker)) {
      applications.push(marker);
      applicationsChanged = true;
      // A missed pickup is not notice-only: the derived duty is charged once
      // per missed due event through the same cost authority as a collection.
      const missedDuty = defaultWasteDutyForState(next);
      missedPickupDutyCharged = missedDuty;
      const missedFineCents = wasteDutyCostCents(missedDuty);
      next = chargeWasteDuty(
        next,
        clock,
        missedDuty,
        wasteChargeOnceKey('collection-missed', `${dueOrdinal}`),
      );
      next = {
        ...next,
        notices: [
          ...next.notices,
          {
            id: uniqueNoticeId(
              `NOTICE-WASTE-MISSED-${dueOrdinal}`,
              next.notices,
            ),
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: 'COLLECTION_MISSED',
            message: `Waste collection missed (last pickup ${
              lastCollectionYearIndex === undefined
                ? 'opening'
                : `${lastCollectionYearIndex}/${lastCollectionDay}`
            }, due ${dueYearIndex}/${dueDay}); ${missedDuty} duty ${missedFineCents}c charged`,
            enablingTool: 'collect_waste',
          },
        ],
      };
    }
  }

  // Uncontained spills: clamped per-tick liability accrual for one reportable
  // release, bound to its soil/water spread. Each tick posts at most
  // WASTE_NIGHT_LIABILITY_CAP_CENTS via postLedgerEntry, net of the pollution
  // rider and of what was already posted for the spill, stamped once per tick
  // (wasteLiabilityStamp) so the remainder accrues on later Nights.
  for (const spill of waste.spills ?? []) {
    if (spill.containedAt !== undefined) continue;
    const status = spillReportStatus(spill);
    if (!status.reportable) continue;
    const postedKey = wasteLiabilityPostedKey(spill.id);
    const alreadyPostedCents = funds[postedKey] ?? 0;
    const stamp = wasteLiabilityStamp(spill.id, clock);
    if (applications.includes(stamp)) continue;
    const penaltyCents = spillPenaltyCents(
      spill.quantity,
      WASTE_SPILL_BASE_PENALTY_CENTS,
    );
    // Pollution-rider cover is consumed once per spill: the amount is stamped
    // so the purchased cap absorbs only the first spills up to its limit
    // instead of being re-subtracted on every spill.
    const coverKey = wasteLiabilityCoverKey(spill.id);
    let coverUsedCents = funds[coverKey];
    if (coverUsedCents === undefined) {
      const rider = pollutionRiderFor(next);
      coverUsedCents = rider.riderActive
        ? Math.min(penaltyCents, Math.max(0, rider.remainingCapCents))
        : 0;
      funds[coverKey] = coverUsedCents;
      fundsChanged = true;
      if (coverUsedCents > 0) {
        const riderState = next.extendedSystems?.pollutionRider;
        if (riderState !== undefined) {
          next = {
            ...next,
            extendedSystems: {
              ...next.extendedSystems,
              pollutionRider: {
                ...riderState,
                remainingCapCents: Math.max(
                  0,
                  (riderState.remainingCapCents ?? riderState.capCents) -
                    coverUsedCents,
                ),
              },
            },
          };
        }
      }
    }
    const accrual = wasteNightLiabilityAccrualCents({
      spillSize: spill.quantity,
      alreadyPostedCents: alreadyPostedCents + coverUsedCents,
      riderActive: false,
    });
    if (accrual <= 0) continue;
    const postCents = alreadyPostedCents + accrual;
    const ledger = postLedgerEntry(
      next.ledger,
      clock,
      `Spill penalty: ${spill.id} (soil/water spread)`,
      [
        {
          accountId: 'fines',
          direction: 'debit',
          amountCents: accrual,
        },
        { accountId: 'cash', direction: 'credit', amountCents: accrual },
      ],
      wasteChargeOnceKey(
        'spill-penalty',
        `${spill.id}:${clock.yearIndex}:${clock.day}:${clock.phase}`,
      ),
    );
    funds[postedKey] = postCents;
    fundsChanged = true;
    applications.push(stamp);
    applicationsChanged = true;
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
          id: uniqueNoticeId(`NOTICE-SPILL-${spill.id}`, next.notices),
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'SPILL_PENALTY',
          message: `Uncontained reportable spill ${spill.id} accrued ${accrual}c soil/water liability (${postCents}c posted, threshold ${status.threshold}, cap ${WASTE_NIGHT_LIABILITY_CAP_CENTS}c/tick)`,
          enablingTool: 'contain_spill',
        },
        {
          id: uniqueNoticeId(
            `NOTICE-COMPLAINT-SPILL-${spill.id}`,
            next.notices,
          ),
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'COMMUNITY_COMPLAINT',
          message: `Neighbour complaint likely over uncontained spill ${spill.id}`,
          enablingTool: 'contain_spill',
        },
      ],
    };
  }

  // Overdue regulator notice: incremental fine accrual once per due day. Each
  // overdue night posts one day of NOTICE_TO_COMPLY_DAILY_FINE_CENTS, stamped on the
  // crop-year day, so noticeFineCents accrues incrementally rather than in one charge.
  const notice = next.notices.find(
    (candidate) =>
      candidate.code === 'NOTICE_TO_COMPLY' &&
      !applications.includes(noticeToComplyComplyKey(candidate.id)),
  );
  const noticeOrdinal =
    notice === undefined
      ? 0
      : notice.yearIndex * DAYS_PER_CROP_YEAR + notice.day;
  const noticeNowOrdinal = clock.yearIndex * DAYS_PER_CROP_YEAR + clock.day;
  if (
    notice !== undefined &&
    noticeToComplyPassed(noticeOrdinal, noticeNowOrdinal)
  ) {
    const marker = `waste_notice_fine:${clock.yearIndex}:${clock.day}`;
    if (!applications.includes(marker)) {
      const fineCents = NOTICE_TO_COMPLY_DAILY_FINE_CENTS;
      if (fineCents > 0) {
        const ledger = postLedgerEntry(
          next.ledger,
          clock,
          `Overdue notice-to-comply: day ${notice.day} (due-day accrual ${clock.day})`,
          [
            {
              accountId: 'fines',
              direction: 'debit',
              amountCents: fineCents,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: fineCents,
            },
          ],
          wasteChargeOnceKey('notice-fine', `${clock.yearIndex}:${clock.day}`),
        );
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
                `NOTICE-COMPLY-FINE-${clock.yearIndex}-${clock.day}`,
                next.notices,
              ),
              day: clock.day,
              yearIndex: clock.yearIndex,
              phase: clock.phase,
              code: 'NOTICE_FINE',
              message: `Overdue notice-to-comply charged ${fineCents}c for day ${clock.day} (total ${noticeFineCents(noticeOrdinal, noticeNowOrdinal, NOTICE_TO_COMPLY_DAILY_FINE_CENTS)}c)`,
              enablingTool: 'file_report',
            },
          ],
        };
      }
      applications.push(marker);
      applicationsChanged = true;
    }
  }

  // Nightly waste inspection — the single authoritative waste-inspection
  // pass: the seeded sample prices missed duties through chargeWasteDuty;
  // dead stock past its severity-scaled deadline joins it via the ordinal
  // pairing (never count-only); the funded standing hit is applied once; each
  // duty posts once per night so a Night re-run cannot double-charge.
  {
    const missedDuties: WasteDutyKind[] = [];
    const uncontainedSpill = (waste.spills ?? []).some(
      (spill) => spill.containedAt === undefined,
    );
    if (uncontainedSpill) missedDuties.push('spill_cleanup');
    const nowOrdinal = clock.yearIndex * 365 + clock.day;
    const deadStockOverdue = next.livestock.some((herd) => {
      const remaining = outstandingDisposalDeaths(herd);
      if (remaining.length === 0) return false;
      const oldest = remaining
        .map((death) => death.ordinal)
        .reduce((min, ordinal) => Math.min(min, ordinal), nowOrdinal);
      const deadlineHours = deadStockDeadlineHours(
        deadStockConditionSeverity({
          healthPct: herd.healthPct,
          diseaseSeverity: herd.disease?.severity,
        }),
      );
      return (nowOrdinal - oldest) * 24 > deadlineHours;
    });
    if (deadStockOverdue) missedDuties.push('dead_stock');
    // A storage facility past the published freeboard band owes the
    // manure_storage duty; check it from persisted fill so the duty is
    // scheduled by state instead of waiting for a caller to name it.
    const storagePastFreeboard = (
      next.extendedSystems?.manureStorage?.facilities ?? []
    ).some(
      (facility) =>
        facility.capacityKg > 0 &&
        facility.levelKg / facility.capacityKg >= MANURE_STORAGE_DUTY_FILL_PCT,
    );
    if (storagePastFreeboard) missedDuties.push('manure_storage');
    if (missedDuties.length > 0) {
      const rider = pollutionRiderFor(next);
      const outcome = wasteInspectionOutcome({
        duties: [...WASTE_DUTY_KINDS],
        missed: missedDuties,
        seed: `waste-night:${clock.yearIndex}:${clock.day}`,
        day: clock.day,
        sampleSize: WASTE_INSPECTION_SAMPLE_SIZE,
        spillSize: 0,
        riderActive: rider.riderActive,
        riderCapCents: rider.remainingCapCents,
      });
      let inspected = next;
      for (const kind of outcome.missed) {
        const stamp = `waste_inspection_duty:${clock.yearIndex}:${clock.day}:${kind}`;
        if (applications.includes(stamp)) continue;
        if (kind === missedPickupDutyCharged) {
          // The missed-pickup block already charged this duty for the same
          // event; stamp the inspection duty so the night cannot charge twice.
          applications.push(stamp);
          applicationsChanged = true;
          continue;
        }
        inspected = chargeWasteDuty(
          inspected,
          clock,
          kind,
          wasteChargeOnceKey(
            'inspection-duty',
            `${clock.yearIndex}:${clock.day}:${kind}`,
          ),
        );
        applications.push(stamp);
        applicationsChanged = true;
      }
      if (outcome.standingHit > 0) {
        const neighbours = inspected.neighbours ?? [];
        const target =
          [...neighbours]
            .filter(
              (neighbour) =>
                neighbour.sensitiveCrop === true ||
                neighbour.waterBody === true,
            )
            .sort(
              (left, right) =>
                left.distanceKm - right.distanceKm ||
                compareCodeUnits(left.id, right.id),
            )[0] ?? neighbours[0];
        if (target !== undefined) {
          inspected = {
            ...inspected,
            neighbours: neighbours.map((neighbour) =>
              neighbour.id === target.id
                ? {
                    ...neighbour,
                    standing: Math.max(
                      0,
                      Math.min(100, neighbour.standing - outcome.standingHit),
                    ),
                    lastInteractionYearIndex: clock.yearIndex,
                    lastInteractionDay: clock.day,
                  }
                : neighbour,
            ),
          };
        }
      }
      next = {
        ...inspected,
        notices: [
          ...inspected.notices,
          {
            id: uniqueNoticeId(
              `NOTICE-WASTE-INSPECTION-${clock.yearIndex}-${clock.day}`,
              inspected.notices,
            ),
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: 'WASTE_INSPECTION',
            message: `Waste inspection sampled ${outcome.sampled.length}, missed ${outcome.missedInSample} in sample (standing ${outcome.standingHit})`,
            enablingTool: 'get_waste_status',
          },
        ],
      };
      // A missed duty is a regulator notice-to-comply. Issue one dated notice
      // per crop year so the overdue-fine sweep below has a live producer and
      // the deadline is disclosed instead of silently accruing nothing.
      const alreadyNoticed = next.notices.some(
        (candidate) =>
          candidate.code === 'NOTICE_TO_COMPLY' &&
          candidate.yearIndex === clock.yearIndex &&
          !applications.includes(noticeToComplyComplyKey(candidate.id)),
      );
      if (!alreadyNoticed) {
        const noticeDueDay = noticeToComplyDeadline(clock.day);
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: uniqueNoticeId(
                `NOTICE-COMPLY-${clock.yearIndex}-${clock.day}`,
                next.notices,
              ),
              day: clock.day,
              yearIndex: clock.yearIndex,
              phase: clock.phase,
              code: 'NOTICE_TO_COMPLY',
              message: `Notice to comply: missed waste duty ${missedDuties.join('+')} (due day ${noticeDueDay}, ${NOTICE_TO_COMPLY_DAYS} days to comply)`,
              enablingTool: 'collect_waste',
            },
          ],
        };
      }
    }
  }

  if (applicationsChanged || fundsChanged) {
    next = {
      ...next,
      programsState: {
        applications,
        funds,
      },
    };
  }

  // Unsafe forage: a combustion-risk bale is refused by the shared consumption
  // gate and its disposal is charged once per lot/crop-year through the same
  // duty seam. Stable notice ids keep a retried Night from duplicating either.
  for (const lot of next.inventory) {
    if (!isUnsafeForageLot(lot)) continue;
    const block = unsafeForageConsumptionBlock(lot, clock);
    if (block === null) continue;
    next = chargeUnsafeForageDisposalOnce(next, clock, lot.id);
    const noticeId = uniqueNoticeId(
      `NOTICE-UNSAFE-FORAGE-${lot.id}-${clock.yearIndex}`,
      next.notices,
    );
    if (!next.notices.some((notice) => notice.id === noticeId)) {
      next = {
        ...next,
        notices: [
          ...next.notices,
          {
            id: noticeId,
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: 'UNSAFE_FORAGE_REFUSED',
            message: `Forage lot ${lot.id} refused as feed (${block.code}); dispose with ${block.enablingTool}`,
            enablingTool: block.enablingTool,
          },
        ],
      };
    }
  }
  // Flower culls: a cull bunch lot left unmanaged is a waste duty. Charge it
  // once per lot and crop year so disposal avoidance has a real cash and
  // standing cost instead of an advisory-only notice.
  for (const lot of next.inventory) {
    if (!isFlowerLot(lot) || lot.unit !== 'bunch') continue;
    if (lot.quantity <= 0) continue;
    const expired =
      (lot.storageQuality?.flowerQuality?.remainingVaseLifeDays ?? 1) <= 0;
    if (persistedFlowerSaleGrade(lot) !== 'cull' && !expired) continue;
    const charged = chargeFlowerCullDisposalOnce(next, clock, lot.id);
    if (charged === next) continue;
    next = charged;
    const noticeId = uniqueNoticeId(
      `NOTICE-FLOWER-CULL-WASTE-${lot.id}-${clock.yearIndex}`,
      next.notices,
    );
    if (!next.notices.some((notice) => notice.id === noticeId)) {
      next = {
        ...next,
        notices: [
          ...next.notices,
          {
            id: noticeId,
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: 'FLOWER_CULL_WASTE',
            message: `Unmanaged cull flower lot ${lot.id} charged the flower_cull waste duty; compost with manage_manure action=pile lotId=${lot.id} or dispose with dispose_flower_lot`,
            enablingTool: 'dispose_flower_lot',
          },
        ],
      };
    }
  }
  return next;
}

/** Require day. */
function requireDay(value: number, name: string): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`${name} must be a non-negative safe integer`);
  }
}

/**
 * Regulation-catalogue linkage for waste duties. Each duty names the
 * regulation domain that prices it (label law, nutrient plan, spill
 * reporting). The realism/regulations catalog is still a stub, so the refs
 * are provisional domain strings citing the plan section — not catalog ids —
 * until the catalogue lands (then this table gains the ids).
 */
export const WASTE_DUTY_REGULATIONS: Readonly<
  Record<
    WasteDutyKind,
    { readonly regulation: string; readonly requirement: string }
  >
> = {
  container_return: {
    regulation: 'label_law',
    requirement: 'triple-rinse and return labelled containers (04 label rules)',
  },
  chemical_disposal: {
    regulation: 'label_law',
    requirement:
      'expired product never applied; labelled disposal only (04 §2)',
  },
  spill_cleanup: {
    regulation: 'spill_reporting',
    requirement:
      'contain within 24 h; reportable spills filed with the regulator',
  },
  used_oil: {
    regulation: 'waste_handling',
    requirement: 'used oil to a registered collection, never to soil or drain',
  },
  tyres_batteries: {
    regulation: 'waste_handling',
    requirement: 'tyres and batteries to a registered collection point',
  },
  plastic_twine: {
    regulation: 'waste_handling',
    requirement: 'twine and wrap collected, not burned or buried',
  },
  dead_stock: {
    regulation: 'animal_health_code',
    requirement: 'dead stock disposed within 24–72 h of death',
  },
  manure_storage: {
    regulation: 'nutrient_management_plan',
    requirement: 'required freeboard held before spring; no topping over',
  },
  dust_control: {
    regulation: 'nuisance_code',
    requirement: 'harvest dust kept off neighbours where practicable',
  },
  well_decommission: {
    regulation: 'water_code',
    requirement: 'disused wells sealed to the published standard',
  },
  noxious_weeds: {
    regulation: 'weed_act',
    requirement: 'listed weeds controlled before seed set',
  },
  flower_cull: {
    regulation: 'waste_handling',
    requirement:
      'cull flower bunches composted or disposed, not left unmanaged on the yard',
  },
};

/** Regulation linkage for one waste duty. */
export function wasteDutyRegulation(kind: WasteDutyKind): {
  readonly regulation: string;
  readonly requirement: string;
} {
  const linkage = WASTE_DUTY_REGULATIONS[kind];
  if (linkage === undefined) {
    throw new RangeError(`unknown waste duty: ${kind}`);
  }
  return linkage;
}

/** Fill share at or above which a storage facility owes the manure_storage duty. */
export const MANURE_STORAGE_DUTY_FILL_PCT = 0.9;

/**
 * Derives the waste duty a pickup must settle from persisted state instead of
 * letting the caller pick it. Purpose: a full lagoon is a manure_storage duty
 * and an uncontained spill is a spill_cleanup, so `collect_waste` with no duty
 * argument charges the obligation the farm actually owes. Owner: waste
 * handling; Sync: shared by get_waste_status, collect_waste and the Night
 * missed-collection fine.
 */
export function defaultWasteDutyForState(state: FarmState): WasteDutyKind {
  const spills = state.extendedSystems?.waste?.spills ?? [];
  if (spills.some((spill) => spill.containedAt === undefined)) {
    return 'spill_cleanup';
  }
  const facilities = state.extendedSystems?.manureStorage?.facilities ?? [];
  if (
    facilities.some(
      (facility) =>
        facility.capacityKg > 0 &&
        facility.levelKg / facility.capacityKg >= MANURE_STORAGE_DUTY_FILL_PCT,
    )
  ) {
    return 'manure_storage';
  }
  return 'container_return';
}

/**
 * Published identity and live obligation summary for the `waste duty` entity.
 * Purpose: every read surface (get_waste_status, manage_manure status,
 * get_mmp_status, observation) exposes the same catalogue, due date and open
 * spill count from persisted state. Owner: waste system; Sync: the duty table
 * is `WASTE_DUTY_KINDS`, not a storage facility kind.
 */
export function wasteDutySummary(state: FarmState): {
  readonly identity: 'waste_duty';
  readonly dutyKinds: readonly WasteDutyKind[];
  readonly dutyCount: number;
  readonly baseSpillPenaltyCents: number;
  readonly collectionIntervalDays: number;
  readonly noticeToComplyDays: number;
  readonly deadStockDeadlineHours: {
    readonly min: number;
    readonly max: number;
  };
  readonly defaultDuty: WasteDutyKind;
  readonly lastCollectionDay: number | null;
  readonly lastCollectionYearIndex: number | null;
  readonly openSpills: number;
  readonly totalSpills: number;
  readonly dutyCatalogueTotalCents: number;
  readonly due: boolean;
  readonly nextCollectionDay: number | null;
  readonly enablingTool: 'collect_waste';
} {
  const waste = state.extendedSystems?.waste;
  const spills = waste?.spills ?? [];
  const lastCollectionDay = waste?.lastCollectionDay ?? null;
  const lastCollectionYearIndex = waste?.lastCollectionYearIndex ?? null;
  const scheduledByState =
    lastCollectionDay !== null && lastCollectionYearIndex !== null;
  const dueOrdinal = scheduledByState
    ? wasteDayOrdinal(lastCollectionYearIndex, lastCollectionDay) +
      WASTE_COLLECTION_INTERVAL_DAYS
    : WASTE_COLLECTION_INTERVAL_DAYS - 1;
  const dueYearIndex = Math.floor(dueOrdinal / DAYS_PER_CROP_YEAR);
  const dueDay = (dueOrdinal % DAYS_PER_CROP_YEAR) + 1;
  return {
    identity: 'waste_duty',
    dutyKinds: WASTE_DUTY_KINDS,
    dutyCount: WASTE_DUTY_KINDS.length,
    baseSpillPenaltyCents: WASTE_SPILL_BASE_PENALTY_CENTS,
    collectionIntervalDays: WASTE_COLLECTION_INTERVAL_DAYS,
    noticeToComplyDays: NOTICE_TO_COMPLY_DAYS,
    deadStockDeadlineHours: {
      min: DEAD_STOCK_DEADLINE_MIN_HOURS,
      max: DEAD_STOCK_DEADLINE_MAX_HOURS,
    },
    defaultDuty: defaultWasteDutyForState(state),
    lastCollectionDay,
    lastCollectionYearIndex,
    openSpills: spills.filter((spill) => spill.containedAt === undefined)
      .length,
    totalSpills: spills.length,
    dutyCatalogueTotalCents: wasteDutyTotalCents(WASTE_DUTY_KINDS),
    due: collectionMissed(
      state.clock.day,
      dueDay,
      state.clock.yearIndex,
      dueYearIndex,
    ),
    nextCollectionDay: nextCollectionDay(state.clock.day, [dueDay]),
    enablingTool: 'collect_waste',
  };
}

/**
 * Seeded inspection sampling: orders the duty list by an `events`-stream
 * draw per duty and takes the first N. Deterministic for (seed, day, duties).
 */
export function sampleWasteDutiesForInspection(
  duties: readonly WasteDutyKind[],
  seed: string,
  day: number,
  sampleSize: number,
): readonly WasteDutyKind[] {
  if (!Number.isSafeInteger(day) || day < 0) {
    throw new RangeError('inspection day must be a non-negative safe integer');
  }
  if (!Number.isSafeInteger(sampleSize) || sampleSize < 0) {
    throw new RangeError('sample size must be a non-negative safe integer');
  }
  return [...duties]
    .map((duty, index) => ({
      duty,
      draw: uniform(seed, 'events', day, `waste_inspection:${duty}`, index),
    }))
    .sort(
      (left, right) =>
        left.draw - right.draw || compareCodeUnits(left.duty, right.duty),
    )
    .slice(0, sampleSize)
    .map((entry) => entry.duty);
}

/** Provisional pollution-rider cap (cents) when no rider is on file. */
export const POLLUTION_RIDER_DEFAULT_CAP_CENTS = 0;

/** Provisional rider premium as a share of the purchased cover cap. */
export const POLLUTION_RIDER_PREMIUM_RATE = 0.1;

/** Published one-time premium for a pollution-rider cap, in cents. */
export function pollutionRiderPremiumCents(capCents: number): number {
  if (!Number.isSafeInteger(capCents) || capCents < 0) {
    throw new RangeError('rider cap must be non-negative whole cents');
  }
  return Math.round(capCents * POLLUTION_RIDER_PREMIUM_RATE);
}

/**
 * Pollution-rider liability: the spill penalty less the rider cover. An
 * active rider absorbs up to its cap; without one the farm carries the full
 * penalty. Rider issuance and pricing live in non-crop insurance (chunk 24);
 * this is the liability math the inspection outcome reports.
 */
export function pollutionLiabilityCents(input: {
  readonly spillSize: number;
  readonly basePenaltyCentsPerUnit?: number;
  readonly riderActive: boolean;
  readonly riderCapCents?: number;
}): number {
  const base = input.basePenaltyCentsPerUnit ?? WASTE_SPILL_BASE_PENALTY_CENTS;
  const penalty = spillPenaltyCents(input.spillSize, base);
  const cap = input.riderCapCents ?? POLLUTION_RIDER_DEFAULT_CAP_CENTS;
  if (!Number.isSafeInteger(cap) || cap < 0) {
    throw new RangeError('rider cap must be non-negative whole cents');
  }
  if (!input.riderActive) return penalty;
  return Math.max(0, penalty - cap);
}

/** Persists a pollution rider; cover is a state fact, never a caller argument. */
export function activatePollutionRider(
  state: FarmState,
  capCents: number,
): FarmState {
  if (!Number.isSafeInteger(capCents) || capCents < 0) {
    throw new RangeError('rider cap must be non-negative whole cents');
  }
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      pollutionRider: { active: true, capCents, remainingCapCents: capCents },
    },
  };
}

/** Reads the persisted pollution rider from state for liability math. */
export function pollutionRiderFor(state: FarmState): {
  readonly riderActive: boolean;
  readonly riderCapCents: number;
  readonly remainingCapCents: number;
} {
  const rider = state.extendedSystems?.pollutionRider;
  return rider === undefined
    ? {
        riderActive: false,
        riderCapCents: POLLUTION_RIDER_DEFAULT_CAP_CENTS,
        remainingCapCents: 0,
      }
    : {
        riderActive: rider.active,
        riderCapCents: rider.capCents,
        remainingCapCents: rider.remainingCapCents ?? rider.capCents,
      };
}

/** Forage inventory products that carry the unsafe-forage consumption gate. */
export const FORAGE_LOT_PRODUCT_IDS: readonly string[] = [
  'hay',
  'silage',
  'alfalfa',
];

/**
 * Floor of the published forage price band. A factor at or below it means the
 * bale was delayed or rained on enough to be unsafe as feed, so the price
 * factor is a persisted unsafe flag and not just a grade discount.
 */
export const UNSAFE_FORAGE_PRICE_FACTOR_FLOOR = 0.75;

/** Duty band reused for one unsafe-forage disposal charge (integer cents). */
export const UNSAFE_FORAGE_DISPOSAL_DUTY: WasteDutyKind = 'chemical_disposal';

/** True when a persisted inventory lot is unsafe forage. */
export function isUnsafeForageLot(lot: InventoryLotState): boolean {
  if (
    !FORAGE_LOT_PRODUCT_IDS.includes(lot.productId) &&
    lot.storageQuality?.handlingClass !== 'forage'
  ) {
    return false;
  }
  const grade = typeof lot.grade === 'string' ? lot.grade.toLowerCase() : '';
  if (UNSOUND_LOT_GRADES.has(grade)) return true;
  const moisture = lot.storageQuality?.moisturePct ?? lot.moisturePct;
  if (
    typeof moisture === 'number' &&
    Number.isFinite(moisture) &&
    moisture >= WET_BALING_SEVERE_MOISTURE_PCT
  ) {
    return true;
  }
  const factor = lot.foragePriceFactor;
  return (
    typeof factor === 'number' &&
    Number.isFinite(factor) &&
    factor <= UNSAFE_FORAGE_PRICE_FACTOR_FLOOR
  );
}

/**
 * Routes an unsafe forage lot through the shared consumption gate. The gate
 * authority stays in food-safety; this helper only projects the persisted
 * unsafe flag onto the grade that authority already refuses, so a feed-ration
 * or feed-sale caller cannot price a combustion-risk bale as sound feed.
 */
export function unsafeForageConsumptionBlock(
  lot: InventoryLotState,
  clock: SimClock,
): LotConsumptionBlock | null {
  if (!isUnsafeForageLot(lot)) return null;
  return (
    lotConsumptionBlock({ ...lot, grade: 'unsafe' }, clock, {
      requireTraceability: false,
    }) ?? { code: 'UNSOUND_LOT', enablingTool: 'sample_lot' }
  );
}

/** Idempotency stamp: one disposal charge per unsafe forage lot per crop year. */
export function unsafeForageDisposalStampId(
  lotId: string,
  yearIndex: number,
): string {
  return `unsafe_forage_disposal:${lotId}:${yearIndex}`;
}

/**
 * Prices disposal of one unsafe forage lot exactly once per crop year through
 * the shared duty charge. The returned state is unchanged on a retry, and the
 * amount is the published whole-cent duty cost — never a caller price.
 */
export function chargeUnsafeForageDisposalOnce(
  state: FarmState,
  clock: SimClock,
  lotId: string,
): FarmState {
  const stamp = unsafeForageDisposalStampId(lotId, clock.yearIndex);
  const applications = state.programsState?.applications ?? [];
  if (applications.includes(stamp)) return state;
  const charged = chargeWasteDuty(
    state,
    clock,
    UNSAFE_FORAGE_DISPOSAL_DUTY,
    wasteChargeOnceKey('unsafe-forage', `${lotId}:${clock.yearIndex}`),
  );
  return {
    ...charged,
    programsState: {
      applications: [...applications, stamp],
      funds: state.programsState?.funds ?? {},
    },
  };
}

/** Idempotency stamp: one flower-cull waste charge per lot per crop year. */
export function flowerCullWasteStampId(
  lotId: string,
  yearIndex: number,
): string {
  return `flower_cull_waste:${lotId}:${yearIndex}`;
}

/** True when a cull flower lot is still on hand and unmanaged. */
export function hasUnmanagedFlowerCullLot(state: FarmState): boolean {
  return state.inventory.some(
    (lot) =>
      isFlowerLot(lot) &&
      lot.unit === 'bunch' &&
      lot.quantity > 0 &&
      (persistedFlowerSaleGrade(lot) === 'cull' ||
        (lot.storageQuality?.flowerQuality?.remainingVaseLifeDays ?? 1) <= 0),
  );
}

/**
 * Charges the flower-cull waste duty once per lot and crop year and applies
 * the shared missed-duty standing hit to the nearest neighbour. The returned
 * state is unchanged on a retry, so a replayed Night cannot double-charge.
 */
export function chargeFlowerCullDisposalOnce(
  state: FarmState,
  clock: SimClock,
  lotId: string,
): FarmState {
  const stamp = flowerCullWasteStampId(lotId, clock.yearIndex);
  const applications = state.programsState?.applications ?? [];
  if (applications.includes(stamp)) return state;
  const charged = chargeWasteDuty(
    state,
    clock,
    'flower_cull',
    wasteChargeOnceKey('flower-cull', `${lotId}:${clock.yearIndex}`),
  );
  const standingHit = wasteStandingHit(1);
  const neighbours = charged.neighbours ?? [];
  const target =
    [...neighbours]
      .filter(
        (neighbour) =>
          neighbour.sensitiveCrop === true || neighbour.waterBody === true,
      )
      .sort(
        (left, right) =>
          left.distanceKm - right.distanceKm ||
          compareCodeUnits(left.id, right.id),
      )[0] ?? neighbours[0];
  const withStanding =
    target === undefined
      ? charged
      : {
          ...charged,
          neighbours: neighbours.map((neighbour) =>
            neighbour.id === target.id
              ? {
                  ...neighbour,
                  standing: Math.max(
                    0,
                    Math.min(100, neighbour.standing - standingHit),
                  ),
                  lastInteractionYearIndex: clock.yearIndex,
                  lastInteractionDay: clock.day,
                }
              : neighbour,
          ),
        };
  return {
    ...withStanding,
    programsState: {
      applications: [...applications, stamp],
      funds: charged.programsState?.funds ?? state.programsState?.funds ?? {},
    },
  };
}

/** Outcome of a waste inspection over a sampled duty set. */
export interface WasteInspectionOutcome {
  readonly sampled: readonly WasteDutyKind[];
  readonly missed: readonly WasteDutyKind[];
  readonly missedInSample: number;
  readonly standingHit: number;
  readonly liabilityCents: number;
  readonly regulations: readonly string[];
}

/**
 * Waste inspection outcome: the seeded sample, the missed duties inside it,
 * the standing hit (existing scale) and the pollution-rider liability for an
 * uncontained spill found in the sample. Regulation refs ride along per duty.
 */
export function wasteInspectionOutcome(input: {
  readonly duties: readonly WasteDutyKind[];
  readonly missed: readonly WasteDutyKind[];
  readonly seed: string;
  readonly day: number;
  readonly sampleSize: number;
  readonly spillSize?: number;
  readonly riderActive?: boolean;
  readonly riderCapCents?: number;
}): WasteInspectionOutcome {
  const sampled = sampleWasteDutiesForInspection(
    input.duties,
    input.seed,
    input.day,
    input.sampleSize,
  );
  const missedSet = new Set(input.missed);
  const missed = sampled.filter((duty) => missedSet.has(duty));
  const spillSize = input.spillSize ?? 0;
  if (!Number.isFinite(spillSize) || spillSize < 0) {
    throw new RangeError('spill size must be finite and non-negative');
  }
  return {
    sampled,
    missed,
    missedInSample: missed.length,
    standingHit: wasteStandingHit(missed.length),
    liabilityCents: pollutionLiabilityCents({
      spillSize,
      riderActive: input.riderActive ?? false,
      ...(input.riderCapCents === undefined
        ? {}
        : { riderCapCents: input.riderCapCents }),
    }),
    regulations: [
      ...new Set(sampled.map((duty) => wasteDutyRegulation(duty).regulation)),
    ],
  };
}
