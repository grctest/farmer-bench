/** Applies recurring machinery wear, maintenance, and operating costs during ticks. */
import { uniqueNoticeId } from '../core/ids.ts';
import {
  type CalibrationKind,
  calibrationFuelUpliftPct,
  calibrationOverdue,
  overlapWastePct,
  planterSeedErrorPct,
  sprayerOverapplyPct,
  unevenEmergencePenaltyPct,
} from './calibration.ts';
import type { SimClock } from './clock.ts';
import { applyEffects } from './effects.ts';
import { hasCombineLossApplied } from './harvest.ts';
import {
  applyMachineWear,
  breakdownHazard,
  COLD_WEAR_MULTIPLIER,
  COMBINE_ROTOR_LOSS_BASE_PCT,
  coldStartFailureRisk,
  combineRotorLossPct,
  crackedGrainDockPct,
  dayOrdinal,
  FUEL_RESERVE_LOW_ALERT_CODE,
  FUEL_TANK_RESERVE_L,
  fuelBurnAgainstReserve,
  fullConditionValueCents,
  isFreezingSeason,
  lowFuelReserveObservation,
  type MachineWeatherContext,
  machineAvailableOrdinal,
  machineColdExposureLossPct,
  machineFuelBurnL,
  machineMaintenanceCostCents,
  machineryNeglectUpliftPct,
  machineryNeglectUpliftWithLedger,
  machineWeightFuelUpliftPct,
  readyTickAfterDays,
  recordMachineDistanceKm,
  repairMachine,
  repairQuoteCents,
  rollBreakdown,
  terrainFuelUplift,
} from './machinery.ts';
import { pauseWorkOrder } from './scheduler/work-orders.ts';
import { soilTrafficabilityReason } from './soil.ts';
import type { FarmState } from './state/types.ts';
import { systemSeed } from './system-seed.ts';
import type { TickSystem } from './tick.ts';
import { upkeepDebtByCategory } from './upkeep.ts';
import { weatherForRunDay } from './weather.ts';

/** Catalog view the machinery system needs for fuel rates. */
export interface MachineryEquipmentView {
  readonly machines: readonly {
    readonly id: string;
    readonly kind: string;
    readonly tier: string;
    readonly fuel_l_per_hour: number | null;
    readonly fuel_capacity_l: number | null;
  }[];
}

/** Structured machinery system options exchanged between machinery system callers. */
export interface MachinerySystemOptions {
  readonly equipment?: MachineryEquipmentView;
}

/**
 * Catalog equipment view published by the machinery system factory. Cost
 * posting runs in an earlier tick system that has no catalog of its own, so
 * the shared burn helper reads the same rates the tank draw uses.
 */
let activeEquipmentView: MachineryEquipmentView | undefined;

/** Publishes the active catalog equipment view for shared fuel accounting. */
function registerEquipmentView(
  equipment: MachineryEquipmentView | undefined,
): void {
  activeEquipmentView = equipment;
}

/** Fallback burn rates (L/h) by equipment kind when the catalog is silent. */
const FALLBACK_BURN_L_PER_H: Readonly<Record<string, number>> = {
  tractor: 14,
  combine: 32,
  sprayer: 12,
  truck: 10,
  loader: 5,
};

/**
 * Resolves the soil/weather context of the field an order is working. Every
 * source is optional: a missing soil or weather seam leaves wear and fuel on
 * their legacy neutral basis.
 */
function workWeatherContext(
  state: FarmState,
  seed: string,
  clock: SimClock,
  fieldId: string | null,
  trafficOverride = false,
): MachineWeatherContext {
  const field =
    fieldId === null
      ? undefined
      : state.fields.find((candidate) => candidate.id === fieldId);
  const soil = field?.soil;
  let temperatureC = soil?.temperatureC;
  if (!Number.isFinite(temperatureC)) {
    try {
      const weather = weatherForRunDay({
        seed,
        climate: state.climate,
        yearIndex: clock.yearIndex,
        day: clock.day,
      });
      temperatureC = (weather.tMinC + weather.tMaxC) / 2;
    } catch {
      temperatureC = undefined;
    }
  }
  const waterFraction =
    soil !== undefined &&
    Number.isFinite(soil.waterMm) &&
    Number.isFinite(soil.fieldCapacityMm) &&
    soil.fieldCapacityMm > 0
      ? Math.max(0, Math.min(1, soil.waterMm / soil.fieldCapacityMm))
      : undefined;
  return {
    ...(waterFraction === undefined ? {} : { waterFraction }),
    ...(temperatureC === undefined || !Number.isFinite(temperatureC)
      ? {}
      : { temperatureC }),
    ...(soil === undefined
      ? {}
      : { trafficabilityReason: soilTrafficabilityReason(soil) }),
    ...(trafficOverride ? { trafficOverride: true } : {}),
  };
}

