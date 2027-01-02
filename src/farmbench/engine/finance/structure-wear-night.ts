/** Night structure wear subsystem.
 *
 * Purpose: the monthly provisional structures decrement (so repair_structure
 * and upkeep deferral have a consequence).
 * Owner: engine/finance/. Sync: runs third/fourth in the Night order.
 */
import { absoluteRunDay } from '../../core/calendar.ts';
import { applyStructureConditionWrite } from '../machinery.ts';
import type { FarmState } from '../state/types.ts';
import type { FinanceNightContext } from './night-context.ts';

// @lat: [[finance-night#Night finance internals#Lifecycle and structure wear]]
export const MANURE_FACILITY_MONTHLY_WEAR_PCT = 0.5;

/**
 * Perennial block structures are carried as an undepreciated capital asset:
 * their NAV basis is the establishment cost (see `perennialBlockValueCents`),
 * not a condition-worn resale. They are excluded from generic structure wear
 * and removed at their carried resale through `removeBlock`.
 */
const PERENNIAL_BLOCK_STRUCTURE_PREFIX = 'PERENNIAL-';

/**
 * Applies monthly structures wear from weather and use.
 *
 * The cadence is keyed to the ordinal absolute run day (`yearIndex * 365 +
 * day`) rather than the resetting crop-year `clock.day`, so the 30-day
 * interval stays 30 days when a Night crosses the year boundary.
 */
export function structuresWearNight(
  state: FarmState,
  ctx: FinanceNightContext,
): FarmState {
  // Structures wear from weather and use; monthly provisional decrement
  // so repair_structure and upkeep deferral have a real consequence.
  if ((absoluteRunDay(ctx.clock.yearIndex, ctx.clock.day) + 1) % 30 !== 0) {
    return state;
  }
  const worn: FarmState = {
    ...state,
    structures: state.structures.map((structure) =>
      structure.id.startsWith(PERENNIAL_BLOCK_STRUCTURE_PREFIX)
        ? structure
        : applyStructureConditionWrite(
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
