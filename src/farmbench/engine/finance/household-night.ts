/** Night household subsystem: structures wear and the household draw.
 *
 * Purpose: the monthly provisional structures decrement (so repair_structure
 * and upkeep deferral have a consequence) plus the nightly household cash draw.
 * Owner: engine/finance/. Sync: runs third/fourth in the Night order.
 */
import { applyEffects } from '../effects.ts';
import { applyStructureConditionWrite } from '../machinery.ts';
import type { FarmState } from '../state/types.ts';
import type { FinanceNightContext } from './night-context.ts';

// @lat: [[finance-night#Night finance internals#Lifecycle and household]]
export const MANURE_FACILITY_MONTHLY_WEAR_PCT = 0.5;

/** Applies monthly structures wear from weather and use. */
export function structuresWearNight(
  state: FarmState,
  ctx: FinanceNightContext,
): FarmState {
  // Structures wear from weather and use; monthly provisional decrement
  // so repair_structure and upkeep deferral have a real consequence.
  if (ctx.clock.day % 30 !== 0) {
    return state;
  }
  const worn: FarmState = {
    ...state,
    structures: state.structures.map((structure) =>
      applyStructureConditionWrite(
        structure,
        Math.max(0, Math.round((structure.condition - 0.5) * 10) / 10),
      ),
    ),
  };
  const storage = worn.extendedSystems?.manureStorage;
  if (storage === undefined || storage.facilities.length === 0) return worn;
  return {
    ...worn,
    extendedSystems: {
      ...worn.extendedSystems,
      manureStorage: {
        ...storage,
        facilities: storage.facilities.map((facility) => ({
          ...facility,
          conditionPct: Math.max(
            0,
            Math.round(
              (facility.conditionPct - MANURE_FACILITY_MONTHLY_WEAR_PCT) * 10,
            ) / 10,
          ),
        })),
      },
    },
  };
}

/** Posts the nightly household cash draw. */
export function householdDrawNight(
  state: FarmState,
  ctx: FinanceNightContext,
): FarmState {
  const householdCents = Math.round(
    state.finance.householdDrawCentsPerMonth / 30,
  );
  if (householdCents <= 0) {
    return state;
  }
  return applyEffects(
    state,
    [
      {
        type: 'post',
        memo: 'Nightly household draw',
        entries: [
          {
            accountId: 'utilities',
            direction: 'debit',
            amountCents: householdCents,
          },
          {
            accountId: 'cash',
            direction: 'credit',
            amountCents: householdCents,
          },
        ],
      },
    ],
    ctx.clock,
  );
}
