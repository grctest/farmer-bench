/** Parses and executes deterministic scripted farm actions for benchmark scenarios. */
import type { LoadedCatalogBundle } from '../catalog/loader.ts';
import {
  absoluteRunDay,
  DAYS_PER_CROP_YEAR,
  runDayFromCalendarDate,
} from '../core/calendar.ts';
import {
  canonicalStringify,
  defineHashExemptMetadata,
} from '../core/canonical.ts';
import { clockAtTick } from '../engine/clock.ts';
import {
  ecosystemEnrollmentRecordForSeason,
  verifyEcosystemCredits,
} from '../engine/ecosystem-markets.ts';
import { createRun, stateHash } from '../engine/facade.ts';
import { accountBalanceCents, assertLedgerBalanced } from '../engine/ledger.ts';
import {
  type SchedulerFairnessSummary,
  schedulerFairnessSummary,
} from '../engine/scheduler/carry-over.ts';
import {
  bankruptcyReason,
  type FarmScoreBreakdown,
  scoreFarmRun,
} from '../engine/scoring.ts';
import { gridLiveChecksum } from '../engine/spatial/grid-tick.ts';
import type { DifficultyTier, FarmState } from '../engine/state/types.ts';
import {
  createSession,
  invokeTool,
  invokeToolCore,
  type ToolSession,
} from './dispatcher.ts';
import {
  observationModeFromArgs,
  observationWithSessionContext,
} from './dispatcher-transcript.ts';
import type { ObservabilityLevel } from './observability.ts';
import {
  type PerturbationProfileId,
  perturbationProfile,
  perturbedToolName,
  translatePerturbedCall,
} from './perturbation.ts';
import {
  runScriptedFarmYearDays,
  type ScriptedCrop,
  type ScriptedField,
  type ScriptedMachine,
} from './scripted-day-loop.ts';
import type { ScriptedInvoke } from './scripted-recovery.ts';
import { buildStewardshipReport } from './stewardship.ts';

const SCRIPTED_CROP_ROTATION = ['corn_early', 'soybean'] as const;

export type SalesMechanicScenario =
  | 'pulse_grain_sale'
  | 'limit_order_fill'
  | 'futures_options_settlement'
  | 'grade_moisture_settlement'
  | 'specialty_ip_malting_sale'
  | 'certification_welfare_sale'
  | 'livestock_cull_auction'
  | 'machinery_resale_auction'
  | 'structure_land_sale'
  | 'energy_biogas_ecosystem_credits'
  | 'custom_hire'
  | 'forage_byproduct_sale'
  | 'elevator_buyer_ranking'
  | 'imagery_freshness_lifecycle';

export const SALES_MECHANIC_SCENARIOS: readonly SalesMechanicScenario[] = [
  'pulse_grain_sale',
  'limit_order_fill',
  'futures_options_settlement',
  'grade_moisture_settlement',
  'specialty_ip_malting_sale',
  'certification_welfare_sale',
  'livestock_cull_auction',
  'machinery_resale_auction',
  'structure_land_sale',
  'energy_biogas_ecosystem_credits',
  'custom_hire',
  'forage_byproduct_sale',
  'elevator_buyer_ranking',
  'imagery_freshness_lifecycle',
];

export const SALES_MECHANIC_CORE_SCENARIOS: readonly SalesMechanicScenario[] =
  SALES_MECHANIC_SCENARIOS;

export interface SalesMechanicScenarioResult {
  readonly scenario: SalesMechanicScenario;
  readonly seed: string;
  readonly outcome: string;
  readonly finalHash: string;
  readonly navCents: number;
  readonly openingNavCents: number;
  readonly terminalNavCents: number;
  readonly profitCents: number;
  readonly ledgerBalanced: boolean;
  readonly targetAccount: string;
  readonly targetValueFlowCents: number;
  readonly toolCodes: readonly {
    readonly tool: string;
    readonly code: string;
  }[];
}

export function sanitizeCanonicalInput<T>(value: T): T {
  const seen = new WeakMap<object, unknown>();
  const visit = (current: unknown): unknown => {
    if (current === null || typeof current !== 'object') return current;
    const cached = seen.get(current);
    if (cached !== undefined) return cached;
    if (current instanceof Map) {
      const copy = new Map<string, unknown>();
      seen.set(current, copy);
      for (const [key, item] of current) {
        if (item !== undefined) copy.set(key, visit(item));
      }
      return copy;
    }
    if (current instanceof Set) {
      const copy = new Set<unknown>();
      seen.set(current, copy);
      for (const item of current) {
        if (item !== undefined) copy.add(visit(item));
      }
      return copy;
    }
    if (Array.isArray(current)) {
      const copy: unknown[] = [];
      seen.set(current, copy);
      for (const item of current)
        copy.push(item === undefined ? null : visit(item));
      return copy;
    }
    const copy: Record<string, unknown> = {};
    seen.set(current, copy);
    for (const [key, item] of Object.entries(current)) {
      if (item !== undefined) copy[key] = visit(item);
    }
    return copy;
  };
  return visit(value) as T;
}

/**
 * Hashes the live state for a reference probe. The sanitizer must be identity
 * on a canonical state; if it is not, that is a probe failure, not a reason to
 * hash a rewritten copy.
 */
function probeStateHash(state: FarmState): string {
  const sanitized = sanitizeCanonicalInput(state);
  if (canonicalStringify(sanitized) !== canonicalStringify(state)) {
    throw new TypeError(
      'scripted state sanitizer is not identity; the reference probe must hash the live state',
    );
  }
  return stateHash(state);
}

