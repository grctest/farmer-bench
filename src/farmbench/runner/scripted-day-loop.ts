// @lat: [[runner-scripts#Scripted runs and runners#Scripted farm driver]]
/** Per-day scripted farm operations used by the scripted whole-farm runner. */
import type { LoadedCatalogBundle } from '../catalog/loader.ts';
import { representativeFieldStand } from '../engine/crop-zones.ts';
import type { FarmRun } from '../engine/facade.ts';
import { machineGrounded, machineServiceOverdue } from '../engine/machinery.ts';
import { bankruptcyReason } from '../engine/scoring.ts';
import type { FarmState } from '../engine/state/types.ts';
import type { ToolSession } from './dispatcher.ts';
import {
  borrowScriptedOperatingReserve,
  recoverScriptedMachinery,
  type ScriptedInvoke,
} from './scripted-recovery.ts';

/** Evening seed top-up orders used to cover a supplier's partial fill. */
const SCRIPTED_SEED_ORDER_ATTEMPTS = 3;

/** Modest published-cap custom-work income that supports farm cash flow. */
const SCRIPTED_OFF_FARM_INCOME_CENTS_PER_DAY = 8_500;

/** Planting refusals treated as a skipped day rather than a script failure. */
const TOLERATED_SCRIPTED_PLANT_REFUSALS: ReadonlySet<string> = new Set([
  'COLD_SEEDBED_ZERO_YIELD',
  'SMOKE_RESTRICTED',
  'LIGHTNING_WINDOW',
  'FROST_RISK',
]);

/** Returns whether a planting refusal should retry instead of aborting. */
export function isToleratedScriptedPlantRefusal(code: string): boolean {
  return TOLERATED_SCRIPTED_PLANT_REFUSALS.has(code);
}

export type ScriptedCrop = LoadedCatalogBundle['crops']['crops'][number];
export type ScriptedMachine =
  LoadedCatalogBundle['equipment']['machines'][number];
export type ScriptedField = FarmState['fields'][number];

type ScriptedHerd = FarmState['livestock'][number];
type ScriptedAnimal = LoadedCatalogBundle['animals']['animals'][number];
type ScriptedLot = FarmState['inventory'][number];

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

