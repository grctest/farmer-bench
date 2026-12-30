import { uniqueNoticeId } from '../../core/ids.ts';
import {
  APIARY_CHORE_PHASE_CAP,
  allocateColonyId,
} from '../../engine/apiary-gates.ts';
import {
  apiaryChoreOvertimeCost,
  apiaryChoreOvertimeOnceKey,
  apiaryObservationProjection,
  CHORE_CAP_EXCEEDED_CODE,
} from '../../engine/apiary-quality.ts';
import {
  COLONY_WATER_DEFAULT_L,
  disposeColony,
  sellHiveColony,
} from '../../engine/bees.ts';
import { droughtActiveForState } from '../../engine/events.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
  postOnceKeyedLedgerEntry,
} from '../../engine/ledger.ts';
import type { FarmState } from '../../engine/state/types.ts';
import { droughtSeverityForState } from '../../engine/water-rights.ts';
import { weatherForStateRead } from '../../engine/weather.ts';
import { effectiveWorkWindowSmokeIndex } from '../../engine/work-windows.ts';
import {
  asRecord,
  stringArg,
  type ToolInvocationContext,
  type ToolInvocationResult,
} from '../registry-types.ts';
import { harvestApiaryHoney } from './registry-apiary-harvest.ts';
import { manageApiaryUpkeep, planHiveMove } from './registry-apiary-upkeep.ts';

