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
/** T8 Night deferred-upkeep accrual (realism_v1 only, observer posting). */
export function applyUpkeepDeferredAccrual(
  state: FarmState,
  clock: SimClock,
): FarmState {
  const items = state.upkeep?.items ?? [];
  if (items.length === 0) return state;
  const totals = upkeepDebtByCategory(items);
  const totalPoints = Object.values(totals).reduce(
    (total, points) => total + points,
    0,
  );
  if (totalPoints <= 0) return state;
  // 100c per debt point per week (deferralTradeoff rate), prorated daily.
  const accrualCents = Math.round((totalPoints * 100) / 7);
  if (accrualCents <= 0) return state;
  const posted = applyEffects(
    state,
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
