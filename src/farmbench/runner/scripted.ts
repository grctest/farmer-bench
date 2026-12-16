/** Parses and executes deterministic scripted farm actions for benchmark scenarios. */
import type { LoadedCatalogBundle } from '../catalog/loader.ts';
import { runDayFromCalendarDate } from '../core/calendar.ts';
import {
  ecosystemEnrollmentRecordForSeason,
  verifyEcosystemCredits,
} from '../engine/ecosystem-markets.ts';
import { createRun, stateHash } from '../engine/facade.ts';
import { accountBalanceCents, assertLedgerBalanced } from '../engine/ledger.ts';
import { machineGrounded, machineServiceOverdue } from '../engine/machinery.ts';
import {
  bankruptcyReason,
  type FarmScoreBreakdown,
  scoreFarmRun,
} from '../engine/scoring.ts';
import type { DifficultyTier, FarmState } from '../engine/state/types.ts';
import {
  createSession,
  invokeTool,
  invokeToolCore,
  type ToolSession,
} from './dispatcher.ts';
import { observationWithSessionContext } from './dispatcher-transcript.ts';
import type { ObservabilityLevel } from './observability.ts';
import {
  borrowScriptedOperatingReserve,
  recoverScriptedMachinery,
  type ScriptedInvoke,
} from './scripted-recovery.ts';

const SCRIPTED_CROP_ROTATION = ['corn_early', 'soybean'] as const;

/** Modest published-cap custom-work income that supports farm cash flow. */
const SCRIPTED_OFF_FARM_INCOME_CENTS_PER_DAY = 8_500;

/** Evening seed top-up orders used to cover a supplier's partial fill. */
const SCRIPTED_SEED_ORDER_ATTEMPTS = 3;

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
  | 'forage_byproduct_sale';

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
];

export const SALES_MECHANIC_CORE_SCENARIOS: readonly SalesMechanicScenario[] =
  SALES_MECHANIC_SCENARIOS.filter(
    (scenario) => scenario !== 'limit_order_fill',
  );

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
}

/** Structured scripted run result exchanged between scripted callers. */
export interface ScriptedRunResult {
  readonly seed: string;
  readonly completedYears: number;
  readonly cropYears: readonly string[];
  readonly ticks: number;
  readonly finalHash: string;
  readonly navCents: number;
  readonly score: FarmScoreBreakdown;
  readonly harvestedCropLots: number;
  readonly harvestedCropQuantity: number;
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
  /** Non-enumerable terminal state for run persistence; excluded from JSON output. */
  readonly finalState?: FarmState;
}

async function waterScriptedHerd(
  invoke: ScriptedInvoke,
  herdId: string,
  quantityL: number,
): Promise<void> {
  const water = await invoke('manage_livestock', {
    action: 'water',
    herdId,
    quantityL,
  });
  if (water.ok) return;
  if (water.code !== 'PREREQUISITE') {
    throw new Error(`scripted livestock watering failed: ${water.code}`);
  }
  const repair = await invoke('manage_livestock', {
    action: 'water',
    herdId,
    waterAction: 'repair',
  });
  if (!repair.ok) {
    throw new Error(`scripted water-system repair failed: ${repair.code}`);
  }
  const retry = await invoke('manage_livestock', {
    action: 'water',
    herdId,
    quantityL,
  });
  if (!retry.ok) {
    throw new Error(`scripted livestock watering failed: ${retry.code}`);
  }
}

/** Real seed units on hand in the catalog rate unit (ignoring /ac suffixes). */
function seedUnitsOnHand(
  state: FarmState,
  productId: string,
  rateUnit: string,
): number {
  const normalized = rateUnit.replace(/\/ac$/, '');
  return state.inventory
    .filter(
      (lot) =>
        lot.productId === productId &&
        lot.unit.replace(/\/ac$/, '') === normalized,
    )
    .reduce((total, lot) => total + lot.quantity, 0);
}