// @lat: [[runner-scripts#Scripted runs and runners#Scripted farm driver]]
/** Named scripted execution path variant used across scripted. */
export type ScriptedExecutionPath = 'direct' | 'dispatcher';

/** Optional experiment hooks used by difficulty-tier scenario runs. */
export interface ScriptedRunOptions {
  readonly catalog?: LoadedCatalogBundle;
  readonly difficulty?: DifficultyTier;
  readonly spatial?: Partial<import('../engine/state/types.ts').SpatialConfig>;
  readonly livestockDetail?: import('../engine/state/types.ts').LivestockDetail;
  /** Rotate across all starting fields, one field per crop year. */
  readonly allFields?: boolean;
  readonly transformState?: (state: FarmState) => FarmState;
  /** Information fidelity carried by the scripted session (not engine physics). */
  readonly observability?: ObservabilityLevel;
  /**
   * Interface perturbation profile the scripted invoker emits. Suffixed
   * profiles emit `_v2` names and translate them back before dispatch so the
   * deterministic driver exercises the same round trip as a provider.
   */
  readonly perturbation?: PerturbationProfileId;
  /** Optional per-day hook run before each scripted day's actions. */
  readonly onDay?: (invoke: ScriptedInvoke, state: FarmState) => Promise<void>;
  /** Full invariant hub after every tick instead of the Night-close cadence. */
  readonly validateAlways?: boolean;
  /** Optional tillage policy applied to the first field before the first year. */
  readonly tillageSystem?: import('../engine/state/field-state.ts').TillageSystem;
  /** Optional observer invoked after every scripted tool call (driver traces). */
  readonly onToolCall?: (entry: {
    readonly tool: string;
    readonly code: string;
  }) => void;
  /**
   * Attach a persisted run store to the scripted session so every phase commit
   * writes its `grid-chunk-delta-v1` snapshot record (persisted-codec
   * evidence at year scale). Absent for the default in-memory drive.
   */
  readonly persistence?: {
    readonly runId: string;
    readonly store: import('../persistence/run-store.ts').RunStore;
  };
}

/** Inventory quantity integrality summary recorded on every scripted run. */
export interface QuantityIntegritySummary {
  readonly lotCount: number;
  readonly nonIntegerLotCount: number;
  readonly maxFractionalPart: number;
}

/** Counts inventory lots that violate the safe-integer quantity contract. */
export function quantityIntegritySummary(
  state: FarmState,
): QuantityIntegritySummary {
  let nonIntegerLotCount = 0;
  let maxFractionalPart = 0;
  for (const lot of state.inventory) {
    if (!Number.isSafeInteger(lot.quantity)) nonIntegerLotCount += 1;
    const fractionalPart = Math.abs(lot.quantity - Math.round(lot.quantity));
    if (fractionalPart > maxFractionalPart) {
      maxFractionalPart = fractionalPart;
    }
  }
  return {
    lotCount: state.inventory.length,
    nonIntegerLotCount,
    maxFractionalPart,
  };
}

/** Per-year completion reason recorded when a scripted year yields no crop lot. */
export type ScriptedYearCompletionReason =
  | 'completed'
  | 'weather_killed'
  | 'work_stalled'
  | 'no_crop_lots';

/** Structured outcome of one scripted crop year. */
export interface ScriptedYearOutcome {
  readonly yearIndex: number;
  readonly cropId: string;
  readonly planted: boolean;
  readonly harvestStarted: boolean;
  readonly cropLots: number;
  readonly weatherKilled: boolean;
  readonly workStalled: boolean;
  readonly completionReason: ScriptedYearCompletionReason;
}

/** Bounded lifecycle counts derived from the final work-order set. */
export interface WorkOrderLifecycleCounters {
  readonly total: number;
  readonly proposed: number;
  readonly reserved: number;
  readonly queued: number;
  readonly active: number;
  readonly paused: number;
  readonly complete: number;
  readonly cancelled: number;
  readonly failed: number;
}

/** Summarises the terminal and live work-order buckets present in `state`. */
export function workOrderLifecycleCounters(
  state: FarmState,
): WorkOrderLifecycleCounters {
  let proposed = 0;
  let reserved = 0;
  let queued = 0;
  let active = 0;
  let paused = 0;
  let complete = 0;
  let cancelled = 0;
  let failed = 0;
  for (const order of state.workOrders) {
    switch (order.status) {
      case 'proposed':
        proposed += 1;
        break;
      case 'reserved':
        reserved += 1;
        break;
      case 'queued':
        queued += 1;
        break;
      case 'active':
        active += 1;
        break;
      case 'paused_weather':
      case 'paused_operator':
      case 'paused_zone_blocked':
        paused += 1;
        break;
      case 'complete':
        complete += 1;
        break;
      case 'cancelled':
        cancelled += 1;
        break;
      case 'failed':
        failed += 1;
        break;
    }
  }
  return {
    total: state.workOrders.length,
    proposed,
    reserved,
    queued,
    active,
    paused,
    complete,
    cancelled,
    failed,
  };
}

