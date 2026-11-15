/** Parses and executes deterministic scripted farm actions for benchmark scenarios. */
import type { LoadedCatalogBundle } from '../catalog/loader.ts';
import { runDayFromCalendarDate } from '../core/calendar.ts';
import { MAX_REFLECTION_ROUNDS, PHASE_WINDOWS } from '../engine/clock.ts';
import {
  createRun,
  endPhase,
  type FarmRun,
  snapshot,
} from '../engine/facade.ts';
import { accountBalanceCents } from '../engine/ledger.ts';
import { machineGrounded } from '../engine/machinery.ts';
import {
  criticalWakeAlerts,
  quietDayHint,
  shouldWakeEarlyForAlerts,
} from '../engine/realism/zone-observation.ts';
import {
  bankruptcyReason,
  type FarmScoreBreakdown,
  isBankrupt,
  scoreFarmRun,
} from '../engine/scoring.ts';
import type { DifficultyTier, FarmState } from '../engine/state/types.ts';
import { findTool, isToolAvailableInPhase } from '../tools/registry.ts';
import type { ToolInvocationResult } from '../tools/registry-types.ts';
import {
  asRecord,
  isReadOnlyTool,
  normalizeToolArgKeys,
  toolStatusForCode,
} from '../tools/registry-types.ts';
import { classifyToolError, isKnownToolCode } from '../tools/tool-codes.ts';
import {
  chargeSessionRound,
  createSession,
  invokeTool,
  recordReflectionActivity,
  type ToolSession,
} from './dispatcher.ts';
import { isTerminatedCallBlocked } from './invoke-guards.ts';
import {
  applyAgentObservability,
  applyObservability,
  type ObservabilityLevel,
} from './observability.ts';
import {
  criticalAlertIds,
  MAX_END_DAY_TRANSITIONS,
  parseSleepRequest,
  type SleepRequest,
  type SleepWakeReason,
} from './phase-controller.ts';
import { hasValidArgShape, validateToolArgs } from './tool-validation.ts';

const SCRIPTED_CROP_ROTATION = ['corn_early', 'soybean'] as const;

/** Named scripted execution path variant used across scripted. */
export type ScriptedExecutionPath = 'direct' | 'dispatcher';