/** Seed units already inbound from supplier deliveries for a crop. */
function seedUnitsScheduled(state: FarmState, productId: string): number {
  return state.scheduled
    .filter(
      (item) => item.kind === 'input_delivery' && item.productId === productId,
    )
    .reduce((total, item) => total + (item.quantity ?? 0), 0);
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
  const loaded = await createRun({
    seed,
    ...(options.catalog === undefined ? {} : { catalog: options.catalog }),
    ...(options.difficulty === undefined
      ? {}
      : { difficulty: options.difficulty }),
    ...(options.spatial === undefined ? {} : { spatial: options.spatial }),
    ...(options.livestockDetail === undefined
      ? {}
      : { livestockDetail: options.livestockDetail }),
  });
  const run =
    options.transformState === undefined
      ? loaded
      : { ...loaded, state: options.transformState(loaded.state) };
  const session = createSession(
    run,
    undefined,
    undefined,
    options.observability === undefined
      ? {}
      : { observability: options.observability },
  );
  const invoke = (name: string, args: unknown = {}) =>
    executionPath === 'direct'
      ? invokeDirectTool(session, name, args)
      : invokeTool(session, name, args);
  if (prelude !== undefined) {
    await prelude((name, args) => Promise.resolve(invoke(name, args)));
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
  let feedOrdersPlaced = 0;
  let collectedEggLots = 0;
  const soldCropLotIds = new Set<string>();
  const rejectedCropLotIds = new Set<string>();
  const harvestedLotRecords: Array<
    (typeof session.run.state.inventory)[number]
  > = [];
  const cropSaleAttempts = new Map<string, number>();
  const cropYears: string[] = [];
  const initialTicks = session.run.state.clock.ticks;
  const operatingCashReserveCents = 500_000;
  let completedYears = 0;

  for (let year = 0; year < years; year += 1) {
    const field =
      options.allFields === true
        ? run.state.fields[year % run.state.fields.length]
        : run.state.fields[0];
    if (field === undefined) {
      throw new TypeError('scripted farm year is missing its field');
    }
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
        machineId: harvestPowerUnit.machineId,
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

    for (let day = 1; day <= 365; day += 1) {
      if (bankruptcyReason(session.run.state) !== null) {
        break;
      }
      let state = session.run.state;
      if (
        state.clock.yearIndex !== yearIndex ||
        state.clock.day !== day ||
        state.clock.phase !== 'morning'
      ) {
        throw new TypeError('scripted farm year lost its morning day boundary');
      }
      await recoverScriptedMachinery(session, invoke, {
        fieldId: field.id,
        primaryMachineId: machine.machineId,
        plantMachineId: plantPowerUnit.machineId,
        implementMachineId: plantImplement.machineId,
        harvestMachineId: harvestPowerUnit.machineId,
        ...(cropHeader === undefined ? {} : { headerId: cropHeader.id }),
      });
      const dayMachine = session.run.state.machinery.machines.find(
        (item) => item.machineId === machine.machineId,
      );
      const machineDown =
        dayMachine?.outOfService === true ||
        (dayMachine !== undefined && machineGrounded(dayMachine));

      const latestHarvestOrder = session.run.state.workOrders
        .filter(
          (order) =>
            order.fieldId === field.id &&
            order.createdTick >= yearStartTicks &&
            order.effectData?.kind === 'harvest_crop' &&
            order.effectData.cropId === crop.id,
        )
        .at(-1);
      if (
        latestHarvestOrder?.status === 'cancelled' ||
        latestHarvestOrder?.status === 'failed'
      ) {
        harvestStarted = false;
      }
      state = session.run.state;
      await borrowScriptedOperatingReserve(
        session,
        invoke,
        operatingCashReserveCents,
      );
      const herd = state.livestock.find((item) => item.id === layerHerd.id);
      if (herd === undefined) {
        throw new TypeError(`scripted layer flock ${layerHerd.id} is missing`);
      }
      const feedStock = state.inventory
        .filter(
          (lot) =>
            layerAnimal.feed.includes(lot.productId) && lot.unit === 'kg',
        )
        .reduce((total, lot) => total + lot.quantity, 0);
      const pendingFeedOrder = state.scheduled.some(
        (item) =>
          item.kind === 'input_delivery' &&
          item.productId !== undefined &&
          layerAnimal.feed.includes(item.productId),
      );
      if (feedStock < 500 && !pendingFeedOrder) {
        const order = await invoke('order_input', {
          product: 'layer-ration',
          quantity: 500,
        });
        if (!order.ok) {
          throw new Error(`scripted feed order failed: ${order.code}`);
        }
        feedOrdersPlaced += 1;
      }

      const currentHerd = session.run.state.livestock.find(
        (item) => item.id === layerHerd.id,
      );
      if (currentHerd === undefined) {
        throw new TypeError(`scripted layer flock ${layerHerd.id} is missing`);
      }
      const dailyFeedKg = currentHerd.head * layerAnimal.daily_feed_kg_per_head;
      if ((currentHerd.feedReserveKg ?? 0) < dailyFeedKg * 2) {
        const currentFeedLot = session.run.state.inventory.find(
          (lot) =>
            layerAnimal.feed.includes(lot.productId) &&
            lot.unit === 'kg' &&
            lot.quantity > 0,
        );
        if (currentFeedLot === undefined) {
          throw new Error('scripted layer flock is out of feed inventory');
        }
        const quantityKg = Math.min(
          Math.ceil(
            currentHerd.head * layerAnimal.daily_feed_kg_per_head * 7 -
              (currentHerd.feedReserveKg ?? 0),
          ),
          currentFeedLot.quantity,
        );
        if (quantityKg > 0) {
          const feed = await invoke('manage_livestock', {
            action: 'feed',
            herdId: layerHerd.id,
            inventoryLotId: currentFeedLot.id,
            quantityKg,
          });
          if (!feed.ok) {
            throw new Error(`scripted livestock feeding failed: ${feed.code}`);
          }
        }
      }

      const afterFeed = session.run.state.livestock.find(
        (item) => item.id === layerHerd.id,
      );
      if (afterFeed === undefined) {
        throw new TypeError(`scripted layer flock ${layerHerd.id} is missing`);
      }
      const dailyWaterL = afterFeed.head * layerAnimal.daily_water_l_per_head;
      if ((afterFeed.waterReserveL ?? 0) < dailyWaterL * 2) {
        // The water tool caps one fill at the herd's current-day need and
        // requires whole litres, so the driver tops the reserve to one day
        // with a floored amount instead of requesting a week.
        const fillL = Math.floor(
          dailyWaterL - (afterFeed.waterReserveL ?? 0),
        );
        if (fillL > 0) {
          await waterScriptedHerd(invoke, layerHerd.id, fillL);
        }
      }

      const beforeCollection = session.run.state.livestock.find(
        (item) => item.id === layerHerd.id,
      );
      if (beforeCollection === undefined) {
        throw new TypeError(`scripted layer flock ${layerHerd.id} is missing`);
      }
      if ((beforeCollection.productUnits ?? 0) >= 1) {
        const collection = await invoke('manage_livestock', {
          action: 'collect',
          herdId: layerHerd.id,
          product: 'eggs',
        });
        if (!collection.ok) {
          throw new Error(`scripted egg collection failed: ${collection.code}`);
        }
        collectedEggLots += 1;
      }

      let currentField = state.fields.find((item) => item.id === field.id);
      if (currentField === undefined) {
        throw new TypeError(`scripted field ${field.id} is missing`);
      }

      // A failed stand (drought/heat/frost/drown/hail) is replanted in place
      // while the catalog planting window is still open. `plant_field` owns
      // failed-stand clearing through its `replant` path; `terminate_crop`
      // would refuse a cash crop with NOT_A_COVER.
      const pendingTermination = session.run.state.workOrders.some(
        (order) =>
          order.fieldId === field.id &&
          order.operation === 'terminate_cover' &&
          order.status !== 'complete',
      );
      if (
        !harvestStarted &&
        !machineDown &&
        currentField.cropStand?.stage === 'failed' &&
        day <= lastPlantDay &&
        !pendingTermination
      ) {
        const seedProductId = `seed-${crop.id}`;
        const needUnits = seedRate.quantity * field.acres;
        const haveNow = seedUnitsOnHand(
          session.run.state,
          seedProductId,
          seedRate.unit,
        );
        if (haveNow >= needUnits - 1e-9) {
          const replant = await invoke('plant_field', {
            field_id: field.id,
            crop: crop.id,
            seed_units: needUnits,
            machine_id: plantPowerUnit.machineId,
            attachmentId: plantImplement.machineId,
            operatorId: 'W-owner',
            trafficOverride: true,
            replant: true,
          });
          if (!replant.ok && replant.code !== 'COLD_SEEDBED_ZERO_YIELD') {
            throw new Error(
              `scripted failed-stand replant failed: ${replant.code}`,
            );
          }
          if (replant.ok) planted = true;
        }
        currentField = session.run.state.fields.find(
          (item) => item.id === field.id,
        );
        if (currentField === undefined) {
          throw new TypeError(`scripted field ${field.id} is missing`);
        }
      }

      if (
        !planted &&
        !machineDown &&
        currentField.cropStand === undefined &&
        day >= firstPlantDay &&
        day <= lastPlantDay &&
        currentField.trafficable
      ) {
        // Seed was ordered in the Evening block against the state-derived
        // catalog rate. Plant only from real inventory; a short fill waits for
        // the next delivery instead of challenging the inventory gate.
        const seedProductId = `seed-${crop.id}`;
        const needUnits = seedRate.quantity * field.acres;
        const haveNow = seedUnitsOnHand(
          session.run.state,
          seedProductId,
          seedRate.unit,
        );
        if (haveNow < needUnits - 1e-9) {
          // Skip planting today; the evening top-up orders the shortfall.
        } else {
          const result = await invoke('plant_field', {
            field_id: field.id,
            crop: crop.id,
            seed_units: seedRate.quantity * field.acres,
            machine_id: plantPowerUnit.machineId,
            attachmentId: plantImplement.machineId,
            operatorId: 'W-owner',
            trafficOverride: true,
          });
          if (!result.ok) {
            const code = String(result.code);
            if (code !== 'COLD_SEEDBED_ZERO_YIELD') {
              throw new Error(`scripted planting failed: ${result.code}`);
            }
          } else {
            planted = true;
          }
        }
      }

      if (
        planted &&
        !machineDown &&
        !harvestStarted &&
        currentField.cropStand?.stage === 'mature' &&
        currentField.trafficable
      ) {
        const result = await invoke('harvest_field', {
          field_id: field.id,
          machine_id: harvestPowerUnit.machineId,
          headerId: headerForCrop(crop.id)?.id,
          operatorId: 'W-owner',
          trafficOverride: true,
        });
        if (!result.ok) {
          const code = String(result.code);
          if (
            code !== 'SMOKE_RESTRICTED' &&
            code !== 'LIGHTNING_WINDOW' &&
            code !== 'FROST_RISK'
          ) {
            throw new Error(`scripted harvest failed: ${result.code}`);
          }
        } else {
          harvestStarted = true;
        }
      }

      const morningEnd = await invoke('end_phase');
      if (!morningEnd.ok) {
        throw new Error(`scripted morning ${day} failed: ${morningEnd.code}`);
      }
      for (const lot of session.run.state.inventory) {
        if (
          lot.harvestReport !== undefined &&
          !existingCropLotIds.has(lot.id) &&
          !harvestedLotRecords.some((record) => record.id === lot.id)
        ) {
          harvestedLotRecords.push(lot);
        }
      }

      if (session.run.state.clock.phase !== 'afternoon') {
        throw new TypeError(
          `scripted day ${day} expected afternoon after morning end, got ${session.run.state.clock.phase}`,
        );
      }
      const offFarmIncome = await invoke('record_ancillary_income', {
        offFarmHours: 1,
        wageCentsPerHour: SCRIPTED_OFF_FARM_INCOME_CENTS_PER_DAY,
      });
      if (!offFarmIncome.ok && offFarmIncome.code !== 'CAPACITY_EXCEEDED') {
        throw new Error(
          `scripted off-farm income failed: ${offFarmIncome.code}`,
        );
      }

      const marketCropId = crop.id === 'corn_early' ? 'corn' : crop.id;
      const handlingProfile = run.catalog.grainHandling.profiles.find(
        (profile) => profile.crop_id === marketCropId,
      );
      const severeGate = handlingProfile?.elevator_severe_moisture_pct;
      const targetMoisturePct =
        handlingProfile?.safe_storage_moisture_pct?.max ?? 15;
      const isWetGrain = (lot: {
        readonly unit: string;
        readonly moisturePct?: number | null;
      }): boolean =>
        lot.unit === 'bu' &&
        (handlingProfile?.handling_class === 'grain' ||
          handlingProfile?.handling_class === 'oilseed') &&
        typeof lot.moisturePct === 'number' &&
        typeof severeGate === 'number' &&
        lot.moisturePct > severeGate;
      const findSaleLot = () =>
        session.run.state.inventory.find(
          (lot) =>
            lot.productId === crop.id &&
            lot.harvestReport !== undefined &&
            lot.quantity > 0 &&
            !soldCropLotIds.has(lot.id) &&
            !rejectedCropLotIds.has(lot.id),
        );
      const pendingDryLot = findSaleLot();
      if (pendingDryLot !== undefined && isWetGrain(pendingDryLot)) {
        for (let attempt = 0; attempt < 12; attempt += 1) {
          const current = session.run.state.inventory.find(
            (lot) => lot.id === pendingDryLot.id,
          );
          if (current === undefined || !isWetGrain(current)) break;
          const dried = await invoke('manage_storage', {
            action: 'dry_batch',
            lotId: current.id,
            targetMoisturePct,
          });
          if (!dried.ok && dried.code !== 'CAPACITY_EXCEEDED') break;
        }
      }

      // Deadstock blocks every wholesale outlet until it is disposed of, so
      // the driver clears the yard before selling eggs (the disposal duty the
      // sale gate points at).
      const flockHasDeadstock = session.run.state.livestock.some(
        (item) =>
          item.id === layerHerd.id &&
          (item.individuals ?? []).some(
            (animal) =>
              animal.status === 'dead' || animal.healthStatus === 'dead',
          ),
      );
      if (flockHasDeadstock) {
        const disposed = await invoke('husbandry_task', {
          herdId: layerHerd.id,
          task: 'dispose',
          method: 'render',
        });
        if (!disposed.ok && disposed.code !== 'COMPOST_COLD') {
          throw new Error(
            `scripted deadstock disposal failed: ${disposed.code}`,
          );
        }
      }
      const eggLots = session.run.state.inventory.filter(
        (lot) =>
          lot.productId === 'eggs' && lot.unit === 'egg' && lot.quantity > 0,
      );
      for (const lot of eggLots) {
        const sale = await invoke('sell_product', {
          product: 'eggs',
          qty: lot.quantity,
        });
        if (
          !sale.ok &&
          sale.code !== 'QUARANTINE_BLOCK' &&
          sale.code !== 'CLINICAL_SICK' &&
          sale.code !== 'NO_MARKET' &&
          sale.code !== 'PHASE_NOT_ALLOWED' &&
          sale.code !== 'LIMIT_REACHED'
        ) {
          throw new Error(
            `scripted egg sale failed: ${sale.code} at ${session.run.state.clock.phase}: ${JSON.stringify((sale as { data?: unknown }).data).slice(0, 800)}`,
          );
        }
        // A blocked flock rejects every later lot the same way and each
        // rejection burns a phase round, so stop at the first block instead
        // of exhausting the phase.
        if (
          !sale.ok &&
          (sale.code === 'CLINICAL_SICK' ||
            sale.code === 'QUARANTINE_BLOCK' ||
            sale.code === 'NO_MARKET')
        ) {
          break;
        }
      }

      const afternoonEnd = await invoke('end_phase');
      if (!afternoonEnd.ok) {
        throw new Error(
          `scripted afternoon ${day} failed: ${afternoonEnd.code} at ${session.run.state.clock.phase}`,
        );
      }

      const saleLot = findSaleLot();
      if (saleLot !== undefined) {
        const attempts = (cropSaleAttempts.get(saleLot.id) ?? 0) + 1;
        cropSaleAttempts.set(saleLot.id, attempts);
        const sale = await invoke('sell_spot', {
          lotId: saleLot.id,
          crop: crop.id,
          quantity: saleLot.quantity,
          scheduleHaul: true,
        });
        if (sale.code === 'ELEVATOR_REJECTED') {
          if (attempts >= 3) rejectedCropLotIds.add(saleLot.id);
        } else if (!sale.ok) {
          throw new Error(`scripted crop sale failed: ${sale.code}`);
        } else {
          soldCropLotIds.add(saleLot.id);
        }
      }
      // Evening: cover the catalog seed rate for tomorrow's field one day
      // ahead. A supplier only fills part of an order at its state-derived
      // standing, so re-read the live shortfall after each PARTIAL_FILL and
      // top up until the real delivery quantity covers the rate.
      if (!planted && day + 1 >= firstPlantDay && day + 1 <= lastPlantDay) {
        const seedProductId = `seed-${crop.id}`;
        const needUnits = seedRate.quantity * field.acres;
        let shortfall =
          needUnits -
          seedUnitsOnHand(session.run.state, seedProductId, seedRate.unit) -
          seedUnitsScheduled(session.run.state, seedProductId);
        let fillRatio = 1;
        for (
          let attempt = 0;
          attempt < SCRIPTED_SEED_ORDER_ATTEMPTS && shortfall > 1e-9;
          attempt += 1
        ) {
          const quantity = Math.ceil(shortfall / fillRatio);
          const before = seedUnitsScheduled(session.run.state, seedProductId);
          const seedOrder = await invoke('order_input', {
            product: seedProductId,
            quantity,
          });
          if (!seedOrder.ok) {
            // Stock-out or budget limit: retry from the shortfall tomorrow.
            break;
          }
          const filled =
            seedUnitsScheduled(session.run.state, seedProductId) - before;
          if (filled <= 0) break;
          shortfall -= filled;
          fillRatio = Math.min(1, Math.max(filled / quantity, 0.01));
        }
      }

      const eveningServiceCandidate = session.run.state.machinery.machines.find(
        (item) => item.machineId === machine.machineId,
      );
      if (
        eveningServiceCandidate !== undefined &&
        eveningServiceCandidate.outOfService !== true &&
        eveningServiceCandidate.maintenanceScheduled !== true &&
        eveningServiceCandidate.condition < 80 &&
        machineServiceOverdue(eveningServiceCandidate)
      ) {
        const scheduled = await invoke('schedule_maintenance', {
          machineId: eveningServiceCandidate.machineId,
        });
        if (
          !scheduled.ok &&
          scheduled.code !== 'MAINTENANCE_ALREADY_SCHEDULED'
        ) {
          throw new Error(
            `scripted maintenance scheduling failed: ${scheduled.code}`,
          );
        }
      }
      if (!session.reflectionPhase) {
        const eveningEnd = await invoke('end_phase');
        if (!eveningEnd.ok) {
          throw new Error(`scripted evening ${day} failed: ${eveningEnd.code}`);
        }
      }
      if (session.reflectionPhase) {
        const nightEnd = await invoke('end_day');
        if (!nightEnd.ok) {
          throw new Error(
            `scripted Reflection ${day} failed: ${nightEnd.code}`,
          );
        }
      }
      for (const lot of session.run.state.inventory) {
        if (
          lot.harvestReport !== undefined &&
          !existingCropLotIds.has(lot.id) &&
          !harvestedLotRecords.some((record) => record.id === lot.id)
        ) {
          harvestedLotRecords.push(lot);
        }
      }
    }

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
  const cleanState = sanitizeCanonicalInput(session.run.state);
  const score = scoreFarmRun(run.state, session.run.state);
  const finalHash = stateHash(cleanState);
  const result: ScriptedRunResult = {
    seed,
    completedYears,
    cropYears,
    ticks: session.run.state.clock.ticks - initialTicks,
    finalHash,
    navCents: score.terminal.total,
    score,
    harvestedCropLots,
    harvestedCropQuantity,
    soldCropLots,
    rejectedCropLots,
    cropSaleRevenueCents,
    feedOrdersPlaced,
    feedCostsCents: accountBalanceCents(session.run.state.ledger, 'feed'),
    rentCostsCents: accountBalanceCents(session.run.state.ledger, 'rent'),
    debtCents: session.run.state.finance.debtCents,
    collectedEggLots,
    livestockSalesRevenueCents: accountBalanceCents(
      session.run.state.ledger,
      'livestock_sales',
    ),
    layerHead: finalHerd.head,
    layerHealthPct: finalHerd.healthPct ?? 100,
  };
  Object.defineProperty(result, 'finalState', {
    value: session.run.state,
    enumerable: false,
  });
  return result;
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
    setup: (state) => state,
    steps: [
      {
        tool: 'place_limit_order',
        args: () => ({ priceCents: 50_000, expiresDay: 30 }),
      },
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
  const cleanState = sanitizeCanonicalInput(session.run.state);
  const score = scoreFarmRun(run.state, session.run.state);
  const finalHash = stateHash(cleanState);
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
  const projected = observationWithSessionContext(session, name, result.data);
  return {
    ok: result.ok,
    code: result.code,
    ...(projected === undefined ? {} : { data: projected }),
  };
}
