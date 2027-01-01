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
  type BeeChore,
  recordBeeChoreHours,
  selectBeeChoreWorker,
} from '../../engine/labor-system.ts';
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
 * Records the bounded per-phase counter and binds the chosen qualified worker
 * (or owner) for a direct-charge bee chore. Capacity is enforced by consuming
 * the worker's daily chore hours seam (or the owner's worked-hours seam); the
 * phase cap remains a guard and overtime charge, not the capacity authority.
 */
function withApiaryChoreCount(
  result: ToolInvocationResult,
  state: FarmState,
  input: Record<string, unknown>,
  colonyId: string,
): ToolInvocationResult {
  const action = stringArg(input, 'action');
  if (
    result.code !== 'OK' ||
    result.state === state ||
    !DIRECT_CHARGE_CHORE_ACTIONS.has(action)
  ) {
    return result;
  }
  const binding = selectBeeChoreWorker(result.state, action as BeeChore);
  if (binding === undefined) {
    return result;
  }
  const boundState = recordBeeChoreHours(result.state, binding);
  const phaseKey = `${state.clock.yearIndex}-${state.clock.day}-${state.clock.phase}`;
  const apiary = boundState.apiary.map((entry) =>
    entry.colony.id === colonyId
      ? {
          ...entry,
          chorePhaseKey: phaseKey,
          choreCount:
            (entry.chorePhaseKey === phaseKey ? (entry.choreCount ?? 0) : 0) +
            1,
          choreHours:
            Math.round(
              ((entry.chorePhaseKey === phaseKey
                ? (entry.choreHours ?? 0)
                : 0) +
                binding.hours) *
                1000,
            ) / 1000,
        }
      : entry,
  );
  const latest = apiary.find((entry) => entry.colony.id === colonyId);
  const choreCount = latest?.choreCount ?? 0;
  const bindingData = {
    workerId: binding.workerId,
    workerHours: binding.hours,
    ownerChore: binding.owner,
  };
  if (choreCount <= APIARY_CHORE_PHASE_CAP) {
    return {
      ...result,
      state: { ...boundState, apiary },
      data: {
        ...(typeof result.data === 'object' && result.data !== null
          ? result.data
          : {}),
        directCharge: true,
        choreCount,
        choreCapacityBound: choreCount > APIARY_CHORE_PHASE_CAP,
        ...bindingData,
      },
    };
  }
  const onceKey = apiaryChoreOvertimeOnceKey(colonyId, phaseKey);
  const cost = apiaryChoreOvertimeCost();
  const posted = postOnceKeyedLedgerEntry(
    boundState.ledger,
    boundState.clock,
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
          ...boundState.finance,
          cashCents: accountBalanceCents(posted.ledger, 'cash'),
        },
        notices: [
          ...boundState.notices,
          {
            id: uniqueNoticeId(
              `NOTICE-CHORE-CAP-${colonyId}-${phaseKey}`,
              boundState.notices,
            ),
            day: boundState.clock.day,
            yearIndex: boundState.clock.yearIndex,
            phase: boundState.clock.phase,
            code: CHORE_CAP_EXCEEDED_CODE,
            message: `${colonyId}: ${String(choreCount)} chores in phase ${phaseKey} exceed the ${String(APIARY_CHORE_PHASE_CAP)}-chore cap`,
          },
        ],
      }
    : {};
  return {
    ...result,
    state: { ...boundState, ...settled, apiary },
    data: {
      ...(typeof result.data === 'object' && result.data !== null
        ? result.data
        : {}),
      directCharge: true,
      choreCount,
      choreCapacityBound: true,
      ...bindingData,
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
    const filtered =
      colonyId === ''
        ? state.apiary
        : state.apiary.filter((entry) => entry.colony.id === colonyId);
    // Record the inspection day on the colony so the apiary-season/inspect
    // lifecycle duty has a persisted state fact to audit instead of a
    // read-only no-op. A missing colony is still reported as UNKNOWN_ID.
    const inspectedState =
      filtered.length === 0
        ? state
        : {
            ...state,
            apiary: state.apiary.map((entry) =>
              colonyId === '' || entry.colony.id === colonyId
                ? {
                    ...entry,
                    lastInspectionYearIndex: state.clock.yearIndex,
                    lastInspectionDay: state.clock.day,
                  }
                : entry,
            ),
          };
    return {
      state: inspectedState,
      code: colonyId !== '' && filtered.length === 0 ? 'UNKNOWN_ID' : 'OK',
      data: filtered.map((entry) => ({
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

  if (action === 'harvest') {
    const harvested = harvestApiaryHoney(state, context, input);
    const colonyId =
      stringArg(input, 'colonyId') || state.apiary[0]?.colony.id || '';
    return withApiaryChoreCount(harvested, state, input, colonyId);
  }
  if (action === 'sell_honey' || action === 'sell' || action === 'trade') {
    return {
      state,
      code: 'USE_MARKET_TOOL',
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
    data: {
      ...apiary,
      hivePurchaseCents: rules.hive_value_cents,
      hiveValueCents: apiary.valueCents,
      hiveValuationBasis: 'health-weighted',
      hiveValuationFormula:
        'hive_value_cents * (population / starting_population) * (healthPct / 100) * (1 - sitingHazardFactor) + syrupReserveValueCents',
    },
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