/** Optional experiment hooks used by difficulty-tier scenario runs. */
export interface ScriptedRunOptions {
  readonly catalog?: LoadedCatalogBundle;
  readonly difficulty?: DifficultyTier;
  readonly rulesetId?: import('../engine/state/types.ts').RulesetId;
  readonly spatial?: Partial<import('../engine/state/types.ts').SpatialConfig>;
  readonly livestockDetail?: import('../engine/state/types.ts').LivestockDetail;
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
}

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
    ...(options.rulesetId === undefined
      ? {}
      : { rulesetId: options.rulesetId }),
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
  const field = run.state.fields[0];
  const machine = run.state.machinery.machines[0];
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
    field === undefined ||
    machine === undefined ||
    layerHerd === undefined ||
    layerAnimal === undefined
  ) {
    throw new TypeError(
      'scripted farm year is missing its field, machine, or layer flock',
    );
  }
  let feedOrdersPlaced = 0;
  let collectedEggLots = 0;
  const soldCropLotIds = new Set<string>();
  const rejectedCropLotIds = new Set<string>();
  const cropYears: string[] = [];
  const initialTicks = session.run.state.clock.ticks;
  const operatingCashReserveCents = 500_000;
  let completedYears = 0;

  for (let year = 0; year < years; year += 1) {
    const crop = cropRotation[year % cropRotation.length];
    if (crop === undefined) {
      throw new TypeError('scripted crop rotation produced no crop');
    }
    const seedRate = crop.planting.seed_rates[0];
    if (seedRate === undefined) {
      throw new TypeError(`scripted crop ${crop.id} is missing its seed rate`);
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
      const pausedCropOrders = session.run.state.workOrders.filter(
        (order) =>
          order.fieldId === field.id &&
          order.effectData !== undefined &&
          order.status === 'paused_operator' &&
          order.pausedReason === 'machine breakdown' &&
          order.machineId !== null,
      );
      for (const order of pausedCropOrders) {
        const machineState = session.run.state.machinery.machines.find(
          (item) => item.machineId === order.machineId,
        );
        if (machineState === undefined) {
          throw new TypeError(
            `paused crop work order ${order.id} references a missing machine`,
          );
        }
        // Repairs now take calendar downtime (09): book once per outage and
        // wait for the ready tick instead of re-booking every day. A pending
        // readyTick means the shop already owns the machine.
        const awaitingShop =
          machineState.outOfService === true &&
          machineState.readyTick !== undefined;
        if (
          !awaitingShop &&
          (machineState.condition < 100 || machineState.outOfService === true)
        ) {
          const repair = await invoke('repair_machine', {
            machineId: machineState.machineId,
            conditionGain: 20,
          });
          if (!repair.ok && repair.code !== 'MACHINE_AT_FULL_CONDITION') {
            if (repair.code === 'INSUFFICIENT_CASH') {
              continue;
            }
            throw new Error(`scripted machine repair failed: ${repair.code}`);
          }
        }
        const recoveryMachine = session.run.state.machinery.machines.find(
          (item) => item.machineId === order.machineId,
        );
        if (recoveryMachine?.outOfService === true) {
          continue;
        }
        const resume = await invoke('activate_work_order', {
          id: order.id,
          machineId: machineState.machineId,
          operatorId: 'W-owner',
        });
        if (!resume.ok) {
          throw new Error(
            `scripted work-order recovery failed: ${resume.code}`,
          );
        }
      }
      const activeMachine = session.run.state.machinery.machines.find(
        (item) => item.machineId === machine.machineId,
      );
      if (activeMachine === undefined) {
        throw new TypeError(`scripted machine ${machine.machineId} is missing`);
      }
      if (
        activeMachine.condition <= 0 ||
        activeMachine.outOfService === true ||
        machineGrounded(activeMachine)
      ) {
        const awaitingShop =
          activeMachine.outOfService === true &&
          activeMachine.readyTick !== undefined;
        if (!awaitingShop) {
          const repair = await invoke('repair_machine', {
            machineId: activeMachine.machineId,
            conditionGain: 20,
          });
          if (!repair.ok) {
            throw new Error(`scripted machine repair failed: ${repair.code}`);
          }
        }
      }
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
      if (state.finance.cashCents < operatingCashReserveCents) {
        const availableCreditCents = Math.max(
          0,
          state.finance.operatingLineCents - state.finance.debtCents,
        );
        const amountCents = Math.min(
          operatingCashReserveCents - state.finance.cashCents,
          availableCreditCents,
        );
        if (amountCents > 0) {
          const borrowing = await invoke('borrow_operating_line', {
            amountCents,
          });
          if (!borrowing.ok) {
            throw new Error(
              `scripted operating-line draw failed: ${borrowing.code}`,
            );
          }
        }
      }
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
        const water = await invoke('manage_livestock', {
          action: 'water',
          herdId: layerHerd.id,
          quantityL: Math.ceil(
            afterFeed.head * layerAnimal.daily_water_l_per_head * 7 -
              (afterFeed.waterReserveL ?? 0),
          ),
        });
        if (!water.ok) {
          throw new Error(`scripted livestock watering failed: ${water.code}`);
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

      // A failed stand (drought/heat/frost/drown/hail) is cleared and replanted
      // while the catalog planting window is still open. This is the scripted
      // driver's response to the kill gates, not an engine fallback.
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
        const terminated = await invoke('terminate_crop', {
          field_id: field.id,
        });
        if (!terminated.ok) {
          throw new Error(
            `scripted failed-stand termination failed: ${terminated.code}`,
          );
        }
        const termination = session.run.state.workOrders.at(-1);
        if (termination !== undefined) {
          await invoke('activate_work_order', {
            id: termination.id,
            machineId: machine.machineId,
            operator: 'W-owner',
          });
        }
        planted = false;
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
        // Seed was ordered in the Evening block with normalized units; plant
        // from inventory when available, otherwise use the provisional path.
        // Wait one day for seed delivery if we hold nothing and one is pending.
        const seedProductId = `seed-${crop.id}`;
        const norm = (u: string): string => u.replace(/\/ac$/, '');
        const needUnits = seedRate.quantity * field.acres;
        const haveNow = session.run.state.inventory
          .filter(
            (lot) =>
              lot.productId === seedProductId &&
              norm(lot.unit) === norm(seedRate.unit),
          )
          .reduce((total, lot) => total + lot.quantity, 0);
        const pendingNow = session.run.state.scheduled.some(
          (item) =>
            item.kind === 'input_delivery' && item.productId === seedProductId,
        );
        if (haveNow < needUnits - 1e-9 && pendingNow) {
          // Skip planting today; delivery arrives next morning.
        } else {
          const result = await invoke('plant_field', {
            field_id: field.id,
            crop: crop.id,
            seed_units: seedRate.quantity * field.acres,
            machine_id: machine.machineId,
            operator: 'W-owner',
          });
          if (!result.ok) {
            throw new Error(`scripted planting failed: ${result.code}`);
          }
          planted = true;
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
          machine_id: machine.machineId,
          operator: 'W-owner',
        });
        if (!result.ok) {
          throw new Error(`scripted harvest failed: ${result.code}`);
        }
        harvestStarted = true;
      }

      const morningEnd = await invoke('end_phase');
      if (!morningEnd.ok) {
        throw new Error(`scripted morning ${day} failed: ${morningEnd.code}`);
      }
      const afternoonEnd = await invoke('end_phase');
      if (!afternoonEnd.ok) {
        throw new Error(
          `scripted afternoon ${day} failed: ${afternoonEnd.code}`,
        );
      }

      const saleLot = session.run.state.inventory.find(
        (lot) =>
          lot.productId === crop.id &&
          lot.harvestReport !== undefined &&
          lot.quantity > 0 &&
          !soldCropLotIds.has(lot.id) &&
          !rejectedCropLotIds.has(lot.id),
      );
      if (saleLot !== undefined) {
        const sale = await invoke('sell_spot', {
          crop: crop.id,
          quantity: saleLot.quantity,
        });
        if (sale.code === 'ELEVATOR_REJECTED') {
          rejectedCropLotIds.add(saleLot.id);
        } else if (!sale.ok) {
          throw new Error(`scripted crop sale failed: ${sale.code}`);
        } else {
          soldCropLotIds.add(saleLot.id);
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
        if (!sale.ok) {
          throw new Error(`scripted egg sale failed: ${sale.code}`);
        }
      }

      // Evening: order next-year-window seed one day ahead (Evening budget
      // has room; Morning is capped at 5 rounds). Normalized units so the
      // delivery is recognized the next morning.
      if (!planted && day + 1 >= firstPlantDay && day + 1 <= lastPlantDay) {
        const seedProductId = `seed-${crop.id}`;
        const norm = (u: string): string => u.replace(/\/ac$/, '');
        const needUnits = seedRate.quantity * field.acres;
        const haveUnits = session.run.state.inventory
          .filter(
            (lot) =>
              lot.productId === seedProductId &&
              norm(lot.unit) === norm(seedRate.unit),
          )
          .reduce((total, lot) => total + lot.quantity, 0);
        const pendingSeed = session.run.state.scheduled.some(
          (item) =>
            item.kind === 'input_delivery' && item.productId === seedProductId,
        );
        if (haveUnits < needUnits - 1e-9 && !pendingSeed) {
          const seedOrder = await invoke('order_input', {
            product: seedProductId,
            quantity: Math.ceil(needUnits - haveUnits),
          });
          if (!seedOrder.ok && seedOrder.code !== 'PHASE_NOT_ALLOWED') {
            // Provisional path: Morning planting pays the estimated expense.
          }
        }
      }

      const eveningServiceCandidate = session.run.state.machinery.machines.find(
        (item) => item.machineId === machine.machineId,
      );
      if (
        eveningServiceCandidate !== undefined &&
        eveningServiceCandidate.outOfService !== true &&
        eveningServiceCandidate.maintenanceScheduled !== true &&
        eveningServiceCandidate.condition < 80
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
      const eveningEnd = await invoke('end_phase');
      if (!eveningEnd.ok) {
        throw new Error(`scripted evening ${day} failed: ${eveningEnd.code}`);
      }
      if (session.reflectionPhase) {
        const nightEnd = await invoke('end_day');
        if (!nightEnd.ok) {
          throw new Error(
            `scripted Reflection ${day} failed: ${nightEnd.code}`,
          );
        }
      }
    }

    if (bankruptcyReason(session.run.state) !== null) {
      break;
    }

    const yearCropLots = session.run.state.inventory.filter(
      (lot) =>
        lot.productId === crop.id &&
        lot.harvestReport !== undefined &&
        !existingCropLotIds.has(lot.id),
    );
    if (
      !planted ||
      !harvestStarted ||
      yearCropLots.length === 0 ||
      yearCropLots.some(
        (lot) => lot.quantity > 0 && !rejectedCropLotIds.has(lot.id),
      )
    ) {
      const finalField = session.run.state.fields.find(
        (item) => item.id === field.id,
      );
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
  const cropLots = session.run.state.inventory.filter(
    (lot) =>
      cropRotationIds.has(lot.productId) && lot.harvestReport !== undefined,
  );
  const harvestedCropLots = cropLots.length;
  const harvestedCropQuantity = cropLots.reduce(
    (quantity, lot) =>
      quantity +
      Math.round((lot.harvestReport?.harvestedYieldPerAcre ?? 0) * field.acres),
    0,
  );
  const soldCropLots = cropLots.filter(
    (lot) => soldCropLotIds.has(lot.id) && lot.quantity === 0,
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
  const snap = snapshot(session.run);
  return {
    seed,
    completedYears,
    cropYears,
    ticks: session.run.state.clock.ticks - initialTicks,
    finalHash: snap.stateHash,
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
}

/** Runs one complete scripted farm year. */
export function runScriptedFarmYear(seed: string): Promise<ScriptedRunResult> {
  return runScriptedFarmYears(seed, 1);
}

/** @deprecated Use runScriptedFarmYear. */
export const runScriptedCropYear = runScriptedFarmYear;

/** Applies a registered action and canonical tick directly, without dispatcher envelopes. */
/** Advances one interactive phase on the direct path.
 *
 * Verbatim extraction of the inline evening-cascade logic: a single endPhase,
 * plus the night close when starting from evening, with reflection bookkeeping.
 * The caller resets round accounting.
 */
function directPhaseStep(
  session: ToolSession,
  nextRun: FarmRun,
): { readonly run: FarmRun; readonly entersReflection: boolean } {
  const phaseBeforeAdvance = nextRun.state.clock.phase;
  const phaseDay = nextRun.state.clock.day;
  const phaseYearIndex = nextRun.state.clock.yearIndex;
  const beforeAdvance = nextRun.state;
  let advanced = endPhase(nextRun, session.systems, session.expectedSystems);
  recordReflectionActivity(session, beforeAdvance, advanced.state);
  if (
    phaseBeforeAdvance === 'evening' &&
    advanced.state.clock.phase === 'night'
  ) {
    const beforeNight = advanced.state;
    advanced = endPhase(advanced, session.systems, session.expectedSystems);
    recordReflectionActivity(session, beforeNight, advanced.state);
    if (advanced.state.clock.phase === 'morning') {
      session.reflectionPhase =
        session.reflectionEligible || session.reflectionRequested;
      session.reflectionDay = session.reflectionPhase ? phaseDay : null;
      session.reflectionYearIndex = session.reflectionPhase
        ? phaseYearIndex
        : null;
      session.reflectionEligible = false;
      session.reflectionRequested = false;
      return { run: advanced, entersReflection: session.reflectionPhase };
    }
  }
  return { run: advanced, entersReflection: false };
}

/** Structured direct sleep outcome exchanged between direct sleep callers. */
interface DirectSleepOutcome {
  readonly run: FarmRun;
  readonly simulatedDays: number;
  readonly reflectionsSkipped: number;
  readonly wakeReason: SleepWakeReason;
}

/**
 * Simulates multi-day sleep on the direct path; mirrors the dispatcher's
 * advanceSleepDays step for step (minus persistence commits, which direct
 * sessions never perform). A dedicated parity test pins identical hashes for
 * identical sleeps on both paths.
 */
function advanceDirectSleep(
  session: ToolSession,
  run: FarmRun,
  request: SleepRequest,
): DirectSleepOutcome {
  if (
    request.interrupt === 'critical' &&
    shouldWakeEarlyForAlerts(criticalWakeAlerts(run.state), 'critical')
  ) {
    return {
      run,
      simulatedDays: 0,
      reflectionsSkipped: 0,
      wakeReason: {
        reason: 'critical_alert',
        alertIds: criticalAlertIds(run.state),
      },
    };
  }
  let current = run;
  let mornings = 0;
  let reflectionsSkipped = 0;
  let guard = 0;
  while (mornings < request.wakeInDays) {
    // Bankruptcy freezes the clock, so check before stepping, not after.
    if (isBankrupt(current.state)) {
      return {
        run: current,
        simulatedDays: mornings,
        reflectionsSkipped,
        wakeReason: { reason: 'bankrupt' },
      };
    }
    const step = directPhaseStep(session, current);
    current = step.run;
    session.run = current;
    guard += 1;
    if (guard > request.wakeInDays * MAX_END_DAY_TRANSITIONS) {
      throw new Error('sleep failed to advance the simulation clock');
    }
    if (current.state.clock.phase === 'morning') {
      mornings += 1;
      if (
        mornings < request.wakeInDays &&
        request.interrupt === 'critical' &&
        shouldWakeEarlyForAlerts(criticalWakeAlerts(current.state), 'critical')
      ) {
        return {
          run: current,
          simulatedDays: mornings,
          reflectionsSkipped,
          wakeReason: {
            reason: 'critical_alert',
            alertIds: criticalAlertIds(current.state),
          },
        };
      }
    }
    if (step.entersReflection) {
      // Mirror the dispatcher: sleep suppresses the window instead of waking.
      // The direct path never clears scratchpads, so no clearing here either
      // (parity gap is pre-existing and out of scope for task 01).
      reflectionsSkipped += 1;
      session.reflectionPhase = false;
      session.reflectionDay = null;
      session.reflectionYearIndex = null;
    }
  }
  return {
    run: current,
    simulatedDays: mornings,
    reflectionsSkipped,
    wakeReason: { reason: 'completed' },
  };
}

export function invokeDirectTool(
  session: ToolSession,
  name: string,
  args: unknown,
): { readonly ok: boolean; readonly code: string; readonly data?: unknown } {
  const tool = findTool(name);
  if (tool === undefined) {
    return { ok: false, code: 'UNKNOWN_TOOL' };
  }
  if (
    bankruptcyReason(session.run.state) !== null &&
    isTerminatedCallBlocked(name)
  ) {
    return { ok: false, code: 'BANKRUPT' };
  }
  const phase = session.reflectionPhase
    ? 'reflection'
    : session.run.state.clock.phase;
  if (
    session.reflectionPhase &&
    tool.domain !== 'memory' &&
    name !== 'end_day' &&
    name !== 'reflect'
  ) {
    return { ok: false, code: 'PHASE_NOT_ALLOWED' };
  }
  if (!isToolAvailableInPhase(tool, phase)) {
    return { ok: false, code: 'PHASE_NOT_ALLOWED' };
  }
  const maxRounds =
    phase === 'reflection'
      ? MAX_REFLECTION_ROUNDS
      : PHASE_WINDOWS[phase].maxRounds;
  if (
    maxRounds > 0 &&
    session.roundsUsed >= maxRounds &&
    name !== 'end_phase' &&
    name !== 'end_day'
  ) {
    return { ok: false, code: 'ROUND_BUDGET_EXHAUSTED' };
  }
  if (!hasValidArgShape(args)) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      data: {
        tool: name,
        issues: [{ path: '/', message: 'tool args must be a JSON object' }],
      },
    };
  }
  const validatedArgShape = validateToolArgs(tool, args ?? {});
  if (!validatedArgShape.ok) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      data: { tool: name, issues: validatedArgShape.issues },
    };
  }
  if (name === 'end_day') {
    if (session.reflectionPhase) {
      session.reflectionPhase = false;
      session.reflectionDay = null;
      session.reflectionYearIndex = null;
    } else {
      let guard = 0;
      do {
        session.run = endPhase(
          session.run,
          session.systems,
          session.expectedSystems,
        );
        // Bankruptcy freezes the clock (endPhase returns the run unchanged),
        // so a mid-cascade bankruptcy must stop the cascade, not spin it.
        if (isBankrupt(session.run.state)) break;
        guard += 1;
        if (guard > MAX_END_DAY_TRANSITIONS) {
          throw new Error('end_day failed to reach morning');
        }
      } while (session.run.state.clock.phase !== 'morning');
    }
    session.roundsUsed = 0;
    session.reflectionRoundsUsed = 0;
    session.reflectionEligible = false;
    session.reflectionRequested = false;
    session.failureCounts.clear();
    session.lockedCalls.clear();
    return { ok: true, code: 'OK' };
  }

  let result: ToolInvocationResult;
  try {
    result = tool.invoke(session.run.state, normalizeToolArgKeys(args), {
      catalog: session.run.catalog,
      capacityResources: session.capacityResources,
      seed: session.run.seed,
    });
  } catch (error) {
    const classified = classifyToolError(error);
    if (classified.harness) session.harnessErrors.push(error);
    return {
      ok: false,
      code: classified.code,
      data: {
        tool: name,
        message: classified.message,
        ...(classified.harness ? { harness: true } : {}),
      },
    };
  }
  if (!isKnownToolCode(result.code)) {
    const error = new Error(
      `tool ${name} returned unregistered result code ${String(result.code)}`,
    );
    session.harnessErrors.push(error);
    throw error;
  }
  if (
    name === 'end_phase' &&
    result.code === 'OK' &&
    args !== null &&
    typeof args === 'object' &&
    Object.hasOwn(args, 'reflect')
  ) {
    session.reflectionRequested =
      (args as Record<string, unknown>).reflect === true;
  } else if (name !== 'update_memory') {
    recordReflectionActivity(
      session,
      session.run.state,
      result.state,
      result.state !== session.run.state,
    );
  }
  let nextRun = { ...session.run, state: result.state };
  let data: unknown;
  if (name === 'end_phase' && result.code === 'OK') {
    const sleep = parseSleepRequest(args);
    if (sleep !== null) {
      const outcome = advanceDirectSleep(session, nextRun, sleep);
      nextRun = outcome.run;
      session.roundsUsed = 0;
      session.reflectionRoundsUsed = 0;
      session.failureCounts.clear();
      session.lockedCalls.clear();
      // Preserve the tool's advisory preview (wouldWakeNow, wakeTriggers)
      // alongside the executed outcome, mirroring the dispatcher path.
      const toolData = asRecord(result.data);
      data = {
        ...toolData,
        sleep: {
          ...asRecord(toolData.sleep ?? {}),
          requestedDays: sleep.wakeInDays,
          simulatedDays: outcome.simulatedDays,
          reflectionsSkipped: outcome.reflectionsSkipped,
          wakeReason: outcome.wakeReason,
          quietDay: quietDayHint(result.state) !== null,
        },
      };
    } else {
      const step = directPhaseStep(session, nextRun);
      nextRun = step.run;
      session.roundsUsed = 0;
      session.reflectionRoundsUsed = 0;
      session.failureCounts.clear();
      session.lockedCalls.clear();
    }
  } else {
    chargeSessionRound(session);
  }
  session.run = nextRun;
  const projectedData =
    data === undefined
      ? undefined
      : !isReadOnlyTool(tool)
        ? data
        : name === 'get_observation'
          ? applyObservability(
              data as import('../engine/observe.ts').Observation,
              {
                level: session.observability,
                seed: session.run.seed,
              },
            )
          : applyAgentObservability(data, {
              level: session.observability,
              seed: session.run.seed,
              currentDay: session.run.state.clock.day,
              currentYearIndex: session.run.state.clock.yearIndex,
            });
  return {
    ok:
      toolStatusForCode(result.code) !== 'error' &&
      toolStatusForCode(result.code) !== 'rejected',
    code: result.code,
    ...(projectedData === undefined ? {} : { data: projectedData }),
  };
}
