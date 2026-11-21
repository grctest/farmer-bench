import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  asRecord,
  stringArg,
  type ToolInvocationContext,
  type ToolInvocationResult,
} from '../registry-types.ts';
import { harvestApiaryHoney } from './registry-apiary-harvest.ts';
import { manageApiaryUpkeep, planHiveMove } from './registry-apiary-upkeep.ts';

import {
  manageBeesExtraction,
  manageBeesFeed,
  manageBeesForage,
  manageBeesGrade,
  manageBeesPlace,
  manageBeesReposition,
  manageBeesRequeue,
  manageBeesSplit,
  manageBeesStanding,
  manageBeesStorage,
  manageBeesTreat,
  manageBeesWater,
} from './registry-livestock-bees-actions.ts';
// @lat: [[tool-plumbing#Tool plumbing#Bees and apiary]]
/** Applies the requested changes to bees and reports the resulting state. */
export function manageBees(
  state: FarmState,
  args: unknown,
  context?: ToolInvocationContext,
): ToolInvocationResult {
  const input = asRecord(args);
  const action = stringArg(input, 'action') || 'inspect';
  if (action === 'inspect') {
    const colonyId = stringArg(input, 'colonyId');
    const apiary =
      colonyId === ''
        ? state.apiary
        : state.apiary.filter((entry) => entry.colony.id === colonyId);
    return {
      state,
      code: colonyId !== '' && apiary.length === 0 ? 'UNKNOWN_ID' : 'OK',
      data: apiary.map((entry) => ({
        ...entry,
        condition: {
          healthPct: entry.colony.healthPct,
          population: entry.colony.population,
          honeyKg: entry.colony.honeyKg,
          miteLevel: entry.colony.miteLevel,
          waterL: entry.colony.waterL ?? 0,
          feedEtaTicks: entry.beeFeedTicksRemaining ?? null,
        },
      })),
    };
  }
  const upkeep = manageApiaryUpkeep(state, args, context);
  if (upkeep !== null) return upkeep;
  // Hive-move plans live in the upkeep split (file-size limits): briefing a
  // move names distance, night timing, forage target and contract terms.
  const planned = planHiveMove(state, args);
  if (planned !== null) return planned;
  if (action === 'place') return manageBeesPlace(state, input, context);
  if (action === 'feed') return manageBeesFeed(state, input, context);
  if (action === 'water') return manageBeesWater(state, input, context);
  if (action === 'treat') return manageBeesTreat(state, input, context);
  if (action === 'requeen') return manageBeesRequeue(state, input, context);
  if (action === 'split') return manageBeesSplit(state, input, context);
  if (action === 'reposition')
    return manageBeesReposition(state, input, context);

  if (action === 'grade' || action === 'honey_grade')
    return manageBeesGrade(state, input, context);

  if (action === 'extraction' || action === 'extraction_plan')
    return manageBeesExtraction(state, input, context);

  if (action === 'storage' || action === 'dry_storage')
    return manageBeesStorage(state, input, context);

  if (action === 'forage' || action === 'forage_report')
    return manageBeesForage(state, input, context);

  if (action === 'standing' || action === 'buyer_standing')
    return manageBeesStanding(state, input, context);

  if (action === 'harvest') return harvestApiaryHoney(state, context, input);
  if (action !== 'establish') {
    return { state, code: 'VALIDATION_ERROR', data: { action } };
  }

  const rules = context?.catalog?.apiary.colony;
  if (rules === undefined) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { reason: 'apiary catalog is unavailable' },
    };
  }
  if (state.apiary.length >= rules.max_colonies) {
    return {
      state,
      code: 'CAPACITY_EXCEEDED',
      data: { maxColonies: rules.max_colonies },
    };
  }
  if (state.finance.cashCents < rules.hive_value_cents) {
    return {
      state,
      code: 'INSUFFICIENT_FUNDS',
      data: { requiredCents: rules.hive_value_cents },
    };
  }

  const colonyId = `B-${String(state.apiary.length + 1).padStart(3, '0')}`;
  const colony = {
    id: colonyId,
    healthPct: rules.starting_health_pct,
    population: rules.starting_population,
    honeyKg: 0,
    miteLevel: rules.starting_mite_level,
  };
  const apiary = {
    colony,
    queenStatus: 'queenright' as const,
    placement: 'yard' as const,
    placementFactor: 1,
    placementConfigured: false,
    valueCents: Math.round(
      rules.hive_value_cents * (rules.starting_health_pct / 100),
    ),
  };
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    `Establish apiary colony ${colonyId}`,
    [
      {
        accountId: 'apiary',
        direction: 'debit',
        amountCents: rules.hive_value_cents,
      },
      {
        accountId: 'cash',
        direction: 'credit',
        amountCents: rules.hive_value_cents,
      },
    ],
  );
  return {
    state: {
      ...state,
      apiary: [...state.apiary, apiary],
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      ledger,
    },
    code: 'OK',
    data: apiary,
  };
}