/** Structured scripted run result exchanged between scripted callers. */
export interface ScriptedRunResult {
  readonly seed: string;
  readonly completedYears: number;
  readonly cropYears: readonly string[];
  readonly yearOutcomes: readonly ScriptedYearOutcome[];
  readonly ticks: number;
  readonly finalHash: string;
  /** Whole-world grid checksum at the end of the run (persisted codec evidence). */
  readonly gridLiveChecksum?: string;
  readonly navCents: number;
  readonly score: FarmScoreBreakdown;
  readonly harvestedCropLots: number;
  readonly harvestedCropQuantity: number;
  readonly quantityIntegrity: QuantityIntegritySummary;
  readonly schedulerFairness: SchedulerFairnessSummary;
  /** Bounded lifecycle bucket counts for the final work-order set. */
  readonly workOrderLifecycle: WorkOrderLifecycleCounters;
  readonly soldCropLots: number;
  readonly rejectedCropLots: number;
  readonly cropSaleRevenueCents: number;
  readonly feedOrdersPlaced: number;
  readonly feedCostsCents: number;
  readonly rentCostsCents: number;
  readonly debtCents: number;
  readonly collectedEggLots: number;
  readonly livestockSalesRevenueCents: number;
  readonly layerHead: number;
  readonly layerHealthPct: number;
  /** Multi-year climate regime timeline (history plus the active regime). */
  readonly climateTimeline: readonly {
    readonly id: string;
    readonly regimeId: string;
    readonly kind: string;
    readonly startedYearIndex: number;
    readonly startedDay: number;
    readonly endsYearIndex: number;
    readonly endsDay: number;
    readonly severity: number;
  }[];
  /** Multi-year stewardship view; present once more than one crop year ran. */
  readonly stewardship?: import('./stewardship.ts').StewardshipReport;
  /** Non-enumerable terminal state for run persistence; excluded from JSON output. */
  readonly finalState?: FarmState;
}

function scriptedToolInvoker(
  session: ToolSession,
  executionPath: ScriptedExecutionPath,
) {
  return (name: string, args: unknown = {}) =>
    executionPath === 'direct'
      ? invokeDirectTool(session, name, args)
      : invokeTool(session, name, args);
}

/**
 * Exposes scripted calls through the profile's visible tool-name surface and
 * translates them back before dispatch. Suffix profiles therefore exercise
 * the same alias round trip as a provider without a live model.
 */
function perturbedScriptedInvoker<
  T extends { readonly ok: boolean; readonly code: string },
>(
  invoke: (name: string, args?: unknown) => Promise<T> | T,
  perturbation: PerturbationProfileId | undefined,
): (name: string, args?: unknown) => Promise<T> {
  if (
    perturbation === undefined ||
    perturbationProfile(perturbation).toolSuffix === undefined
  ) {
    return (name: string, args: unknown = {}) =>
      Promise.resolve(invoke(name, args));
  }
  return (name: string, args: unknown = {}) => {
    const raw = {
      name: perturbedToolName(name, perturbation),
      args: args as Record<string, unknown>,
    };
    const canonical = translatePerturbedCall(raw, perturbation);
    return Promise.resolve(invoke(canonical.name, canonical.args));
  };
}

async function createScriptedFarmSession(
  seed: string,
  executionPath: ScriptedExecutionPath,
  prelude: Parameters<typeof runScriptedFarmYears>[3],
  options: ScriptedRunOptions,
  years = 1,
) {
  const loaded = await createRun({
    seed,
    runHorizonDays: years * DAYS_PER_CROP_YEAR,
    ...(options.catalog === undefined ? {} : { catalog: options.catalog }),
    ...(options.difficulty === undefined
      ? {}
      : { difficulty: options.difficulty }),
    ...(options.spatial === undefined ? {} : { spatial: options.spatial }),
    ...(options.livestockDetail === undefined
      ? {}
      : { livestockDetail: options.livestockDetail }),
    ...(options.validateAlways === true ? { validateAlways: true } : {}),
  });
  const run =
    options.transformState === undefined
      ? loaded
      : { ...loaded, state: options.transformState(loaded.state) };
  const session = createSession(run, undefined, options.persistence, {
    horizonEndAbsoluteDay:
      absoluteRunDay(run.state.clock.yearIndex, run.state.clock.day) +
      years * DAYS_PER_CROP_YEAR,
    ...(options.observability === undefined
      ? {}
      : { observability: options.observability }),
  });
  const baseInvoke = perturbedScriptedInvoker(
    scriptedToolInvoker(session, executionPath),
    options.perturbation,
  );
  const observe = options.onToolCall;
  const invoke =
    observe === undefined
      ? baseInvoke
      : async (name: string, args?: unknown) => {
          const result = await baseInvoke(name, args);
          observe({ tool: name, code: result.code });
          return result;
        };
  if (prelude !== undefined) {
    await prelude((name, args) => Promise.resolve(invoke(name, args)));
  }
  if (options.tillageSystem !== undefined) {
    await invoke('set_tillage_system', {
      fieldId: 'F-001',
      tillageSystem: options.tillageSystem,
    });
  }
  const machine = run.state.machinery.machines[0];
  const equipmentById = new Map(
    run.catalog.equipment.machines.map((entry) => [entry.id, entry]),
  );
  const ownedEquipment = (
    candidate: (typeof run.state.machinery.machines)[number],
  ) => equipmentById.get(candidate.equipmentId ?? '');
  const powerUnitFor = (operation: string) =>
    run.state.machinery.machines.find((candidate) => {
      const entry = ownedEquipment(candidate);
      return (
        entry?.mount === 'self_propelled' &&
        (entry.capabilities as readonly string[]).includes(operation)
      );
    });
  const implementFor = (operation: string) =>
    run.state.machinery.machines.find((candidate) => {
      const entry = ownedEquipment(candidate);
      return (
        entry?.mount === 'tractor' &&
        (entry.capabilities as readonly string[]).includes(operation)
      );
    });
  const headerForCrop = (cropId: string) =>
    run.catalog.equipment.machines.find(
      (entry) =>
        entry.kind === 'header' &&
        entry.capabilities.includes('harvest') &&
        (entry.crop_scope as readonly string[]).includes(cropId),
    );
  const plantPowerUnit = powerUnitFor('transport_machine') ?? machine;
  const plantImplement = implementFor('plant');
  const harvestPowerUnit = powerUnitFor('harvest') ?? machine;
  const cropRotation = SCRIPTED_CROP_ROTATION.map((cropId) => {
    const crop = run.catalog.crops.crops.find(
      (candidate) => candidate.id === cropId,
    );
    if (crop === undefined) {
      throw new TypeError(`scripted crop rotation is missing ${cropId}`);
    }
    return crop;
  });
  const layerHerd = run.state.livestock.find(
    (candidate) => candidate.speciesId === 'layer',
  );
  const layerAnimal = run.catalog.animals.animals.find(
    (candidate) => candidate.id === 'layer',
  );
  if (
    machine === undefined ||
    plantPowerUnit === undefined ||
    plantImplement === undefined ||
    harvestPowerUnit === undefined ||
    layerHerd === undefined ||
    layerAnimal === undefined
  ) {
    throw new TypeError(
      'scripted farm year is missing a capable machine or layer flock',
    );
  }
  const configuredPlanter = await invoke('configure_machine', {
    machineId: plantPowerUnit.machineId,
    attachmentId: plantImplement.machineId,
    operation: 'plant',
  });
  if (
    !configuredPlanter.ok &&
    configuredPlanter.code !== 'ALREADY_CONFIGURED'
  ) {
    throw new Error(
      `scripted planter configuration failed: ${configuredPlanter.code}`,
    );
  }
  return {
    run,
    session,
    invoke,
    machine,
    plantPowerUnit,
    plantImplement,
    harvestPowerUnit,
    layerHerd,
    layerAnimal,
    cropRotation,
    headerForCrop,
  };
}

