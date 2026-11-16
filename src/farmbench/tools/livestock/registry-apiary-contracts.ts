/** Implements tool actions for inspecting and accepting apiary pollination contracts. */

import { uniform } from '../../core/rng.ts';
import type { ApiaryPollinationContract } from '../../engine/bees.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  asRecord,
  numberArg,
  stringArg,
  type ToolInvocationContext,
  type ToolInvocationResult,
} from '../registry-types.ts';

interface PollinationOffer {
  readonly offerId: string;
  readonly yearIndex: number;
  readonly startDay: number;
  readonly endDay: number;
  readonly feeCentsPerHive: number;
  readonly maxHives: number;
}

/** Finds the next available pollination contract offer for the current apiary. */
function nextPollinationOffer(
  state: FarmState,
  context?: ToolInvocationContext,
): PollinationOffer | undefined {
  const rules = context?.catalog?.apiary.colony;
  if (
    rules === undefined ||
    rules.nectar_season_start_day > rules.nectar_season_end_day
  ) {
    return undefined;
  }
  let yearIndex =
    state.clock.day < rules.nectar_season_start_day
      ? state.clock.yearIndex
      : state.clock.yearIndex + 1;
  const contracts = state.apiaryContracts ?? [];
  if (contracts.some((contract) => contract.yearIndex === yearIndex)) {
    yearIndex += 1;
  }
  if (yearIndex > state.clock.yearIndex + 1) return undefined;
  const reserved = new Set(
    contracts
      .filter(
        (contract) =>
          contract.status === 'accepted' && contract.yearIndex === yearIndex,
      )
      .flatMap((contract) => contract.colonyIds),
  );
  const maxHives = state.apiary.filter(
    (entry) =>
      entry.colony.population > 0 &&
      entry.colony.healthPct > 0 &&
      !reserved.has(entry.colony.id),
  ).length;
  if (maxHives === 0) return undefined;
  // Without a run seed the offer is the plain catalog price; seeded runs get a
  // deterministic +/-10% bid around it.
  const bidFactor =
    typeof context?.seed === 'string' && context.seed.length > 0
      ? 0.9 +
        uniform(context.seed, 'apiary', yearIndex, 'pollination-bid', 0) * 0.2
      : 1;
  return {
    offerId: `POLL-${yearIndex}-${rules.nectar_season_start_day}-${rules.nectar_season_end_day}`,
    yearIndex,
    startDay: rules.nectar_season_start_day,
    endDay: rules.nectar_season_end_day,
    feeCentsPerHive: Math.max(
      1,
      Math.round(rules.pollination_fee_cents_per_colony * bidFactor),
    ),
    maxHives,
  };
}

// @lat: [[tool-plumbing#Tool plumbing#Bees and apiary]]
/** Applies the requested changes to apiary contracts and reports the resulting state. */
export function manageApiaryContracts(
  state: FarmState,
  args: unknown,
  context?: ToolInvocationContext,
): ToolInvocationResult {
  const input = asRecord(args);
  const action = stringArg(input, 'action');
  if (action === 'inspect_contracts') {
    return {
      state,
      code: 'OK',
      data: { contracts: state.apiaryContracts ?? [] },
    };
  }
  if (action === 'offers') {
    if (context?.catalog?.apiary.colony === undefined) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { reason: 'apiary contract catalog is unavailable' },
      };
    }
    const offer = nextPollinationOffer(state, context);
    if (
      offer === undefined &&
      context.catalog.apiary.colony.nectar_season_start_day >
        context.catalog.apiary.colony.nectar_season_end_day
    ) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { reason: 'apiary nectar-season window is invalid' },
      };
    }
    return {
      state,
      code: 'OK',
      data: { offers: offer === undefined ? [] : [offer] },
    };
  }
  if (action === 'accept_contract') {
    const offerId = stringArg(input, 'offerId');
    const hiveCount = numberArg(input, 'hiveCount');
    const offer = nextPollinationOffer(state, context);
    if (offer === undefined || offer.offerId !== offerId) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { offerId, reason: 'pollination offer is unavailable' },
      };
    }
    if (!Number.isSafeInteger(hiveCount) || hiveCount <= 0) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { hiveCount, reason: 'hiveCount must be a positive integer' },
      };
    }
    if (hiveCount > offer.maxHives) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { hiveCount, maxHives: offer.maxHives },
      };
    }
    const reserved = new Set(
      (state.apiaryContracts ?? [])
        .filter(
          (contract) =>
            contract.status === 'accepted' &&
            contract.yearIndex === offer.yearIndex,
        )
        .flatMap((contract) => contract.colonyIds),
    );
    const colonyIds = state.apiary
      .filter(
        (entry) =>
          entry.colony.population > 0 &&
          entry.colony.healthPct > 0 &&
          !reserved.has(entry.colony.id),
      )
      .slice(0, hiveCount)
      .map((entry) => entry.colony.id);
    if (colonyIds.length !== hiveCount) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { hiveCount, availableHives: colonyIds.length },
      };
    }
    const contract: ApiaryPollinationContract = {
      id: offer.offerId,
      yearIndex: offer.yearIndex,
      startDay: offer.startDay,
      endDay: offer.endDay,
      feeCentsPerHive: offer.feeCentsPerHive,
      colonyIds,
      acceptedYearIndex: state.clock.yearIndex,
      acceptedDay: state.clock.day,
      status: 'accepted',
    };
    return {
      state: {
        ...state,
        apiaryContracts: [...(state.apiaryContracts ?? []), contract],
      },
      code: 'OK',
      data: { contract },
    };
  }
  return { state, code: 'VALIDATION_ERROR', data: { action } };
}