// @lat: [[machinery-labor#Machinery, labor, and stores#Machinery wear]]
/** Creates the system that applies machine wear and breakdowns to active work. */
export function createMachinerySystem(
  options: MachinerySystemOptions = {},
): TickSystem {
  registerEquipmentView(options.equipment);
  return {
    name: 'machinery',
    run: (state, context) => {
      const clock = context.completedClock;
      const seed = systemSeed(context);
      let next: FarmState = state;
      next = deliverDueFuel(next);
      next = completeReadyRepairs(next, clock);
      const broken = new Set<string>();
      const dry = new Set<string>();
      const lowReserve = new Set<string>();
      const nextMachines = next.machinery.machines.map((machine) => {
        const operatingOrder = next.workOrders.find(
          (order) =>
            order.machineId === machine.machineId &&
            order.status === 'active' &&
            order.lastProgressTick === clock.ticks,
        );
        const hours = operatingOrder?.lastProgressHours ?? 0;
        if (hours <= 0 || machine.outOfService === true) return machine;
        const trafficOverride =
          (
            operatingOrder?.effectData as
              | { readonly trafficOverride?: boolean }
              | undefined
          )?.trafficOverride === true;
        const weather = workWeatherContext(
          next,
          seed,
          clock,
          operatingOrder?.fieldId ?? null,
          trafficOverride,
        );
        const freezing = isFreezingSeason(clock.day, weather.temperatureC);
        const coldRisk =
          machine.fuelTankL !== undefined && machine.fuelTankL > 0
            ? coldStartFailureRisk(machine.winterDiesel === true, freezing)
            : 0;
        const inRegime =
          machine.fuelTankL !== undefined ||
          machine.calibrationDays !== undefined;
        // Fuel draw for machines that entered the fuel regime via refuel.
        let burnL = 0;
        let fuelUplift = 0;
        if (machine.fuelTankL !== undefined && operatingOrder !== undefined) {
          fuelUplift = Math.min(
            1,
            regimeFuelUplift(machine, operatingOrder.operation, clock) +
              terrainFuelUplift(weather),
          );
          burnL = machineFuelBurnL(
            hours,
            fuelRateLPerHour(machine, options.equipment),
            fuelUplift,
          );
        }
        let probability = breakdownHazard(machine, hours);
        if (inRegime) {
          const rulesetId = next.runConfig?.rulesetId;
          probability +=
            rulesetId === 'realism_v1'
              ? machineryNeglectUpliftWithLedger(
                  machine,
                  machineryLedgerDebtPoints(next),
                  rulesetId,
                )
              : machineryNeglectUpliftPct(machine);
          probability += coldRisk;
          probability = Math.min(0.6, probability);
        }
        const wearFactor = freezing ? COLD_WEAR_MULTIPLIER : 0.5;
        if (
          rollBreakdown(
            seed,
            clock.day,
            clock.phase,
            machine.machineId,
            probability,
            clock.yearIndex,
          )
        ) {
          broken.add(machine.machineId);
          const tankBefore = machine.fuelTankL ?? 0;
          return {
            ...applyMachineWear(machine, { hours, wearFactor: 2, weather }),
            ...(coldRisk > 0 ? { coldStartRiskPct: coldRisk } : {}),
            outOfService: true,
            readyTick: readyTickAfterDays(
              clock.ticks,
              machine.condition < 20 ? 5 : 2,
            ),
            partsStatus: hasSpareParts(next) ? 'in_stock' : 'ordered',
            workshopJobId: `WS-${machine.machineId}-${clock.ticks}`,
            ...(burnL > 0
              ? {
                  fuelTankL: fuelBurnAgainstReserve(tankBefore, burnL)
                    .tankAfterL,
                }
              : {}),
          };
        }
        let worn = applyMachineWear(machine, { hours, wearFactor, weather });
        if (coldRisk > 0) {
          worn = { ...worn, coldStartRiskPct: coldRisk };
        }
        if (machine.fuelTankL !== undefined) {
          const draw = fuelBurnAgainstReserve(machine.fuelTankL, burnL);
          if (draw.dry) dry.add(machine.machineId);
          if (draw.lowReserve) lowReserve.add(machine.machineId);
          worn = { ...worn, fuelTankL: draw.tankAfterL };
        }
        return worn;
      });

      const nextWorkOrders = next.workOrders.map((order) => {
        if (
          order.machineId !== null &&
          broken.has(order.machineId) &&
          (order.status === 'active' || order.status === 'reserved')
        ) {
          return pauseWorkOrder(
            order,
            'operator',
            'machine breakdown',
            clock.day,
            clock.yearIndex,
          );
        }
        if (
          order.machineId !== null &&
          dry.has(order.machineId) &&
          order.status === 'active'
        ) {
          return pauseWorkOrder(
            order,
            'operator',
            'machine refuel — tank dry',
            clock.day,
            clock.yearIndex,
          );
        }
        return order;
      });

      next = {
        ...next,
        machinery: { machines: nextMachines },
        workOrders: nextWorkOrders,
      };
      next = applyCalibrationConsequences(next, clock, seed);
      next = applyCombineLoss(next, clock);
      next = applyFuelColdNotice(next, clock, seed);
      next = applyFuelReserveNotices(next, clock, lowReserve);
      if (next.clock.phase === 'night') {
        next = runScheduledMaintenance(next);
      }
      // T8 lay-up + odometer (realism_v1 only; standard no-ops inside).
      if (clock.phase === 'night') {
        next = applyMachineOdometer(next, clock);
        next = applyMachineLayUp(next, clock);
        next = applyMachineColdExposure(next, clock, seed);
      }
      // Delivery arrivals key off the completed tick (the Night tick that
      // just elapsed), not the persisted clock.
      if (clock.phase === 'night') {
        next = applyDeliveryNotices(next, clock);
      }
      if (clock.phase === 'night' && (next.safety?.incidents ?? 0) > 0) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: uniqueNoticeId(
                `NOTICE-SAFETY-${clock.yearIndex}-${clock.day}`,
                next.notices,
              ),
              day: clock.day,
              yearIndex: clock.yearIndex,
              phase: clock.phase,
              code: 'SAFETY_INCIDENT',
              message: 'Safety incidents require review',
            },
          ],
        };
      }
      const extendedSystems = next.extendedSystems;
      if (extendedSystems?.calibration !== undefined) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: uniqueNoticeId(
                `NOTICE-CALIBRATION-${clock.yearIndex}-${clock.day}`,
                next.notices,
              ),
              day: clock.day,
              yearIndex: clock.yearIndex,
              phase: clock.phase,
              code: 'CALIBRATION_STATUS',
              message: 'Calibration status updated',
            },
          ],
        };
      }
      if (extendedSystems?.equipmentAcquisition !== undefined) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: uniqueNoticeId(
                `NOTICE-EQUIPMENT-${clock.yearIndex}-${clock.day}`,
                next.notices,
              ),
              day: clock.day,
              yearIndex: clock.yearIndex,
              phase: clock.phase,
              code: 'EQUIPMENT_ACQUISITION',
              message: 'Equipment acquisition updated',
            },
          ],
        };
      }
      return next;
    },
  };
}