interface ScriptedYearTarget {
  readonly field: ScriptedField;
  readonly crop: ScriptedCrop;
  readonly seedRate: ScriptedCrop['planting']['seed_rates'][number];
  readonly cropHeader: ScriptedMachine | undefined;
  readonly firstPlantDay: number;
  readonly lastPlantDay: number;
}

function scriptedYearField(
  fields: readonly ScriptedField[],
  options: ScriptedRunOptions,
  year: number,
): ScriptedField {
  const field =
    options.allFields === true ? fields[year % fields.length] : fields[0];
  if (field === undefined) {
    throw new TypeError('scripted farm year is missing its field');
  }
  return field;
}

async function selectScriptedYearTarget(
  run: Awaited<ReturnType<typeof createRun>>,
  invoke: ReturnType<typeof scriptedToolInvoker>,
  harvestMachineId: string,
  headerForCrop: (cropId: string) => ScriptedMachine | undefined,
  cropRotation: readonly ScriptedCrop[],
  options: ScriptedRunOptions,
  year: number,
): Promise<ScriptedYearTarget> {
  const field = scriptedYearField(run.state.fields, options, year);
  const crop = cropRotation[year % cropRotation.length];
  if (crop === undefined) {
    throw new TypeError('scripted crop rotation produced no crop');
  }
  const seedRate = crop.planting.seed_rates[0];
  if (seedRate === undefined) {
    throw new TypeError(`scripted crop ${crop.id} is missing its seed rate`);
  }
  const cropHeader = headerForCrop(crop.id);
  if (cropHeader !== undefined) {
    const configuredHeader = await invoke('configure_machine', {
      machineId: harvestMachineId,
      headerId: cropHeader.id,
      operation: 'harvest',
    });
    if (
      !configuredHeader.ok &&
      configuredHeader.code !== 'ALREADY_CONFIGURED'
    ) {
      throw new Error(
        `scripted header configuration failed: ${configuredHeader.code}`,
      );
    }
  }
  const firstPlantDay = runDayFromCalendarDate(
    crop.planting.window.start.month,
    crop.planting.window.start.day,
  );
  const lastPlantDay = runDayFromCalendarDate(
    crop.planting.window.end.month,
    crop.planting.window.end.day,
  );
  return {
    field,
    crop,
    seedRate,
    cropHeader,
    firstPlantDay,
    lastPlantDay,
  };
}

interface ScriptedRunTotals {
  readonly completedYears: number;
  readonly cropYears: readonly string[];
  readonly yearOutcomes: readonly ScriptedYearOutcome[];
  readonly feedOrdersPlaced: number;
  readonly collectedEggLots: number;
  readonly initialTicks: number;
}

