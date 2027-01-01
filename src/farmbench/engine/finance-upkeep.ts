/**
 * T8 Night deferred-upkeep accrual (split from `finance-system.ts` for the
 * 1,250-line file-size gate). Pure move; no behavior change (POST hardening).
 */
import { uniqueNoticeId } from '../core/ids.ts';
import type { SimClock } from './clock.ts';
import { applyEffects } from './effects.ts';
import type { FarmState } from './state/types.ts';
import { upkeepDebtByCategory } from './upkeep.ts';

// @lat: [[enterprise-economics#Enterprise economics#Upkeep, insurance, and lending]]
/**
 * Weekly deferred-upkeep accrual rate in cents per debt point (deferralTradeoff
 * rate). Owner: engine/finance-upkeep.ts. Sync: keep in step with the daily
 * proration in `applyUpkeepDeferredAccrual` and the upkeep debt-point scale.
 */
export const UPKEEP_DEFERRED_ACCRUAL_WEEKLY_CENTS_PER_POINT = 100;

/** Days per week the prorated daily accrual divides by. */
export const UPKEEP_DEFERRED_ACCRUAL_DAYS_PER_WEEK = 7;

/**
 * Crop-year bound on cumulative deferred-upkeep accruals at one debt load: a
 * crop year holds at most 53 weekly accruals, so the cumulative posting can
 * never exceed a full year of neglect at the current debt load. Anything
 * beyond is a replay artifact and is clamped.
 */
export const UPKEEP_DEFERRED_ACCRUAL_WEEKS_PER_YEAR_CAP = 53;

/** Persisted per-tick marker key: at most one accrual per (year, day, phase). */
export function upkeepDeferredAccrualTickKey(clock: SimClock): string {
  return `upkeep_accrual_tick:${clock.yearIndex}:${clock.day}:${clock.phase}`;
}

/** Persisted cumulative accrual key for one crop year. */
export function upkeepDeferredAccrualTotalKey(yearIndex: number): string {
  if (!Number.isSafeInteger(yearIndex) || yearIndex < 0) {
    throw new RangeError('upkeep accrual year index must be non-negative');
  }
  return `upkeep_accrual_total:${yearIndex}`;
}

/**
 * Persisted annual-cap key for one crop year. The cap is a high-water mark:
 * it is stored when accrual first posts and can only grow, so a later drop in
 * debt load cannot shrink the bound below what was already accrued.
 */
export function upkeepDeferredAccrualCapKey(yearIndex: number): string {
  if (!Number.isSafeInteger(yearIndex) || yearIndex < 0) {
    throw new RangeError('upkeep accrual year index must be non-negative');
  }
  return `upkeep_accrual_cap:${yearIndex}`;
}

/**
 * Published cumulative ceiling for one crop year: 53 weekly accruals at the
 * current debt load. Purpose: bounds the year's total posting even if the
 * Night observer ever runs twice for one tick.
 */
export function upkeepDeferredAccrualAnnualCapCents(
  totalDebtPoints: number,
): number {
  if (!Number.isFinite(totalDebtPoints) || totalDebtPoints < 0) {
    throw new RangeError('upkeep debt points must be finite and non-negative');
  }
  return Math.round(
    totalDebtPoints *
      UPKEEP_DEFERRED_ACCRUAL_WEEKLY_CENTS_PER_POINT *
      UPKEEP_DEFERRED_ACCRUAL_WEEKS_PER_YEAR_CAP,
  );
}

/** T8 Night deferred-upkeep accrual (realism_v1 only, observer posting). */
export function applyUpkeepDeferredAccrual(
  state: FarmState,
  clock: SimClock,
): FarmState {
  const items = state.upkeep?.items ?? [];
  if (items.length === 0) return state;
  const funds = state.programsState?.funds ?? {};
  const tickKey = upkeepDeferredAccrualTickKey(clock);
  if ((funds[tickKey] ?? 0) > 0) return state;
  const totals = upkeepDebtByCategory(items, clock.day);
  const totalPoints = Object.values(totals).reduce(
    (total, points) => total + points,
    0,
  );
  if (totalPoints <= 0) return state;
  // 100c per debt point per week (deferralTradeoff rate), prorated daily.
  const dailyCents = Math.round(
    (totalPoints * UPKEEP_DEFERRED_ACCRUAL_WEEKLY_CENTS_PER_POINT) /
      UPKEEP_DEFERRED_ACCRUAL_DAYS_PER_WEEK,
  );
  if (dailyCents <= 0) return state;
  const totalKey = upkeepDeferredAccrualTotalKey(clock.yearIndex);
  const capKey = upkeepDeferredAccrualCapKey(clock.yearIndex);
  const cumulativeCents = funds[totalKey] ?? 0;
  const capCents = Math.max(
    funds[capKey] ?? 0,
    upkeepDeferredAccrualAnnualCapCents(totalPoints),
  );
  const accrualCents = Math.min(
    dailyCents,
    Math.max(0, capCents - cumulativeCents),
  );
  const withMarkers: FarmState = {
    ...state,
    programsState: {
      applications: state.programsState?.applications ?? [],
      funds: {
        ...funds,
        [tickKey]: 1,
        [totalKey]: cumulativeCents + accrualCents,
        [capKey]: Math.max(capCents, cumulativeCents),
      },
    },
  };
  if (accrualCents <= 0) return withMarkers;
  const posted = applyEffects(
    withMarkers,
    [
      {
        type: 'post',
        memo: 'Upkeep deferred accrual',
        entries: [
          {
            accountId: 'repairs',
            direction: 'debit',
            amountCents: accrualCents,
          },
          {
            accountId: 'cash',
            direction: 'credit',
            amountCents: accrualCents,
          },
        ],
      },
    ],
    clock,
  );
  return {
    ...posted,
    notices: [
      ...posted.notices,
      {
        id: uniqueNoticeId(
          `NOTICE-UPKEEP-ACCRUAL-${clock.yearIndex}-${clock.day}`,
          posted.notices,
        ),
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: 'UPKEEP_DEBT_ACCRUAL',
        message: `Deferred upkeep accrues ${accrualCents} cents on ${totalPoints} debt points`,
      },
    ],
  };
}