/** Burn rate for a machine: catalog L/h, else a provisional kind fallback. */
function fuelRateLPerHour(
  machine: FarmState['machinery']['machines'][number],
  equipment: MachinerySystemOptions['equipment'],
): number {
  const catalog = equipment?.machines.find(
    (item) => item.id === machine.equipmentId,
  );
  if (
    catalog?.fuel_l_per_hour !== undefined &&
    catalog.fuel_l_per_hour !== null
  ) {
    return catalog.fuel_l_per_hour;
  }
  if (catalog?.kind !== undefined) {
    return FALLBACK_BURN_L_PER_H[catalog.kind] ?? 12;
  }
  // No catalog view (or unknown equipment): provisional field-work rate that
  // matches the scheduler's posted fuel cost basis of 12 L per field hour.
  return 12;
}

/**
 * Capacity for a machine tank, in catalogue litres.
 *
 * The catalogue marks implements that burn through a tractor with a null
 * capacity; those stay out of the on-board fuel regime. A kind-based default
 * must not manufacture a tank for them.
 */
export function fuelCapacityFor(
  equipmentId: string | undefined,
  equipment: MachineryEquipmentView | undefined,
): number | null {
  const catalog = equipment?.machines.find((item) => item.id === equipmentId);
  return catalog?.fuel_capacity_l ?? null;
}

/** Structured input for the shared work-order fuel-burn calculation. */
export interface WorkOrderBurnInput {
  readonly state: FarmState;
  readonly machineId: string | null;
  readonly operation: string;
  readonly hours: number;
  readonly clock: SimClock;
  readonly fieldId?: string | null;
  readonly seed?: string;
  readonly equipment?: MachineryEquipmentView;
  readonly trafficOverride?: boolean;
}

/**
 * Litres burned by a progressed work order, priced nowhere but shared with
 * the machinery tick's tank draw so fuel cost and physical burn agree.
 */
export function workOrderFuelBurnL(input: WorkOrderBurnInput): number {
  const { state, machineId, operation, hours, clock } = input;
  if (machineId === null || !Number.isFinite(hours) || hours <= 0) return 0;
  const machine = state.machinery.machines.find(
    (candidate) => candidate.machineId === machineId,
  );
  if (machine === undefined || machine.outOfService === true) return 0;
  const weather = workWeatherContext(
    state,
    input.seed ?? 'farmbench',
    clock,
    input.fieldId ?? null,
    input.trafficOverride ?? false,
  );
  const uplift = Math.min(
    1,
    regimeFuelUplift(machine, operation, clock) + terrainFuelUplift(weather),
  );
  return machineFuelBurnL(
    hours,
    fuelRateLPerHour(machine, input.equipment ?? activeEquipmentView),
    uplift,
  );
}

/** Whether the farm holds a spare-parts lot for the dealer queue. */
function hasSpareParts(state: FarmState): boolean {
  return state.inventory.some(
    (lot) => lot.productId === 'spare-parts' && lot.quantity >= 1,
  );
}