function buildScriptedRunResult(
  seed: string,
  session: ToolSession,
  run: Awaited<ReturnType<typeof createRun>>,
  layerHerd: FarmState['livestock'][number],
  options: ScriptedRunOptions,
  harvestedLotRecords: readonly FarmState['inventory'][number][],
  soldCropLotIds: ReadonlySet<string>,
  rejectedCropLotIds: ReadonlySet<string>,
  totals: ScriptedRunTotals,
): ScriptedRunResult {
  const cropRotationIds = new Set<string>(SCRIPTED_CROP_ROTATION);
  const cropLots = harvestedLotRecords.filter((lot) =>
    cropRotationIds.has(lot.productId),
  );
  const harvestedCropLots = cropLots.length;
  const harvestedCropQuantity = cropLots.reduce(
    (quantity, lot) =>
      quantity +
      Math.round(
        (lot.harvestReport?.harvestedYieldPerAcre ?? 0) *
          (options.allFields === true
            ? run.state.fields.reduce((sum, item) => sum + item.acres, 0) /
              Math.max(1, run.state.fields.length)
            : (run.state.fields[0]?.acres ?? 0)),
      ),
    0,
  );
  const soldCropLots = cropLots.filter((lot) =>
    soldCropLotIds.has(lot.id),
  ).length;
  const rejectedCropLots = cropLots.filter((lot) =>
    rejectedCropLotIds.has(lot.id),
  ).length;
  const cropSaleRevenueCents = accountBalanceCents(
    session.run.state.ledger,
    'crop_sales',
  );
  const finalHerd = session.run.state.livestock.find(
    (item) => item.id === layerHerd.id,
  );
  if (finalHerd === undefined) {
    throw new TypeError(`scripted layer flock ${layerHerd.id} is missing`);
  }
  const score = scoreFarmRun(run.state, session.run.state);
  const finalHash = probeStateHash(session.run.state);
  const climateRecords = [
    ...(session.run.state.climate?.history ?? []),
    ...(session.run.state.climate?.regime === undefined
      ? []
      : [session.run.state.climate.regime]),
  ];
  const result: ScriptedRunResult = {
    seed,
    completedYears: totals.completedYears,
    cropYears: totals.cropYears,
    yearOutcomes: totals.yearOutcomes,
    ticks: session.run.state.clock.ticks - totals.initialTicks,
    finalHash,
    gridLiveChecksum: gridLiveChecksum(session.gridWorld),
    navCents: score.terminal.total,
    score,
    climateTimeline: climateRecords.map((record) => ({
      id: record.id,
      regimeId: record.regimeId,
      kind: record.kind,
      startedYearIndex: record.startedYearIndex,
      startedDay: record.startedDay,
      endsYearIndex: record.endsYearIndex,
      endsDay: record.endsDay,
      severity: record.severity,
    })),
    harvestedCropLots,
    harvestedCropQuantity,
    quantityIntegrity: quantityIntegritySummary(session.run.state),
    schedulerFairness: schedulerFairnessSummary(
      session.run.state.workOrders,
      session.run.state.extendedSystems?.resumeTelemetry,
      session.run.state.clock.ticks,
    ),
    workOrderLifecycle: workOrderLifecycleCounters(session.run.state),
    soldCropLots,
    rejectedCropLots,
    cropSaleRevenueCents,
    feedOrdersPlaced: totals.feedOrdersPlaced,
    feedCostsCents: accountBalanceCents(session.run.state.ledger, 'feed'),
    rentCostsCents: accountBalanceCents(session.run.state.ledger, 'rent'),
    debtCents: session.run.state.finance.debtCents,
    collectedEggLots: totals.collectedEggLots,
    livestockSalesRevenueCents: accountBalanceCents(
      session.run.state.ledger,
      'livestock_sales',
    ),
    layerHead: finalHerd.head,
    layerHealthPct: finalHerd.healthPct ?? 100,
    ...(totals.completedYears > 1
      ? {
          stewardship: buildStewardshipReport({
            opening: run.state,
            terminal: session.run.state,
            horizonDays: totals.completedYears * DAYS_PER_CROP_YEAR,
            openingNavCents: score.opening.total,
            terminalNavCents: score.terminal.total,
          }),
        }
      : {}),
  };
  // Declared hash-exempt: the summary carries the final state for callers
  // without folding the whole state into the summary's own canonical identity.
  defineHashExemptMetadata(result, 'finalState', session.run.state);
  return result;
}