import {
  manageBeesCleanStorage,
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

/** Chore actions that charge labour directly instead of binding a crew slot. */
const DIRECT_CHARGE_CHORE_ACTIONS = new Set([
  'place',
  'feed',
  'water',
  'treat',
  'requeen',
  'split',
  'reposition',
  'harvest',
  'clean_storage',
  'ventilate_storage',
]);

/**
 * Records a bounded per-phase counter for direct-charge bee chores so the
 * advertised capacity is represented in state even though these handlers do
 * not create a scheduler work order.
 */
function withApiaryChoreCount(
  result: ToolInvocationResult,
  state: FarmState,
  input: Record<string, unknown>,
  colonyId: string,
): ToolInvocationResult {
  if (
    result.code !== 'OK' ||
    result.state === state ||
    !DIRECT_CHARGE_CHORE_ACTIONS.has(stringArg(input, 'action'))
  ) {
    return result;
  }
  const phaseKey = `${state.clock.yearIndex}-${state.clock.day}-${state.clock.phase}`;
  const apiary = result.state.apiary.map((entry) =>
    entry.colony.id === colonyId
      ? {
          ...entry,
          chorePhaseKey: phaseKey,
          choreCount:
            (entry.chorePhaseKey === phaseKey ? (entry.choreCount ?? 0) : 0) +
            1,
        }
      : entry,
  );
  const latest = apiary.find((entry) => entry.colony.id === colonyId);
  const choreCount = latest?.choreCount ?? 0;
  if (choreCount <= APIARY_CHORE_PHASE_CAP) {
    return {
      ...result,
      state: { ...result.state, apiary },
      data: {
        ...(typeof result.data === 'object' && result.data !== null
          ? result.data
          : {}),
        directCharge: true,
        choreCount,
        choreCapacityBound: choreCount > APIARY_CHORE_PHASE_CAP,
      },
    };
  }
  const onceKey = apiaryChoreOvertimeOnceKey(colonyId, phaseKey);
  const cost = apiaryChoreOvertimeCost();
  const posted = postOnceKeyedLedgerEntry(
    result.state.ledger,
    result.state.clock,
    `Apiary chore overtime ${colonyId} ${phaseKey}`,
    [
      {
        accountId: 'professional_fees',
        direction: 'debit',
        amountCents: cost.costCents,
      },
      {
        accountId: 'cash',
        direction: 'credit',
        amountCents: cost.costCents,
      },
    ],
    onceKey,
  );
  const settled = posted.posted
    ? {
        ledger: posted.ledger,
        finance: {
          ...result.state.finance,
          cashCents: accountBalanceCents(posted.ledger, 'cash'),
        },
        notices: [
          ...result.state.notices,
          {
            id: uniqueNoticeId(
              `NOTICE-CHORE-CAP-${colonyId}-${phaseKey}`,
              result.state.notices,
            ),
            day: result.state.clock.day,
            yearIndex: result.state.clock.yearIndex,
            phase: result.state.clock.phase,
            code: CHORE_CAP_EXCEEDED_CODE,
            message: `${colonyId}: ${String(choreCount)} chores in phase ${phaseKey} exceed the ${String(APIARY_CHORE_PHASE_CAP)}-chore cap`,
          },
        ],
      }
    : {};
  return {
    ...result,
    state: { ...result.state, ...settled, apiary },
    data: {
      ...(typeof result.data === 'object' && result.data !== null
        ? result.data
        : {}),
      directCharge: true,
      choreCount,
      choreCapacityBound: true,
      ...(posted.posted
        ? {
            domainCode: CHORE_CAP_EXCEEDED_CODE,
            overtimeCents: cost.costCents,
            overtimeOnceKey: onceKey,
          }
        : {}),
    },
  };
}

/**
 * State-authoritative forage readout for one colony (BEE-01).
 *
 * Purpose: the old `manage_bees action=inspect` call passed bare farm state to
 * `apiaryObservationProjection`, so its second argument had no `tMaxC` and the
 * projection fell back to a fabricated 10 C / 0 C day while settlement used the
 * real resolved weather, seam-field bloom, smoke and drought. This helper pins
 * one shared, state-derived input set so the published index matches the seam
 * the settlement path reads. Owner: tools/livestock/registry-livestock-bees.ts;
 * the duplicate engine copy was removed so this is the single caller-facing
 * wrapper around the canonical `apiaryObservationProjection`.
 */
export function forageReadoutFor(
  state: FarmState,
  entry: FarmState['apiary'][number],
  seed: string | undefined,
  apiaryRules?: {
    readonly nectar_season_start_day: number;
    readonly nectar_season_end_day: number;
    readonly daily_nectar_flow_kg: number;
  },
): ReturnType<typeof apiaryObservationProjection> {
  const weather = weatherForStateRead({
    seed,
    climate: state.climate,
    yearIndex: state.clock.yearIndex,
    day: state.clock.day,
    ...(state.events === undefined ? {} : { events: state.events }),
    tick: state.clock.ticks,
  });
  const droughtActive = droughtActiveForState(state, state.clock);
  const droughtSeverity = droughtSeverityForState(state);
  const smokeIndex = effectiveWorkWindowSmokeIndex(state, state.clock.ticks);
  const projectionWeather =
    weather === undefined
      ? undefined
      : {
          tMaxC: weather.tMaxC,
          tMinC: weather.tMinC,
          windMs: weather.windMs,
          precipMm: weather.precipMm,
          ...(smokeIndex === null ? {} : { smokeIndex }),
        };
  return apiaryObservationProjection({
    entry,
    clock: state.clock,
    fields: state.fields,
    apiarySeams: state.apiarySeams ?? [],
    ...(apiaryRules === undefined ? {} : { nectarSeasonRules: apiaryRules }),
    ...(projectionWeather === undefined ? {} : { weather: projectionWeather }),
    ...(droughtActive ? { droughtActive: true, droughtSeverity } : {}),
  });
}

// @lat: [[tool-plumbing#Tool plumbing#Bees and apiary]]
/** Applies the requested changes to bees and reports the resulting state. */
function manageBeesCore(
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
        // Live observation projection (not advisory-only): bloom/water/dearth
        // and the settled honey grade for this colony on this state's seams.
        projection: forageReadoutFor(
          state,
          entry,
          context?.seed,
          context?.catalog?.apiary.colony,
        ),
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
  if (action === 'dispose_colony' || action === 'sell_hive') {
    const colonyId =
      stringArg(input, 'colonyId') || stringArg(input, 'colony_id');
    if (colonyId.length === 0) {
      return { state, code: 'VALIDATION_ERROR', data: { action } };
    }
    const removed =
      action === 'dispose_colony'
        ? disposeColony(state, colonyId, state.clock)
        : sellHiveColony(state, colonyId, state.clock);
    if (!removed.ok) {
      return {
        state,
        code: removed.code,
        data: {
          ...(removed.enablingTool === undefined
            ? {}
            : { enablingTool: removed.enablingTool }),
        },
      };
    }
    return withApiaryChoreCount(
      {
        state: removed.state,
        code: 'OK',
        data: {
          colonyId: removed.colonyId,
          grade: removed.grade,
          distressed: removed.distressed,
          amountCents: removed.amountCents,
        },
      },
      state,
      input,
      removed.colonyId,
    );
  }

  if (action === 'grade' || action === 'honey_grade')
    return manageBeesGrade(state, input, context);

  if (action === 'extraction' || action === 'extraction_plan')
    return manageBeesExtraction(state, input, context);

  if (action === 'storage' || action === 'dry_storage')
    return manageBeesStorage(state, input, context);

  if (action === 'clean_storage' || action === 'ventilate_storage')
    return manageBeesCleanStorage(state, input, context);

  if (action === 'forage' || action === 'forage_report')
    return manageBeesForage(state, input, context);

  if (action === 'standing' || action === 'buyer_standing')
    return manageBeesStanding(state, input, context);

  if (action === 'harvest') return harvestApiaryHoney(state, context, input);
  if (action === 'sell_honey' || action === 'sell' || action === 'trade') {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        action,
        reason:
          'honey sells through the markets tool; manage_bees does not settle a sale',
        enablingTool: 'sell_product',
        productId: 'honey_extracted',
      },
    };
  }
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
      data: {
        enablingTool: 'borrow_operating_line',
        requiredCents: rules.hive_value_cents,
      },
    };
  }

  const { id: colonyId, highWater } = allocateColonyId(state);
  const colony = {
    id: colonyId,
    healthPct: rules.starting_health_pct,
    population: rules.starting_population,
    honeyKg: 0,
    miteLevel: rules.starting_mite_level,
    waterL: COLONY_WATER_DEFAULT_L,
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
      extendedSystems: {
        ...state.extendedSystems,
        apiaryColonyHighWater: highWater,
      },
      ledger,
    },
    code: 'OK',
    data: apiary,
  };
}

/** Dispatches a bee action and records direct-charge chore capacity. */
export function manageBees(
  state: FarmState,
  args: unknown,
  context?: ToolInvocationContext,
): ToolInvocationResult {
  const input = asRecord(args);
  const result = manageBeesCore(state, args, context);
  const colonyId =
    stringArg(input, 'colonyId') || stringArg(input, 'colony_id');
  const chosen =
    colonyId.length > 0 ? colonyId : (result.state.apiary[0]?.colony.id ?? '');
  return withApiaryChoreCount(result, state, input, chosen);
}