/** Combined calibration fuel uplift for an active order's operation. */
function regimeFuelUplift(
  machine: FarmState['machinery']['machines'][number],
  operation: string,
  clock: SimClock,
): number {
  const now = dayOrdinal(clock.yearIndex, clock.day);
  const overdue = (kind: CalibrationKind): boolean =>
    calibrationOverdue(kind, machine.calibrationDays?.[kind], now);
  const calibration = calibrationFuelUpliftPct({
    planterOverdue: operation === 'plant' && overdue('planter'),
    sprayerOverdue: operation === 'spray' && overdue('sprayer'),
    combineOverdue: operation === 'harvest' && overdue('combine'),
    tyresOverdue: overdue('tyres'),
  });
  // Configured weight pulls harder: option/ballast mass moves fuel burn
  // through the same draw (planting compaction shape reused, not forked).
  const weight = machineWeightFuelUpliftPct({
    ...(machine.configure?.implementWeightKg !== undefined
      ? { implementWeightKg: machine.configure.implementWeightKg }
      : {}),
    ...(machine.configure?.ballastKg !== undefined
      ? { ballastKg: machine.configure.ballastKg }
      : {}),
  });
  return Math.round(Math.min(1, calibration + weight) * 10_000) / 10_000;
}

/** Returns machines whose repair downtime elapsed back to service. */
function completeReadyRepairs(state: FarmState, clock: SimClock): FarmState {
  let changed = false;
  const machines = state.machinery.machines.map((machine) => {
    if (
      machine.outOfService !== true ||
      machine.readyTick === undefined ||
      machine.readyTick > clock.ticks
    ) {
      return machine;
    }
    changed = true;
    const {
      readyTick: _ready,
      partsStatus: _parts,
      workshopJobId: _job,
      expressRequested: _express,
      ...rest
    } = machine;
    return { ...rest, outOfService: false };
  });
  if (!changed) return state;
  return {
    ...state,
    machinery: { machines },
    notices: [
      ...state.notices,
      {
        id: uniqueNoticeId(
          `NOTICE-REPAIR-COMPLETED-${clock.yearIndex}-${clock.day}`,
          state.notices,
        ),
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: state.clock.phase,
        code: 'REPAIR_COMPLETED',
        message:
          'Scheduled repair downtime elapsed; machines returned to service',
      },
    ],
  };
}

/** Delivers due yard fuel orders on the morning they arrive. */
function deliverDueFuel(state: FarmState): FarmState {
  const clock = state.clock;
  if (clock.phase !== 'morning') return state;
  const today = dayOrdinal(clock.yearIndex, clock.day);
  const due = state.scheduled.filter(
    (item) =>
      item.kind === 'fuel_delivery' &&
      item.id.startsWith('FUEL-') &&
      item.dueYearIndex !== undefined &&
      dayOrdinal(item.dueYearIndex, item.dueDay) <= today,
  );
  if (due.length === 0) return state;
  let next = state;
  for (const order of due) {
    if (
      order.productId === undefined ||
      order.quantity === undefined ||
      order.unit === undefined ||
      order.inventoryLotId === undefined ||
      order.amountCents === undefined ||
      order.amountCents === null
    ) {
      continue;
    }
    if (next.inventory.some((lot) => lot.id === order.inventoryLotId)) {
      next = {
        ...next,
        scheduled: next.scheduled.filter((item) => item.id !== order.id),
      };
      continue;
    }
    const ledger = applyEffects(next, [
      {
        type: 'post',
        memo: `Receive fuel delivery ${order.id}`,
        entries: [
          {
            accountId: 'inventory',
            direction: 'debit',
            amountCents: order.amountCents,
          },
          {
            accountId: 'prepaid_expenses',
            direction: 'credit',
            amountCents: order.amountCents,
          },
        ],
      },
    ]);
    next = {
      ...ledger,
      inventory: [
        ...ledger.inventory,
        {
          id: order.inventoryLotId,
          productId: order.productId,
          quantity: order.quantity,
          unit: order.unit,
          valueCents: order.amountCents,
        },
      ],
      scheduled: ledger.scheduled.filter((item) => item.id !== order.id),
      notices: [
        ...ledger.notices,
        {
          id: `NOTICE-FUEL-DELIVERED-${order.id}`,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: ledger.clock.phase,
          code: 'FUEL_DELIVERED',
          message: `Yard diesel delivery arrived (${order.quantity} L)`,
        },
      ],
    };
  }
  return next;
}

/**
 * Calibration consequences for active regime work: uncalibrated sprayers
 * over-apply chemical (cash waste + drift notice citing the error share),
 * uncalibrated planters seed with population error (notice + emergence
 * penalty), and soft tyres raise burn (applied in the fuel draw above).
 */