// @lat: [[scripts-and-tooling#Scripts and tooling#Static type and module gates#Reference-year partial checks]]
/** Runs a scripted whole-farm lifecycle through consecutive crop years. */
export async function runScriptedFarmYears(
  seed: string,
  years: number,
  executionPath: ScriptedExecutionPath = 'dispatcher',
  prelude?: (
    invoke: (
      name: string,
      args?: unknown,
    ) => Promise<{
      readonly code: string;
    }>,
  ) => Promise<void>,
  options: ScriptedRunOptions = {},
): Promise<ScriptedRunResult> {
  if (!Number.isSafeInteger(years) || years < 1) {
    throw new RangeError('scripted farm years must be a positive safe integer');
  }
  const {
    run,
    session,
    invoke,
    machine,
    plantPowerUnit,
    plantImplement,
    harvestPowerUnit,
    layerHerd,
    layerAnimal,
    cropRotation,
    headerForCrop,
  } = await createScriptedFarmSession(
    seed,
    executionPath,
    prelude,
    options,
    years,
  );
  let feedOrdersPlaced = 0;
  let collectedEggLots = 0;
  const soldCropLotIds = new Set<string>();
  const rejectedCropLotIds = new Set<string>();
  const harvestedLotRecords: Array<
    (typeof session.run.state.inventory)[number]
  > = [];
  const cropSaleAttempts = new Map<string, number>();
  const cropYears: string[] = [];
  const yearOutcomes: ScriptedYearOutcome[] = [];
  const initialTicks = session.run.state.clock.ticks;
  const operatingCashReserveCents = 500_000;
  let completedYears = 0;

  for (let year = 0; year < years; year += 1) {
    const { field, crop, seedRate, cropHeader, firstPlantDay, lastPlantDay } =
      await selectScriptedYearTarget(
        run,
        invoke,
        harvestPowerUnit.machineId,
        headerForCrop,
        cropRotation,
        options,
        year,
      );
    cropYears.push(crop.id);
    const yearIndex = session.run.state.clock.yearIndex;
    const yearStartTicks = session.run.state.clock.ticks;
    const existingCropLotIds = new Set(
      session.run.state.inventory
        .filter(
          (lot) => lot.productId === crop.id && lot.harvestReport !== undefined,
        )
        .map((lot) => lot.id),
    );
    let planted = false;
    let harvestStarted = false;

    const days = await runScriptedFarmYearDays({
      session,
      invoke,
      run,
      ...(options.onDay === undefined ? {} : { onDay: options.onDay }),
      machine,
      plantPowerUnit,
      plantImplement,
      harvestPowerUnit,
      layerHerd,
      layerAnimal,
      field,
      crop,
      seedRate,
      cropHeader,
      headerForCrop,
      firstPlantDay,
      lastPlantDay,
      yearIndex,
      yearStartTicks,
      existingCropLotIds,
      operatingCashReserveCents,
      soldCropLotIds,
      rejectedCropLotIds,
      harvestedLotRecords,
      cropSaleAttempts,
      planted,
      harvestStarted,
    });
    feedOrdersPlaced += days.feedOrdersPlaced;
    collectedEggLots += days.collectedEggLots;
    planted = days.planted;
    harvestStarted = days.harvestStarted;

    if (bankruptcyReason(session.run.state) !== null) {
      break;
    }

    const yearCropLots = harvestedLotRecords.filter(
      (lot) => lot.productId === crop.id && !existingCropLotIds.has(lot.id),
    );
    const closingField = session.run.state.fields.find(
      (item) => item.id === field.id,
    );
    const weatherKilled =
      closingField?.cropStand?.stage === 'failed' &&
      closingField.cropStand.deathCause !== undefined;
    const workStalled = session.run.state.workOrders.some(
      (order) =>
        order.fieldId === field.id &&
        order.effectData !== undefined &&
        (order.status === 'cancelled' ||
          order.status === 'queued' ||
          order.status === 'paused_weather' ||
          order.status === 'paused_operator'),
    );
    const completionReason: ScriptedYearCompletionReason = weatherKilled
      ? 'weather_killed'
      : workStalled
        ? 'work_stalled'
        : yearCropLots.length === 0
          ? 'no_crop_lots'
          : 'completed';
    yearOutcomes.push({
      yearIndex,
      cropId: crop.id,
      planted,
      harvestStarted,
      cropLots: yearCropLots.length,
      weatherKilled,
      workStalled,
      completionReason,
    });
    if (
      !weatherKilled &&
      !workStalled &&
      (!planted ||
        !harvestStarted ||
        yearCropLots.length === 0 ||
        yearCropLots.some(
          (lot) =>
            lot.quantity > 0 &&
            !soldCropLotIds.has(lot.id) &&
            !rejectedCropLotIds.has(lot.id),
        ))
    ) {
      const finalField = closingField;
      const cropOrders = session.run.state.workOrders
        .filter((order) => order.effectData !== undefined)
        .map((order) => ({
          id: order.id,
          operation: order.operation,
          status: order.status,
          progressPct: order.progressPct,
          pausedReason: order.pausedReason,
        }));
      throw new Error(
        `scripted farm year did not complete planting and harvest: ${JSON.stringify(
          {
            seed,
            yearIndex,
            day: session.run.state.clock.day,
            planted,
            harvestStarted,
            yearCropLots,
            field: {
              trafficable: finalField?.trafficable,
              cropStage: finalField?.cropStand?.stage,
              deathCause: finalField?.cropStand?.deathCause,
            },
            cropOrders,
          },
        )}`,
      );
    }
    completedYears += 1;
  }

  return buildScriptedRunResult(
    seed,
    session,
    run,
    layerHerd,
    options,
    harvestedLotRecords,
    soldCropLotIds,
    rejectedCropLotIds,
    {
      completedYears,
      cropYears,
      yearOutcomes,
      feedOrdersPlaced,
      collectedEggLots,
      initialTicks,
    },
  );
}

/** Runs one complete scripted farm year. */
export function runScriptedFarmYear(seed: string): Promise<ScriptedRunResult> {
  return runScriptedFarmYears(seed, 1);
}

/** @deprecated Use runScriptedFarmYear. */
export const runScriptedCropYear = runScriptedFarmYear;

interface ScenarioStep {
  readonly tool: string;
  readonly args: (state: FarmState) => Record<string, unknown>;
}

interface ScenarioSpec {
  readonly setup: (state: FarmState, catalog: LoadedCatalogBundle) => FarmState;
  readonly steps: readonly ScenarioStep[];
}

function grainLotState(
  state: FarmState,
  id: string,
  overrides: Record<string, unknown> = {},
): FarmState {
  const lot = {
    id,
    productId: 'corn',
    quantity: 100,
    unit: 'bu',
    valueCents: 50_000,
    grade: 'US No. 1',
    moisturePct: 14,
    storageStructureId: 'elevator',
    ...overrides,
  } as FarmState['inventory'][number];
  return { ...state, inventory: [...state.inventory, lot] };
}