async function careForScriptedFlock(
  state: FarmState,
  session: ToolSession,
  invoke: ScriptedInvoke,
  layerHerd: ScriptedHerd,
  layerAnimal: ScriptedAnimal,
): Promise<{
  readonly feedOrdersPlaced: number;
  readonly collectedEggLots: number;
}> {
  let feedOrdersPlaced = 0;
  let collectedEggLots = 0;
  const herd = state.livestock.find((item) => item.id === layerHerd.id);
  if (herd === undefined) {
    throw new TypeError(`scripted layer flock ${layerHerd.id} is missing`);
  }
  const feedStock = state.inventory
    .filter(
      (lot) => layerAnimal.feed.includes(lot.productId) && lot.unit === 'kg',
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
    const fillL = Math.floor(dailyWaterL - (afterFeed.waterReserveL ?? 0));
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
  return { feedOrdersPlaced, collectedEggLots };
}

function recordNewHarvestLots(
  inventory: readonly ScriptedLot[],
  existingCropLotIds: ReadonlySet<string>,
  harvestedLotRecords: ScriptedLot[],
): void {
  for (const lot of inventory) {
    if (
      lot.harvestReport !== undefined &&
      !existingCropLotIds.has(lot.id) &&
      !harvestedLotRecords.some((record) => record.id === lot.id)
    ) {
      harvestedLotRecords.push(lot);
    }
  }
}

export interface ScriptedDayLoopContext {
  readonly session: ToolSession;
  readonly invoke: ScriptedInvoke;
  readonly run: FarmRun;
  readonly machine: FarmState['machinery']['machines'][number];
  readonly plantPowerUnit: FarmState['machinery']['machines'][number];
  readonly plantImplement: FarmState['machinery']['machines'][number];
  readonly harvestPowerUnit: FarmState['machinery']['machines'][number];
  readonly layerHerd: ScriptedHerd;
  readonly layerAnimal: ScriptedAnimal;
  readonly field: ScriptedField;
  readonly crop: ScriptedCrop;
  readonly seedRate: ScriptedCrop['planting']['seed_rates'][number];
  readonly cropHeader: ScriptedMachine | undefined;
  readonly headerForCrop: (cropId: string) => ScriptedMachine | undefined;
  readonly firstPlantDay: number;
  readonly lastPlantDay: number;
  readonly yearIndex: number;
  readonly yearStartTicks: number;
  readonly existingCropLotIds: ReadonlySet<string>;
  readonly operatingCashReserveCents: number;
  readonly soldCropLotIds: Set<string>;
  readonly rejectedCropLotIds: Set<string>;
  readonly harvestedLotRecords: ScriptedLot[];
  readonly cropSaleAttempts: Map<string, number>;
  readonly planted: boolean;
  readonly harvestStarted: boolean;
  readonly onDay?: (invoke: ScriptedInvoke, state: FarmState) => Promise<void>;
}

export interface ScriptedDayLoopResult {
  readonly planted: boolean;
  readonly harvestStarted: boolean;
  readonly feedOrdersPlaced: number;
  readonly collectedEggLots: number;
}

interface ScriptedDayProgress {
  readonly planted: boolean;
  readonly harvestStarted: boolean;
  readonly feedOrdersPlaced: number;
  readonly collectedEggLots: number;
}

async function runScriptedDay(
  loop: ScriptedDayLoopContext,
  day: number,
  progress: ScriptedDayProgress,
): Promise<ScriptedDayProgress> {
  const {
    session,
    invoke,
    run,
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
  } = loop;
  let planted = progress.planted;
  let harvestStarted = progress.harvestStarted;
  let feedOrdersPlaced = progress.feedOrdersPlaced;
  let collectedEggLots = progress.collectedEggLots;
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
  const care = await careForScriptedFlock(
    state,
    session,
    invoke,
    layerHerd,
    layerAnimal,
  );
  feedOrdersPlaced += care.feedOrdersPlaced;
  collectedEggLots += care.collectedEggLots;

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
    representativeFieldStand(currentField)?.stage === 'failed' &&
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
      if (!replant.ok && !isToleratedScriptedPlantRefusal(replant.code)) {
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
    representativeFieldStand(currentField) === undefined &&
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
        // A closed weather window (smoke/lightning/frost) is not a script
        // failure: skip today and retry, matching the harvest path's tolerance.
        if (!isToleratedScriptedPlantRefusal(code)) {
          throw new Error(
            `scripted planting failed: ${result.code} ${JSON.stringify(result.data)}`,
          );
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
    representativeFieldStand(currentField)?.stage === 'mature' &&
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
  recordNewHarvestLots(
    session.run.state.inventory,
    existingCropLotIds,
    harvestedLotRecords,
  );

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
    throw new Error(`scripted off-farm income failed: ${offFarmIncome.code}`);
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
        (animal) => animal.status === 'dead' || animal.healthStatus === 'dead',
      ),
  );
  if (flockHasDeadstock) {
    const disposed = await invoke('husbandry_task', {
      herdId: layerHerd.id,
      task: 'dispose',
      method: 'render',
    });
    if (!disposed.ok && disposed.code !== 'COMPOST_COLD') {
      throw new Error(`scripted deadstock disposal failed: ${disposed.code}`);
    }
  }
  const eggLots = session.run.state.inventory.filter(
    (lot) => lot.productId === 'eggs' && lot.unit === 'egg' && lot.quantity > 0,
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
    if (!scheduled.ok && scheduled.code !== 'MAINTENANCE_ALREADY_SCHEDULED') {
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
    // Bankruptcy ends the run by definition; the year loop stops on it rather
    // than treating a ranked outcome as a script failure.
    if (!nightEnd.ok && nightEnd.code !== 'BANKRUPT') {
      throw new Error(`scripted Reflection ${day} failed: ${nightEnd.code}`);
    }
  }
  recordNewHarvestLots(
    session.run.state.inventory,
    existingCropLotIds,
    harvestedLotRecords,
  );
  return { planted, harvestStarted, feedOrdersPlaced, collectedEggLots };
}

export async function runScriptedFarmYearDays(
  loop: ScriptedDayLoopContext,
): Promise<ScriptedDayLoopResult> {
  let progress: ScriptedDayProgress = {
    planted: loop.planted,
    harvestStarted: loop.harvestStarted,
    feedOrdersPlaced: 0,
    collectedEggLots: 0,
  };
  for (let day = 1; day <= 365; day += 1) {
    if (bankruptcyReason(loop.session.run.state) !== null) {
      break;
    }
    if (loop.onDay !== undefined) {
      await loop.onDay(loop.invoke, loop.session.run.state);
    }
    progress = await runScriptedDay(loop, day, progress);
  }
  return progress;
}