function applyCalibrationConsequences(
  state: FarmState,
  clock: SimClock,
  seed: string,
): FarmState {
  void seed;
  const now = dayOrdinal(clock.yearIndex, clock.day);
  let next = state;
  for (const order of next.workOrders) {
    if (
      order.status !== 'active' ||
      order.lastProgressTick !== clock.ticks ||
      order.machineId === null ||
      (order.lastProgressHours ?? 0) <= 0
    ) {
      continue;
    }
    const machine = next.machinery.machines.find(
      (candidate) => candidate.machineId === order.machineId,
    );
    if (machine === undefined || machine.calibrationDays === undefined) {
      continue;
    }
    const overdue = (kind: CalibrationKind): boolean =>
      calibrationOverdue(kind, machine.calibrationDays?.[kind], now);
    if (
      order.operation === 'spray' &&
      order.effectData?.kind === 'spray_field' &&
      overdue('sprayer')
    ) {
      const errorPct = sprayerOverapplyPct(true);
      const overlap = overlapWastePct(true);
      const extraL =
        (order.lastProgressHours ?? 0) *
        order.areaRateAcH *
        order.effectData.rateLPerAcre *
        (errorPct + overlap);
      const unitCents = unitValueCents(next, order.effectData.productId, 'L');
      if (extraL > 0 && unitCents !== null) {
        const wasteCents = Math.max(1, Math.round(extraL * unitCents));
        next = applyEffects(next, [
          {
            type: 'post',
            memo: `Sprayer over-application waste (${order.id})`,
            entries: [
              {
                accountId: 'crop_protection',
                direction: 'debit',
                amountCents: wasteCents,
              },
              {
                accountId: 'cash',
                direction: 'credit',
                amountCents: wasteCents,
              },
            ],
          },
        ]);
      }
      next = addNoticeOnce(next, {
        id: `NOTICE-SPRAY-CALIBRATION-${clock.yearIndex}-${clock.day}-${order.id}`,
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: 'SPRAYER_UNCALIBRATED',
        message:
          `Uncalibrated sprayer over-applies by ${(errorPct * 100).toFixed(0)}% ` +
          `with ${(overlap * 100).toFixed(1)}% overlap waste`,
      });
    }
    if (order.operation === 'plant' && overdue('planter')) {
      const errorPct = planterSeedErrorPct(true);
      next = addNoticeOnce(next, {
        id: `NOTICE-PLANTER-CALIBRATION-${clock.yearIndex}-${clock.day}-${order.id}`,
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: 'PLANTER_UNCALIBRATED',
        message:
          `Uncalibrated planter seeds with ${(errorPct * 100).toFixed(0)}% population ` +
          `error; uneven-emergence penalty ${(unevenEmergencePenaltyPct(errorPct) * 100).toFixed(2)}%`,
      });
    }
    if (overdue('tyres')) {
      next = addNoticeOnce(next, {
        id: `NOTICE-TYRE-CALIBRATION-${clock.yearIndex}-${clock.day}-${machine.machineId}`,
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: 'TYRES_UNCALIBRATED',
        message:
          'Soft/wrong-pressure tyres raise fuel burn and compaction risk',
      });
    }
  }
  return next;
}

/** Unit value (cents) of an inventory lot for waste pricing, read-only. */
function unitValueCents(
  state: FarmState,
  productId: string,
  unit: string,
): number | null {
  const lot = state.inventory.find(
    (candidate) => candidate.productId === productId && candidate.unit === unit,
  );
  if (lot === undefined || lot.quantity <= 0) return null;
  return lot.valueCents / lot.quantity;
}

/**
 * Combine settings that bite at the settlement path: a harvest lot created
 * this tick by a regime combine loses the rotor-loss share, and cracked
 * grain takes a dockage haircut on the lot value.
 */
function applyCombineLoss(state: FarmState, clock: SimClock): FarmState {
  const now = dayOrdinal(clock.yearIndex, clock.day);
  let next = state;
  for (const order of next.workOrders) {
    if (
      order.operation !== 'harvest' ||
      order.status !== 'complete' ||
      order.lastProgressTick !== clock.ticks ||
      order.machineId === null
    ) {
      continue;
    }
    const machine = next.machinery.machines.find(
      (candidate) => candidate.machineId === order.machineId,
    );
    if (
      machine === undefined ||
      (machine.calibrationDays === undefined &&
        machine.combineSettings === undefined)
    ) {
      continue;
    }
    const settings = {
      ...(machine.combineSettings ?? {}),
      ...(order.effectData?.kind === 'harvest_crop'
        ? {
            cylinderConcaveMm:
              order.effectData.cylinderConcaveMm ??
              machine.combineSettings?.cylinderConcaveMm,
            fanRpm: order.effectData.fanRpm ?? machine.combineSettings?.fanRpm,
            groundSpeedKph:
              order.effectData.groundSpeedKph ??
              machine.combineSettings?.groundSpeedKph,
            rotorSpeedRpm:
              order.effectData.rotorSpeedRpm ??
              machine.combineSettings?.rotorSpeedRpm,
            sieveOpeningMm:
              order.effectData.sieveOpeningMm ??
              machine.combineSettings?.sieveOpeningMm,
          }
        : {}),
    };
    const combineOverdue = calibrationOverdue(
      'combine',
      machine.calibrationDays?.['combine'],
      now,
    );
    // A calibrated combine with in-window settings loses nothing; an overdue
    // debit costs the base rotor loss, and out-of-window settings add more.
    const rawLoss = combineRotorLossPct(settings);
    const lossPct = combineOverdue
      ? rawLoss
      : Math.max(0, rawLoss - COMBINE_ROTOR_LOSS_BASE_PCT / 100);
    const dockPct = crackedGrainDockPct(settings);
    if (lossPct <= 0 && dockPct <= 0) continue;
    const lotIndex = next.inventory.findIndex(
      (lot) => lot.id === `L-${order.id}`,
    );
    if (lotIndex < 0) continue;
    const lot = next.inventory[lotIndex];
    if (lot === undefined || hasCombineLossApplied(lot)) continue;
    const keptQty = Math.max(0, Math.floor(lot.quantity * (1 - lossPct)));
    const keptValue = Math.max(
      0,
      Math.round(lot.valueCents * (1 - lossPct) * (1 - dockPct)),
    );
    const inventory = [...next.inventory];
    inventory[lotIndex] = {
      ...lot,
      quantity: keptQty,
      valueCents: keptValue,
      combineLossApplied: true,
    };
    next = addNoticeOnce(
      { ...next, inventory },
      {
        id: `NOTICE-COMBINE-LOSS-${clock.yearIndex}-${clock.day}-${order.id}`,
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: 'COMBINE_SETTINGS_LOSS',
        message:
          `Combine settings cost ${(lossPct * 100).toFixed(1)}% rotor loss and ` +
          `${(dockPct * 100).toFixed(1)}% cracked-grain dockage`,
      },
    );
  }
  return next;
}