function verifiedEcosystemState(
  state: FarmState,
  catalog: LoadedCatalogBundle,
): FarmState {
  const program = catalog.ecosystemMarkets?.programs.find(
    (candidate) => candidate.id === 'eco-carbon-cover',
  );
  const field = state.fields[0];
  if (program === undefined || field === undefined) return state;
  const record = ecosystemEnrollmentRecordForSeason({
    id: 'ECO-P7-CREDIT',
    program,
    fieldId: field.id,
    cropId: 'corn',
    practice: 'cover_crop',
    acres: 5,
    yearIndex: 0,
    day: 1,
  });
  const verified = verifyEcosystemCredits({
    record,
    program,
    yearIndex: 0,
    day: 200,
    practiceVerified: true,
  });
  return {
    ...state,
    ecosystemMarkets: { ...state.ecosystemMarkets, records: [verified] },
  };
}

const SALES_MECHANIC_SPECS: Readonly<
  Record<SalesMechanicScenario, ScenarioSpec>
> = {
  // A fresh reading must warn before expiry, prescribe on the expiry day and
  // refuse the stale reading the following day.
  imagery_freshness_lifecycle: {
    setup: (state) => state,
    steps: [
      {
        tool: 'order_imagery',
        args: () => ({ fieldId: 'F-001', productId: 'satellite_ndvi' }),
      },
      {
        tool: 'end_phase',
        args: () => ({ wake_in_days: 12, interrupt: 'none' }),
      },
      {
        tool: 'get_imagery_status',
        args: () => ({}),
      },
      {
        tool: 'end_phase',
        args: () => ({ wake_in_days: 2, interrupt: 'none' }),
      },
      {
        tool: 'apply_imagery_prescription',
        args: (state) => ({
          orderId: state.extendedSystems?.imagery?.orders[0]?.id ?? '',
        }),
      },
      {
        tool: 'advance_one_day',
        args: () => ({}),
      },
      {
        tool: 'apply_imagery_prescription',
        args: (state) => ({
          orderId: state.extendedSystems?.imagery?.orders[0]?.id ?? '',
        }),
      },
    ],
  },
  // Rank -> settle end to end: the ranked buyer premium must reach cash above
  // the low harvest book value, so a book-value cap cannot silently clip it.
  elevator_buyer_ranking: {
    setup: (state) => ({
      ...state,
      clock: clockAtTick((200 - 1) * 4),
      inventory: [
        ...state.inventory,
        {
          id: 'L-SCEN-ELEV',
          productId: 'corn',
          quantity: 500,
          unit: 'bu',
          valueCents: 100_000,
          grade: 'US No. 1',
          moisturePct: 14,
          storageStructureId: 'elevator',
          buyerId: 'coop_contract',
        } as FarmState['inventory'][number],
      ],
    }),
    steps: [
      {
        tool: 'get_elevator_matrix',
        args: () => ({ lotId: 'L-SCEN-ELEV' }),
      },
      {
        tool: 'settle_elevator',
        args: () => ({ lotId: 'L-SCEN-ELEV' }),
      },
    ],
  },
  pulse_grain_sale: {
    setup: (state) => grainLotState(state, 'L-P7-PULSE'),
    steps: [
      { tool: 'end_phase', args: () => ({}) },
      { tool: 'end_phase', args: () => ({}) },
      {
        tool: 'sell_spot',
        args: () => ({
          lotId: 'L-P7-PULSE',
          crop: 'corn',
          quantity: 100,
          scheduleHaul: true,
        }),
      },
    ],
  },
  limit_order_fill: {
    setup: (state) => grainLotState(state, 'L-SCEN-LIMIT', { quantity: 1_000 }),
    steps: [
      {
        tool: 'place_limit_order',
        args: () => ({
          inventoryLotId: 'L-SCEN-LIMIT',
          productId: 'corn',
          quantity: 1_000,
          priceCents: 1,
          expiresDay: 30,
        }),
      },
      { tool: 'advance_one_day', args: () => ({}) },
    ],
  },
  futures_options_settlement: {
    setup: (state) => state,
    steps: [
      {
        tool: 'buy_futures',
        args: () => ({
          crop: 'corn',
          qty: 100,
          side: 'long',
          deliveryDay: 200,
        }),
      },
      {
        tool: 'close_position',
        args: (state) => ({
          positionId: state.market?.positions?.at(-1)?.id ?? '',
        }),
      },
      {
        tool: 'open_option',
        args: () => ({
          contractId: 'opt-corn-call-dec',
          side: 'long',
          quantity: 1,
          strikeCentsPerUnit: 400,
          expiresDay: 300,
        }),
      },
      {
        tool: 'settle_option',
        args: (state) => ({
          positionId: state.options?.positions?.at(-1)?.id ?? '',
          exercise: true,
        }),
      },
    ],
  },
  grade_moisture_settlement: {
    setup: (state) =>
      grainLotState(state, 'L-P7-GRADE', {
        grade: 'US No. 2',
        moisturePct: 16,
      }),
    steps: [{ tool: 'settle_elevator', args: () => ({ lotId: 'L-P7-GRADE' }) }],
  },
  specialty_ip_malting_sale: {
    setup: (state) =>
      grainLotState(state, 'L-P7-SPECIALTY', {
        specialtyIdentity: { programmeId: 'identity-preserved' },
      }),
    steps: [
      { tool: 'get_malting_n_guidance', args: () => ({ crop: 'corn' }) },
      { tool: 'end_phase', args: () => ({}) },
      { tool: 'end_phase', args: () => ({}) },
      {
        tool: 'sell_spot',
        args: () => ({
          lotId: 'L-P7-SPECIALTY',
          crop: 'corn',
          quantity: 100,
          scheduleHaul: true,
        }),
      },
    ],
  },
  certification_welfare_sale: {
    setup: (state) => grainLotState(state, 'L-P7-CERT'),
    steps: [
      {
        tool: 'apply_certification',
        args: () => ({ certification: 'organic_transitional', acres: 10 }),
      },
      {
        tool: 'get_welfare_report',
        args: (state) => ({ herdId: state.livestock[0]?.id ?? '' }),
      },
      { tool: 'end_phase', args: () => ({}) },
      { tool: 'end_phase', args: () => ({}) },
      {
        tool: 'sell_spot',
        args: () => ({
          lotId: 'L-P7-CERT',
          crop: 'corn',
          quantity: 100,
          scheduleHaul: true,
        }),
      },
    ],
  },
  livestock_cull_auction: {
    setup: (state) => state,
    steps: [
      {
        tool: 'cull_livestock',
        args: (state) => ({
          herdId: state.livestock[0]?.id ?? '',
          headCount: 1,
        }),
      },
    ],
  },
  machinery_resale_auction: {
    setup: (state) => state,
    steps: [
      {
        tool: 'list_machine_auction',
        args: (state) => ({
          machineId: state.machinery.machines[0]?.machineId ?? '',
        }),
      },
      {
        tool: 'settle_machine_auction',
        args: (state) => ({
          listingId: state.machineAuctions?.at(-1)?.id ?? '',
        }),
      },
    ],
  },
  structure_land_sale: {
    setup: (state) => ({
      ...state,
      land: {
        ...state.land,
        parcels: [
          ...state.land.parcels,
          {
            ...(state.land.parcels[0] as FarmState['land']['parcels'][number]),
            parcelId: 'p7-owned-parcel',
            tenure: 'owned' as const,
            annualRentCents: 0,
            marketValueCents: 5_000_000,
          },
        ],
      },
    }),
    steps: [
      { tool: 'sell_land', args: () => ({ parcelId: 'p7-owned-parcel' }) },
    ],
  },
  energy_biogas_ecosystem_credits: {
    setup: (state, catalog) =>
      verifiedEcosystemState(
        {
          ...state,
          livestock: state.livestock.map((herd) => ({
            ...herd,
            head: Math.max(herd.head, 120),
          })),
        },
        catalog,
      ),
    steps: [
      {
        tool: 'settle_ecosystem_credits',
        args: () => ({ recordId: 'ECO-P7-CREDIT' }),
      },
      { tool: 'build_digester', args: () => ({}) },
      { tool: 'settle_biogas_revenue', args: () => ({}) },
    ],
  },
  custom_hire: {
    setup: (state) => state,
    steps: [
      {
        tool: 'record_ancillary_income',
        args: () => ({ offFarmHours: 1, wageCentsPerHour: 10_000 }),
      },
    ],
  },
  forage_byproduct_sale: {
    setup: (state) => ({
      ...state,
      inventory: [
        ...state.inventory,
        {
          id: 'L-P7-HAY',
          productId: 'hay',
          quantity: 100,
          unit: 'kg',
          valueCents: 10_000,
        } as FarmState['inventory'][number],
      ],
    }),
    steps: [
      {
        tool: 'sell_forage',
        args: () => ({ product: 'hay', quantityKg: 100 }),
      },
    ],
  },
};

