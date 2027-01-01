/** Shared info-economy helpers for split registry modules, kept cycle-free. */

import type { InfoEconomyExtension } from '../../engine/info-state.ts';
import { ownerDailyHourCeiling } from '../../engine/labor.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import type { FarmState } from '../../engine/state/types.ts';

// @lat: [[design-decisions#Design decisions#Cycle-free module graph]]
/** Network state view shared across info registry modules. */
export type NetworkState = NonNullable<
  NonNullable<FarmState['extendedSystems']>['infoNetwork']
> &
  InfoEconomyExtension;

/** Shared cap used by split registry modules (`info-events.ts`, `info-value.ts`). */
export const MAX_OWNER_WORK_HOURS_PER_DAY = ownerDailyHourCeiling();

/** Reads the info-network section from farm state. */
export function readInfo(state: FarmState): NetworkState {
  return (state.extendedSystems?.infoNetwork ?? { rumours: 0 }) as NetworkState;
}

/** Writes the info-network section back to farm state. */
export function withInfo(state: FarmState, info: NetworkState): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      infoNetwork: info,
    },
  };
}

/** Owner hours already worked today. */
export function ownerHoursToday(state: FarmState): number {
  return state.extendedSystems?.wellbeing?.workedHoursToday ?? 0;
}

/** Adds owner hours to today's wellbeing record. */
export function addOwnerHours(state: FarmState, hours: number): FarmState {
  const wellbeing = state.extendedSystems?.wellbeing;
  if (wellbeing === undefined || hours <= 0) return state;
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      wellbeing: {
        ...wellbeing,
        workedHoursToday: (wellbeing.workedHoursToday ?? 0) + hours,
      },
    },
  };
}

/** Posts a professional-fee debit and credits cash. */
export function payCash(
  state: FarmState,
  amountCents: number,
  memo: string,
  accountId = 'professional_fees',
): FarmState {
  if (amountCents <= 0) return state;
  const ledger = postLedgerEntry(state.ledger, state.clock, memo, [
    {
      accountId,
      direction: 'debit',
      amountCents,
    },
    {
      accountId: 'cash',
      direction: 'credit',
      amountCents,
    },
  ]);
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
}