/** Appends a notice unless the same id is already present. */
function addNoticeOnce(
  state: FarmState,
  notice: FarmState['notices'][number],
): FarmState {
  if (state.notices.some((candidate) => candidate.id === notice.id)) {
    return state;
  }
  return { ...state, notices: [...state.notices, notice] };
}

/**
 * Night-tick delivery arrivals: lead-time machines whose
 * available ordinal is today surface a MACHINE_DELIVERED notice on the
 * Night tick. Arrival itself stays predicate-based (`machineDelivered`
 * gates activation); the Night tick is where the yard learns about it.
 */
function applyDeliveryNotices(state: FarmState, clock: SimClock): FarmState {
  const today = dayOrdinal(clock.yearIndex, clock.day);
  let next = state;
  for (const machine of next.machinery.machines) {
    if (machineAvailableOrdinal(machine) !== today) continue;
    next = addNoticeOnce(next, {
      id: `NOTICE-MACHINE-DELIVERED-${machine.machineId}`,
      day: clock.day,
      yearIndex: clock.yearIndex,
      phase: clock.phase,
      code: 'MACHINE_DELIVERED',
      message:
        `Ordered machine ${machine.machineId} arrived on the Night tick ` +
        `(lead ${machine.leadTimeDays ?? 0} days) and may be bound to work`,
    });
  }
  return next;
}

/**
 * Cold-snap gelling note: summer-grade fuel working a freezing
 * day flags FUEL_GELLING_RISK. Winter grade clears it; the breakdown uplift
 * for the same condition is applied in the fuel draw above.
 */
function applyFuelColdNotice(
  state: FarmState,
  clock: SimClock,
  seed: string,
): FarmState {
  let temperatureC: number | undefined;
  try {
    const weather = weatherForRunDay({
      seed,
      climate: state.climate,
      yearIndex: clock.yearIndex,
      day: clock.day,
    });
    temperatureC = (weather.tMinC + weather.tMaxC) / 2;
  } catch {
    temperatureC = undefined;
  }
  if (!isFreezingSeason(clock.day, temperatureC)) return state;
  let next = state;
  for (const order of next.workOrders) {
    if (
      order.status !== 'active' ||
      order.lastProgressTick !== clock.ticks ||
      order.machineId === null ||
      (order.lastProgressHours ?? 0) <= 0
    ) {
      continue;
    }
    const machine = next.machinery.machines.find(
      (candidate) => candidate.machineId === order.machineId,
    );
    if (
      machine === undefined ||
      machine.fuelTankL === undefined ||
      machine.winterDiesel === true
    ) {
      continue;
    }
    next = addNoticeOnce(next, {
      id: `NOTICE-FUEL-GELLING-${clock.yearIndex}-${clock.day}-${machine.machineId}`,
      day: clock.day,
      yearIndex: clock.yearIndex,
      phase: clock.phase,
      code: 'FUEL_GELLING_RISK',
      message:
        `Summer-grade diesel in ${machine.machineId} risks gelling on a ` +
        'freezing day; winter grade protects cold starts',
    });
  }
  return next;
}

/**
 * Named low-reserve alert: a machine that just drew its tank down to the
 * reserve floor publishes FUEL_RESERVE_LOW once, pointing the agent at refuel.
 */