export async function runSalesMechanicScenario(
  scenario: SalesMechanicScenario,
  seed = '1',
): Promise<SalesMechanicScenarioResult> {
  const spec = SALES_MECHANIC_SPECS[scenario];
  if (spec === undefined) {
    throw new TypeError(`unknown sales mechanic scenario: ${scenario}`);
  }
  const loaded = await createRun({ seed });
  const run = { ...loaded, state: spec.setup(loaded.state, loaded.catalog) };
  const session = createSession(run);
  const postingStart = session.run.state.ledger.postings.length;
  const toolCodes: { tool: string; code: string }[] = [];
  for (const step of spec.steps) {
    const result = await invokeTool(
      session,
      step.tool,
      step.args(session.run.state),
    );
    toolCodes.push({ tool: step.tool, code: result.code });
  }
  let targetValueFlowCents = 0;
  for (const posting of session.run.state.ledger.postings.slice(postingStart)) {
    for (const entry of posting.entries) {
      if (entry.accountId === 'cash' && entry.direction === 'debit') {
        targetValueFlowCents += entry.amountCents;
      }
    }
  }
  let ledgerBalanced = true;
  try {
    assertLedgerBalanced(session.run.state.ledger);
  } catch {
    ledgerBalanced = false;
  }
  const score = scoreFarmRun(run.state, session.run.state);
  const finalHash = probeStateHash(session.run.state);
  return {
    scenario,
    seed,
    outcome: score.outcome,
    finalHash,
    navCents: score.terminal.total,
    openingNavCents: score.opening.total,
    terminalNavCents: score.terminal.total,
    profitCents: score.profitCents,
    ledgerBalanced,
    targetAccount: 'cash',
    targetValueFlowCents,
    toolCodes,
  };
}

export function invokeDirectTool(
  session: ToolSession,
  name: string,
  args: unknown,
): { readonly ok: boolean; readonly code: string; readonly data?: unknown } {
  // Direct mode is a thin adapter over the canonical execution core: it keeps
  // the same guards, schema validation, transitions, status, and error
  // classification while omitting envelopes, transcripts, and call IDs.
  const result = invokeToolCore(session, name, args, undefined, true);
  const projected = observationWithSessionContext(
    session,
    name,
    result.data,
    observationModeFromArgs(args),
  );
  return {
    ok: result.ok,
    code: result.code,
    ...(projected === undefined ? {} : { data: projected }),
  };
}