function applyFuelReserveNotices(
  state: FarmState,
  clock: SimClock,
  machineIds: ReadonlySet<string>,
): FarmState {
  let next = state;
  for (const machineId of machineIds) {
    const machine = next.machinery.machines.find(
      (candidate) => candidate.machineId === machineId,
    );
    if (
      machine === undefined ||
      machine.fuelTankL === undefined ||
      !lowFuelReserveObservation(machine).lowReserve
    ) {
      continue;
    }
    next = addNoticeOnce(next, {
      id: `NOTICE-${FUEL_RESERVE_LOW_ALERT_CODE}-${machineId}`,
      day: clock.day,
      yearIndex: clock.yearIndex,
      phase: clock.phase,
      code: FUEL_RESERVE_LOW_ALERT_CODE,
      message:
        `${machineId} fuel tank is at the ${FUEL_TANK_RESERVE_L} L reserve; ` +
        'refuel before further field work',
    });
  }
  return next;
}

/** T8: ledger machinery debt points driving realism breakdown odds. */
function machineryLedgerDebtPoints(state: FarmState): number {
  if (state.runConfig?.rulesetId !== 'realism_v1') return 0;
  const items = state.upkeep?.items ?? [];
  if (items.length === 0) return 0;
  return upkeepDebtByCategory(items).machinery;
}

/**
 * Winter storage: an idle, serviceable machine is laid up once per year and
 * posts LAY_UP_COST_CENTS. `realism_v1` keeps its automatic Night policy;
 * `standard` lays up only machines explicitly opted in via `lay_up_machine`.
 * Either way the stored seam is what suppresses cold-soak damage below.
 */
export const MACHINE_LAY_UP_COST_CENTS = 8_500;
// @lat: [[machinery-labor#Machinery, labor, and stores#Acquisition and auctions]]
/** Shared machine lay up notice constant used across machinery system calculations. */
export const MACHINE_LAY_UP_NOTICE = 'MACHINE_LAID_UP';

function applyMachineOdometer(state: FarmState, clock: SimClock): FarmState {
  if (state.runConfig?.rulesetId !== 'realism_v1') return state;
  const machines = state.machinery.machines.map((machine) => {
    const order = state.workOrders.find(
      (candidate) =>
        candidate.machineId === machine.machineId &&
        candidate.status === 'active' &&
        candidate.lastProgressTick === clock.ticks &&
        (candidate.lastProgressHours ?? 0) > 0,
    );
    const hours = order?.lastProgressHours ?? 0;
    if (hours <= 0) return machine;
    return recordMachineDistanceKm(machine, hours, 'realism_v1');
  });
  return { ...state, machinery: { machines } };
}

function applyMachineLayUp(state: FarmState, clock: SimClock): FarmState {
  const automatic = state.runConfig?.rulesetId === 'realism_v1';
  if (automatic) {
    if (!isFreezingSeason(clock.day)) return state;
  } else if (
    !state.machinery.machines.some((machine) => machine.layUpRequested === true)
  ) {
    return state;
  }
  let next = state;
  for (const machine of next.machinery.machines) {
    if (!automatic && machine.layUpRequested !== true) continue;
    if (machine.laidUp === true && machine.layUpYearIndex === clock.yearIndex) {
      continue;
    }
    if (machine.outOfService === true) continue;
    const busy = next.workOrders.some(
      (order) =>
        order.machineId === machine.machineId &&
        (order.status === 'active' || order.status === 'reserved'),
    );
    if (busy) continue;
    const posted = applyEffects(next, [
      {
        type: 'post',
        memo: `Winter lay-up ${machine.machineId}`,
        entries: [
          {
            accountId: 'repairs',
            direction: 'debit',
            amountCents: MACHINE_LAY_UP_COST_CENTS,
          },
          {
            accountId: 'cash',
            direction: 'credit',
            amountCents: MACHINE_LAY_UP_COST_CENTS,
          },
        ],
      },
    ]);
    const laid = (
      posted.machinery.machines as FarmState['machinery']['machines']
    ).map((candidate) =>
      candidate.machineId === machine.machineId
        ? {
            ...candidate,
            laidUp: true,
            layUpYearIndex: clock.yearIndex,
            layUpDay: clock.day,
          }
        : candidate,
    );
    next = addNoticeOnce(
      { ...posted, machinery: { machines: laid } },
      {
        id: `NOTICE-LAY-UP-${clock.yearIndex}-${clock.day}-${machine.machineId}`,
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: MACHINE_LAY_UP_NOTICE,
        message:
          `Machine ${machine.machineId} laid up for winter ` +
          `(${MACHINE_LAY_UP_COST_CENTS} cents storage prep)`,
      },
    );
  }
  return next;
}

/**
 * Overnight cold-soak consequence. A machine in the fuel regime that is not
 * stored for the current year loses condition and resale value; a laid-up
 * machine is protected. One charge per machine per day, weather-driven.
 */
function applyMachineColdExposure(
  state: FarmState,
  clock: SimClock,
  seed: string,
): FarmState {
  if (clock.phase !== 'night') return state;
  let temperatureC: number | undefined;
  try {
    const weather = weatherForRunDay({
      seed,
      climate: state.climate,
      yearIndex: clock.yearIndex,
      day: clock.day,
    });
    temperatureC = (weather.tMinC + weather.tMaxC) / 2;
  } catch {
    temperatureC = undefined;
  }
  if (!isFreezingSeason(clock.day, temperatureC)) return state;
  const temperature = temperatureC ?? 0;
  let changed = false;
  const exposed: string[] = [];
  const machines = state.machinery.machines.map((machine) => {
    if (machine.fuelTankL === undefined) return machine;
    if (machine.laidUp === true && machine.layUpYearIndex === clock.yearIndex) {
      return machine;
    }
    if (
      machine.lastColdExposureYearIndex === clock.yearIndex &&
      machine.lastColdExposureDay === clock.day
    ) {
      return machine;
    }
    const risk = coldStartFailureRisk(machine.winterDiesel === true, true);
    const exposureCount =
      machine.lastColdExposureYearIndex === clock.yearIndex
        ? (machine.coldExposureCount ?? 0)
        : 0;
    const loss =
      exposureCount >= 6 ? 0 : machineColdExposureLossPct(temperature, risk);
    if (loss <= 0) return machine;
    changed = true;
    exposed.push(machine.machineId);
    const condition = Math.max(0, machine.condition - loss);
    return {
      ...machine,
      condition,
      resaleValueCents: Math.round(
        (fullConditionValueCents(machine) * condition) / 100,
      ),
      coldStartRiskPct: risk,
      lastColdExposureYearIndex: clock.yearIndex,
      lastColdExposureDay: clock.day,
      coldExposureCount: exposureCount + 1,
    };
  });
  if (!changed) return state;
  return {
    ...state,
    machinery: { machines },
    notices: [
      ...state.notices,
      ...exposed.map((machineId) => ({
        id: `NOTICE-COLD-EXPOSURE-${clock.yearIndex}-${clock.day}-${machineId}`,
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: 'MACHINE_COLD_EXPOSURE',
        message: `Unstored machine ${machineId} lost condition overnight in ${temperature.toFixed(1)} C; lay up before the freeze to avoid this`,
      })),
    ],
  };
}

/** Run scheduled maintenance. */
function runScheduledMaintenance(state: FarmState): FarmState {
  let next = state;
  const scheduledMachineIds = next.machinery.machines
    .filter((machine) => machine.maintenanceScheduled === true)
    .map((machine) => machine.machineId);

  for (const machineId of scheduledMachineIds) {
    const machine = next.machinery.machines.find(
      (candidate) => candidate.machineId === machineId,
    );
    if (machine === undefined) continue;

    const appliedGain = Math.max(0, 100 - machine.condition);
    const partsCents =
      appliedGain > 0
        ? repairQuoteCents(fullConditionValueCents(machine), appliedGain, false)
        : 0;
    const fixedFeeCents = machineMaintenanceCostCents({
      ...machine,
      purchaseCostCents: 0,
      resaleValueCents: 0,
    });
    const costCents = Math.max(
      partsCents + fixedFeeCents,
      machineMaintenanceCostCents(machine),
    );
    if (costCents > next.finance.cashCents) {
      next = {
        ...next,
        machinery: {
          machines: next.machinery.machines.map((candidate) =>
            candidate.machineId === machineId
              ? { ...candidate, maintenanceScheduled: false }
              : candidate,
          ),
        },
        notices: [
          ...next.notices,
          {
            id: `NOTICE-MAINTENANCE-DEFERRED-${next.clock.yearIndex}-${next.clock.day}-${machineId}`,
            day: next.clock.day,
            yearIndex: next.clock.yearIndex,
            phase: next.clock.phase,
            code: 'MAINTENANCE_DEFERRED',
            message: `Maintenance for ${machineId} could not run because cash was insufficient`,
          },
        ],
      };
      continue;
    }

    const serviced = {
      ...repairMachine(machine, 100 - machine.condition, 0).machine,
      outOfService: false,
      lastServiceEngineHours: machine.engineHours ?? 0,
      maintenanceScheduled: false,
    };
    const posted = applyEffects(next, [
      {
        type: 'post',
        memo: `Scheduled equipment maintenance ${machineId}`,
        entries: [
          {
            accountId: 'repairs',
            direction: 'debit',
            amountCents: costCents,
          },
          {
            accountId: 'cash',
            direction: 'credit',
            amountCents: costCents,
          },
        ],
      },
    ]);
    next = {
      ...posted,
      machinery: {
        machines: posted.machinery.machines.map((candidate) =>
          candidate.machineId === machineId ? serviced : candidate,
        ),
      },
      notices: [
        ...posted.notices,
        {
          id: `NOTICE-MAINTENANCE-COMPLETED-${posted.clock.yearIndex}-${posted.clock.day}-${machineId}`,
          day: posted.clock.day,
          yearIndex: posted.clock.yearIndex,
          phase: posted.clock.phase,
          code: 'MAINTENANCE_COMPLETED',
          message: `Scheduled maintenance completed for ${machineId}`,
        },
      ],
    };
  }
  return next;
}
