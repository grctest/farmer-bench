/** Applies recurring machinery wear, maintenance, and operating costs during ticks. */

import { DAYS_PER_CROP_YEAR } from '../core/calendar.ts';
import { uniqueNoticeId } from '../core/ids.ts';
import { rngPhaseCoordinate, uniform } from '../core/rng.ts';
import {
  balerCalibrationLossPct,
  CALIBRATION_INTERVAL_DAYS,
  type CalibrationKind,
  calibrationFuelUpliftPct,
  calibrationOverdue,
  machineWinterisationDue,
  mowerCutQualityLossPct,
  mulcherCalibrationLossPct,
  partsLeadTimeExposure,
  planterSeedErrorPct,
  sprayerOverlapWastePct,
  sprayerOverapplyPct,
  unevenEmergencePenaltyPct,
} from './calibration.ts';
import type { SimClock } from './clock.ts';
import { haulBushelWeightLbForCrop } from './crop-haul.ts';
import {
  cleanDairyProductSpill,
  createDairyProductSpill,
} from './dairy-operations.ts';
import { applyEffects } from './effects.ts';
import { truckLoadsForBushels } from './elevator.ts';
import {
  fuelTankLeakSettlement,
  postFuelTankLeakCostOnce,
} from './fuel-pricing.ts';
import {
  SHED_SQ_FT_PER_IMPLEMENT,
  STRUCTURE_FAILED_CONDITION_PCT,
} from './infrastructure-assets.ts';
import { ppeHazardFactor } from './labour-compliance.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
  postOnceKeyedLedgerEntry,
  repairLedgerOnceKey,
} from './ledger.ts';
import {
  applyMachineFireDamage,
  applyMachineWear,
  applyStructureConditionWrite,
  BREAKDOWN_REPAIR_CONDITION_GAIN,
  breakdownHazard,
  COLD_WEAR_MULTIPLIER,
  cleanMachineSpill,
  coldStartFailureRisk,
  containMachineSpill,
  dayOrdinal,
  FUEL_RESERVE_LOW_ALERT_CODE,
  FUEL_TANK_RESERVE_L,
  foulingFuelUpliftPct,
  foulingWearUpliftPct,
  freezingForState,
  fuelBurnAgainstReserve,
  fuelQualityUpliftPct,
  headerBreakageHazard,
  implementFoulingPct,
  isFreezingSeason,
  isHeaderMachine,
  isPeakRepairSeason,
  lowFuelReserveObservation,
  MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP,
  MACHINE_FIRE_OBSERVATION_CODE,
  MACHINE_SPILL_ALERT_CODE,
  MACHINE_SPILL_CONTAIN_COST_CENTS,
  MACHINE_SPILL_VIOLATION_CODE,
  type MachineSpillKind,
  type MachineWeatherContext,
  machineAvailableOrdinal,
  machineBreakdownProbability,
  machineColdExposureLossPct,
  machineFireLossPct,
  machineFuelBurnL,
  machineGrounded,
  machineLayUpWindowForState,
  machineMaintenanceCostCents,
  machineRepairQuote,
  machineryNeglectUpliftWithLedger,
  machineServiceOverdue,
  machineSpillCleanupQuoteCents,
  machineSpillReportable,
  machineSpillSpreadShare,
  machineWeightFuelUpliftPct,
  operatorSkillBreakdownMultiplier,
  readyTickAfterDays,
  recordMachineDistanceKm,
  recordMachineSpill,
  repairMachine,
  rollBreakdown,
  sprayerWaterFreezeRisk,
  terrainFuelUplift,
  trafficRiskUplift,
  weatherWearMultiplier,
  withRecomputedResale,
} from './machinery.ts';
import { returnExpiredLeasedMachines } from './machinery-lease.ts';
import {
  applyParlorCalibrationConsequence,
  parlorCalibrationOverdue,
} from './milking-parlor.ts';
import {
  applyResumeCancel,
  autoResumeDecision,
  isPaused,
  resumeWindowOpen,
} from './scheduler/carry-over.ts';
import { observedConditionsForOrder } from './scheduler/observed-conditions.ts';
import {
  pauseWorkOrder,
  resumeWorkOrder,
  type WorkOrderEffectData,
  type WorkOrderState,
} from './scheduler/work-orders.ts';
import { advanceSensorDriftNight } from './sensor-irrigation.ts';
import {
  plantAvailableWaterFraction,
  soilTrafficabilityReason,
} from './soil.ts';
import { drainSprayerForLayUp, hygieneFor } from './sprayer-hygiene.ts';
import { TILL_SETTINGS_DEFAULTS } from './state/foundation-seams.ts';
import type { FarmState } from './state/types.ts';
import { systemSeed } from './system-seed.ts';
import { haulDistanceKmForDest } from './task-assignments.ts';
import type { TickSystem } from './tick.ts';
import { tillagePolicyFor } from './tillage-policy.ts';
import { upkeepDebtByCategory } from './upkeep.ts';
import { weatherForRunDay } from './weather.ts';
import { workWindowGateForOrder } from './work-windows.ts';

declare module './state/types.ts' {
  interface ExtendedSystemsState {
    /** Monotonic high-water mark for machine ids after machines leave. */
    readonly machineIdHighWater?: number;
  }
}

declare module './scheduler/work-orders.ts' {
  interface WorkOrderState {
    readonly chargedDistanceKm?: number;
  }
}

declare module './machinery.ts' {
  interface MachineSpillState {
    /** Implement that carried a release, resolved from the worked order. */
    readonly spreadImplementId?: string;
  }
}

/** Catalog view the machinery system needs for fuel rates. */
export interface MachineryEquipmentView {
  readonly machines: readonly {
    readonly id: string;
    readonly kind: string;
    readonly tier: string;
    readonly fuel_l_per_hour: number | null;
    readonly fuel_l_per_km: number | null;
    readonly working_speed_kph?: number | null;
    readonly fuel_capacity_l: number | null;
    /** Published loader lift rating read by the construct overload wear uplift. */
    readonly ratedLoadT?: number | null;
  }[];
}

/** Structured machinery system options exchanged between machinery system callers. */
export interface MachinerySystemOptions {
  readonly equipment?: MachineryEquipmentView;
  readonly partsLeadTimeSettlementEnabled?: boolean;
  readonly machineWinterisationGateEnabled?: boolean;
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

/** Classifies a sprayer by its catalog `kind` rather than an id substring. */
function isSprayerMachine(
  machine: FarmState['machinery']['machines'][number],
): boolean {
  const row = activeEquipmentView?.machines.find(
    (entry) => entry.id === machine.equipmentId,
  );
  if (row !== undefined) return row.kind === 'sprayer';
  return machine.equipmentId?.includes('sprayer') === true;
}

/** Fallback burn rates (L/h) by equipment kind when the catalog is silent. */const FALLBACK_BURN_L_PER_H: Readonly<Record<string, number>> = {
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
  const plantAvailableFraction =
    soil === undefined
      ? undefined
      : Math.max(0, Math.min(1, plantAvailableWaterFraction(soil)));
  return {
    ...(waterFraction === undefined ? {} : { waterFraction }),
    ...(plantAvailableFraction === undefined
      ? {}
      : { plantAvailableWaterFraction: plantAvailableFraction }),
    ...(temperatureC === undefined || !Number.isFinite(temperatureC)
      ? {}
      : { temperatureC }),
    ...(soil === undefined
      ? {}
      : { trafficabilityReason: soilTrafficabilityReason(soil) }),
    ...(trafficOverride ? { trafficOverride: true } : {}),
  };
}

/** Resolves the working implement of an order, falling back to its power unit. */
function workingMachineId(
  state: FarmState,
  order: WorkOrderState,
  boundMachineId: string | null | undefined,
): string | undefined {
  const sprayerMachineId =
    order.effectData?.kind === 'spray_field'
      ? order.effectData.sprayerMachineId
      : undefined;
  const bound = state.machinery.machines.find(
    (candidate) => candidate.machineId === boundMachineId,
  );
  const candidates = [
    sprayerMachineId,
    order.configuredAttachmentId,
    bound?.attachmentId,
    bound?.configure?.attachmentId,
  ];
  for (const candidate of candidates) {
    if (candidate === undefined || candidate.length === 0) continue;
    const match = state.machinery.machines.find(
      (candidateMachine) =>
        candidateMachine.machineId === candidate ||
        candidateMachine.equipmentId === candidate,
    );
    if (match !== undefined) return match.machineId;
  }
  return boundMachineId ?? undefined;
}

/**
 * Header machine for a harvest order, read from its persisted binding so a
 * separately inventoried header takes wear from the same progressed hours.
 */
function workingHeaderMachineId(
  state: FarmState,
  order: WorkOrderState,
): string | undefined {
  const headerId =
    order.operation !== 'harvest'
      ? undefined
      : order.effectData?.kind === 'harvest_crop'
        ? (order.effectData.headerId ?? order.configuredHeaderId)
        : order.configuredHeaderId;
  if (headerId === undefined || headerId.length === 0) return undefined;
  const match = state.machinery.machines.find(
    (candidate) =>
      candidate.machineId === headerId || candidate.equipmentId === headerId,
  );
  return match?.machineId;
}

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
      next = completeReadyRepairs(next, clock, seed);
      const broken = new Set<string>();
      const structuralBroken = new Set<string>();
      const breakdownNotices: {
        readonly machineId: string;
        readonly readyTick: number;
        readonly repairCents: number;
        readonly workshopJobId: string;
      }[] = [];
      const grounded = new Set<string>();
      const dry = new Set<string>();
      const lowReserve = new Set<string>();
      // A field that freezes after a valid order was created is paused, not worn
      // harder: resolve trafficability at the wear pass; a disclosed trafficOverride continues.
      const frozenPaused = new Set<string>();
      for (const order of next.workOrders) {
        if (
          order.status !== 'active' ||
          order.operation === 'construct' ||
          order.lastProgressTick !== clock.ticks ||
          (order.lastProgressHours ?? 0) <= 0 ||
          order.fieldId.length === 0
        ) {
          continue;
        }
        const override =
          order.trafficOverride === true ||
          (
            order.effectData as
              | { readonly trafficOverride?: boolean }
              | undefined
          )?.trafficOverride === true;
        if (override) continue;
        const field = next.fields.find(
          (candidate) => candidate.id === order.fieldId,
        );
        if (
          field !== undefined &&
          soilTrafficabilityReason(field.soil) === 'frozen'
        ) {
          frozenPaused.add(order.id);
        }
      }
      // Night failure path: a bounded seeded ignition roll for machines that worked this
      // tick, converging with the catalog `fire` path on `applyMachineFireDamage`.
      const fireBurned = rollMachineFireIgnition(next, clock, seed);
      const nextMachines = next.machinery.machines.map((machine) => {
        if (fireBurned.has(machine.machineId)) {
          const fireEventId = nightFireEventId(clock, machine.machineId);
          return applyMachineFireDamage(
            machine,
            machineFireLossPct('medium'),
            clock.ticks,
            fireEventId,
          );
        }
        const operatingOrder = next.workOrders.find((order) => {
          if (frozenPaused.has(order.id)) return false;
          if (order.lastProgressTick !== clock.ticks) return false;
          if ((order.lastProgressHours ?? 0) <= 0) return false;
          const boundId =
            order.status === 'complete' ? order.lastMachineId : order.machineId;
          return (
            boundId === machine.machineId ||
            workingMachineId(next, order, boundId) === machine.machineId ||
            workingHeaderMachineId(next, order) === machine.machineId
          );
        });
        const hours = operatingOrder?.lastProgressHours ?? 0;
        // A machine that crossed the grounding threshold mid-order must stop
        // the order as well as stop wearing itself. Activation alone cannot
        // catch this: the unit was serviceable when the order was bound and
        // lost condition during earlier passes.
        if (machineGrounded(machine)) {
          if (
            operatingOrder !== undefined &&
            hours > 0 &&
            machine.outOfService !== true
          ) {
            grounded.add(operatingOrder.id);
          }
          return machine;
        }
        if (hours <= 0 || machine.outOfService === true) {
          return machine;
        }
        const boundId =
          operatingOrder?.status === 'complete'
            ? operatingOrder.lastMachineId
            : operatingOrder?.machineId;
        const isPowerUnit = boundId === machine.machineId;
        const trafficOverride =
          operatingOrder?.trafficOverride === true ||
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
        // Cold-season wear is carried once, by COLD_WEAR_MULTIPLIER; drop the
        // frozen-ground weather multiplier so the two do not stack into a
        // double-counted 12.8x/19.2x ratio. Mud and trafficOverride still apply.
        const {
          temperatureC: _coldTemp,
          freezing: _coldFlag,
          ...warmWeather
        } = weather;
        const wearWeather: MachineWeatherContext = freezing
          ? { ...warmWeather, freezing: false }
          : weather;
        // Cold start is a gate, not a breakdown roll: a tank machine with summer
        // diesel is refused at the scheduler gate (`COLD_START_REFUSED`) before
        // this wear pass, while a tankless implement carries no fuel decision and
        // settles its residual water-freeze risk here.
        const coldStartRisk =
          machine.fuelTankL !== undefined && machine.fuelTankL > 0
            ? coldStartFailureRisk(machine.winterDiesel === true, freezing)
            : machine.winterExposureEligible === true
              ? sprayerWaterFreezeRisk(freezing)
              : 0;
        const breakdownColdRisk =
          machine.fuelTankL === undefined ? coldStartRisk : 0;
        const inRegime =
          machine.fuelTankL !== undefined ||
          machine.calibrationDays !== undefined;
        // Fuel draw for machines that entered the fuel regime via refuel.
        let burnL = 0;
        let fuelUplift = 0;
        if (
          isPowerUnit &&
          machine.fuelTankL !== undefined &&
          operatingOrder !== undefined
        ) {
          const terrainUplift = terrainFuelUplift(weather);
          // Calibration stamps live on the working implement (planter,
          // sprayer, combine), so resolve the bound working machine exactly
          // as the scheduler cost path does and share the uplift.
          const implementId = workingMachineId(
            next,
            operatingOrder,
            operatingOrder.machineId,
          );
          const implementMachine =
            implementId === undefined || implementId === machine.machineId
              ? undefined
              : next.machinery.machines.find(
                  (candidate) => candidate.machineId === implementId,
                );
          fuelUplift = Math.min(
            1,
            regimeFuelUplift(
              machine,
              operatingOrder.operation,
              clock,
              operatingOrder.effectData,
              implementMachine,
            ) + terrainUplift,
          );
          const roadBurnL = roadHaulBurnL(
            machine,
            options.equipment,
            operatingOrder.operation,
            operatingOrder,
            terrainUplift,
            undefined,
            next,
          );
          const tillageFactor = tillageFuelMultiplierFor(
            next,
            operatingOrder.operation,
            operatingOrder.fieldId ?? null,
          );
          burnL =
            roadBurnL ??
            machineFuelBurnL(
              hours,
              fuelRateLPerHour(machine, options.equipment),
              fuelUplift,
            ) * tillageFactor;
        }
        // Resolve the tank draw before wear. A unit with no fuel left cannot
        // perform the pass, so it must not accrue wear or engine hours on the
        // tick that pauses the order; the order pause is still posted below.
        const fuelDraw =
          machine.fuelTankL === undefined
            ? undefined
            : fuelBurnAgainstReserve(machine.fuelTankL, burnL);
        if (fuelDraw !== undefined) {
          if (fuelDraw.dry) dry.add(machine.machineId);
          if (fuelDraw.lowReserve) lowReserve.add(machine.machineId);
        }
        // Issued PPE discounts breakdown probability through the same hazard as the
        // global injury roll, without a new constant. Headers roll their own curve on the same hours.
        // The bound operator's persisted skill scales the same hazard: a seasoned
        // hand runs the unit more kindly than one barely at the specialty floor.
        const operatorSkill =
          operatingOrder === undefined || operatingOrder.operatorId === null
            ? undefined
            : next.labour?.workers.find(
                (worker) => worker.id === operatingOrder.operatorId,
              )?.skill;
        const skillBreakdown = operatorSkillBreakdownMultiplier(operatorSkill);
        const probability = machineBreakdownProbability(
          (isHeaderMachine(machine)
            ? headerBreakageHazard(machine, hours)
            : breakdownHazard(machine, hours)) *
            ppeHazardFactor(next) *
            skillBreakdown,
          {
            inRegime,
            neglectUplift: inRegime
              ? machineryNeglectUpliftWithLedger(
                  machine,
                  machineryLedgerDebtPoints(next),
                )
              : 0,
            coldRisk: breakdownColdRisk,
            trafficRiskUplift: trafficRiskUplift(weather),
          },
        );
        // Resolve the working implement before wear: the same binding drives the
        // fouling uplift, the structural-break roll and the header exclusion, so
        // a fouled implement and its power unit cannot drift apart.
        const tillageKind =
          operatingOrder !== undefined && operatingOrder.operation === 'till'
            ? operatingOrder.effectData?.kind
            : undefined;
        const implementId =
          operatingOrder === undefined
            ? undefined
            : workingMachineId(next, operatingOrder, boundId);
        // Only a cleanable tillage/planter implement carries residue; a power
        // unit, sprayer or header does not. The `clean_implement` gate's bounded
        // wear share (0..0.1) folds into the multiplier so fouling costs
        // condition at Night even below the work-order refusal threshold.
        const fouledImplement =
          !isPowerUnit &&
          implementId === machine.machineId &&
          (operatingOrder?.operation === 'till' ||
            operatingOrder?.operation === 'plant');
        const foulingUplift = fouledImplement
          ? foulingWearUpliftPct(
              implementFoulingPct(machine, clock.yearIndex, clock.day),
            )
          : 0;
        const wearFactor =
          (freezing ? COLD_WEAR_MULTIPLIER : 0.5) *
          (1 + fuelQualityUpliftPct(machine)) *
          (1 + foulingUplift);
        // Loader construct overload wear: the booked load and the bound
        // attachment's published rating feed the shared wear uplift so a
        // legal-but-heavy lift grinds the machine.
        const constructLoadT =
          operatingOrder?.operation === 'construct'
            ? operatingOrder.actualLoadT
            : undefined;
        const loaderRatedLoadT =
          constructLoadT === undefined
            ? undefined
            : (() => {
                const attachmentId =
                  operatingOrder?.configuredAttachmentId ??
                  machine.attachmentId ??
                  machine.configure?.attachmentId ??
                  machine.equipmentId;
                if (attachmentId === undefined) return undefined;
                const rated = activeEquipmentView?.machines.find(
                  (entry) => entry.id === attachmentId,
                )?.ratedLoadT;
                return rated === null || rated === undefined
                  ? undefined
                  : rated;
              })();
        // A tillage frame carries its own Night structural-break curve, keyed
        // by the implement id so a deep-rip shank failure is not absorbed into
        // the tractor's engine-hour breakdown roll. Headers keep their own
        // cutterbar curve, and the power unit never takes the implement roll.
        const structuralBreak =
          clock.phase === 'night' &&
          (tillageKind === 'till_soil' || tillageKind === 'deep_till') &&
          !isPowerUnit &&
          implementId === machine.machineId &&
          !isHeaderMachine(machine) &&
          uniform(
            seed,
            'machinery',
            clock.day,
            rngPhaseCoordinate(
              clock.yearIndex,
              clock.phase,
              'implement-break',
              machine.machineId,
            ),
            0,
          ) <
            tillageImplementBreakageHazard(
              hours,
              machine.condition,
              tillageKind === 'deep_till',
              weather,
            );
        const brokeDown = rollBreakdown(
          seed,
          clock.day,
          clock.phase,
          machine.machineId,
          probability,
          clock.yearIndex,
        );
        if (structuralBreak || brokeDown) {
          broken.add(machine.machineId);
          if (structuralBreak) structuralBroken.add(machine.machineId);
          const partsInStock = hasSpareParts(next);
          const repairQuote = machineRepairQuote({
            machine,
            conditionGain: BREAKDOWN_REPAIR_CONDITION_GAIN,
            express: false,
            partsInStock,
            peakSeason: isPeakRepairSeason(clock.day),
            vendor: 'dealer',
            breakdown: true,
          });
          // A breakdown can also release a bounded spill. Deterministic and
          // seeded so replay reproduces it; one active spill per machine is
          // enforced by `recordMachineSpill`, and Night settlement consumes it.
          const spillDraw = uniform(
            seed,
            'machinery.spill',
            clock.day,
            rngPhaseCoordinate(
              clock.yearIndex,
              clock.phase,
              'machine-spill',
              machine.machineId,
            ),
            clock.ticks,
          );
          const spillKind: MachineSpillKind = structuralBreak
            ? 'implement_break'
            : spillDraw < 0.5
              ? 'fuel'
              : 'hydraulic';
          const spilled = recordMachineSpill(
            machine,
            spillKind,
            2 + spillDraw * 8,
            clock.ticks,
          );
          const readyTick = readyTickAfterDays(clock.ticks, repairQuote.days);
          const workshopJobId = `WS-${machine.machineId}-${clock.ticks}`;
          const resumeIds = next.workOrders
            .filter((order) => {
              if (order.status !== 'active' && order.status !== 'reserved') {
                return false;
              }
              const boundId =
                order.status === 'complete'
                  ? order.lastMachineId
                  : order.machineId;
              return (
                boundId === machine.machineId ||
                workingMachineId(next, order, boundId) === machine.machineId ||
                workingHeaderMachineId(next, order) === machine.machineId
              );
            })
            .map((order) => order.id);
          breakdownNotices.push({
            machineId: machine.machineId,
            readyTick,
            repairCents: repairQuote.totalCents,
            workshopJobId,
          });
          return {
            ...applyMachineWear(spilled, {
              hours,
              wearFactor,
              weather: wearWeather,
              ...(constructLoadT === undefined
                ? {}
                : { loadT: constructLoadT }),
              ...(loaderRatedLoadT === undefined
                ? {}
                : { ratedLoadT: loaderRatedLoadT }),
            }),
            ...(coldStartRisk > 0
              ? { coldStartRiskPct: coldStartRisk * 100 }
              : {}),
            ...(freezing ? { appliedWearMultiplier: wearFactor } : {}),
            outOfService: true,
            readyTick,
            repairTimeDays: repairQuote.days,
            repairVendor: repairQuote.vendor,
            partsStatus: partsInStock ? 'in_stock' : 'ordered',
            workshopJobId,
            breakdownRepairCents: repairQuote.totalCents,
            repairResumeWorkOrderIds: resumeIds,
            ...(fuelDraw !== undefined && burnL > 0
              ? { fuelTankL: fuelDraw.tankAfterL }
              : {}),
          };
        }
        if (fuelDraw?.dry === true) {
          return {
            ...machine,
            ...(coldStartRisk > 0
              ? { coldStartRiskPct: coldStartRisk * 100 }
              : {}),
            fuelTankL: fuelDraw.tankAfterL,
          };
        }
        let worn = applyMachineWear(machine, {
          hours,
          wearFactor,
          weather: wearWeather,
          ...(constructLoadT === undefined ? {} : { loadT: constructLoadT }),
          ...(loaderRatedLoadT === undefined
            ? {}
            : { ratedLoadT: loaderRatedLoadT }),
        });
        if (coldStartRisk > 0) {
          worn = { ...worn, coldStartRiskPct: coldStartRisk * 100 };
        }
        if (freezing) {
          worn = { ...worn, appliedWearMultiplier: wearFactor };
        }
        if (fuelDraw !== undefined) {
          worn = { ...worn, fuelTankL: fuelDraw.tankAfterL };
        }
        return worn;
      });
      // Refresh the persisted resale mark from the shared age authority so a
      // calendar-aged machine's NAV and auction ceiling do not stay frozen at
      // its acquisition-day mark. Unstamped machines resolve age from engine
      // hours, so only calendar-stamped machines can drift here.
      for (let index = 0; index < nextMachines.length; index += 1) {
        const machine = nextMachines[index];
        if (machine === undefined) continue;
        if (
          machine.acquisitionYearIndex === undefined ||
          machine.acquisitionDay === undefined
        ) {
          continue;
        }
        nextMachines[index] = withRecomputedResale(
          machine,
          machine.condition,
          clock,
        );
      }

      const nextWorkOrders = next.workOrders.map((order) => {
        if (frozenPaused.has(order.id)) {
          return pauseWorkOrder(
            order,
            'operator',
            'frozen_ground',
            clock.day,
            clock.yearIndex,
          );
        }
        if (
          grounded.has(order.id) &&
          (order.status === 'active' || order.status === 'reserved')
        ) {
          return pauseWorkOrder(
            order,
            'operator',
            'machine grounded — service required',
            clock.day,
            clock.yearIndex,
          );
        }
        const workingId = workingMachineId(next, order, order.machineId);
        // Either half of a tractor/implement pair can break; a healthy
        // attachment must not keep a broken power unit working, and vice versa.
        const brokenUnit =
          (order.machineId !== null && broken.has(order.machineId)) ||
          (workingId !== undefined && broken.has(workingId));
        if (
          brokenUnit &&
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
        // A machine that caught fire this tick is out of service until its
        // ready tick; the order pauses exactly like a breakdown.
        const fireUnit =
          (order.machineId !== null && fireBurned.has(order.machineId)) ||
          (workingId !== undefined && fireBurned.has(workingId));
        if (
          fireUnit &&
          (order.status === 'active' || order.status === 'reserved')
        ) {
          return pauseWorkOrder(
            order,
            'operator',
            'machine fire — out of service',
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
      const stampedWorkOrders = nextWorkOrders.map((order) => {
        if (
          order.lastProgressTick !== clock.ticks ||
          (order.lastProgressHours ?? 0) <= 0 ||
          (order.operation !== 'haul' &&
            order.operation !== 'transport_machine')
        ) {
          return order;
        }
        const delta = chargedRoadKm(order);
        if (delta <= 0) return order;
        return {
          ...order,
          chargedDistanceKm:
            Math.round(((order.chargedDistanceKm ?? 0) + delta) * 100) / 100,
        };
      });

      next = {
        ...next,
        machinery: { machines: nextMachines },
        workOrders: stampedWorkOrders,
      };
      for (const orderId of frozenPaused) {
        next = addNoticeOnce(next, {
          id: `NOTICE-FROZEN-GROUND-${clock.yearIndex}-${clock.day}-${orderId}`,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'FROZEN_GROUND',
          message:
            `Work order ${orderId} paused: frozen, non-trafficable ground. ` +
            'Run get_field_status before resuming.',
        });
      }
      for (const orderId of grounded) {
        next = addNoticeOnce(next, {
          id: `NOTICE-GROUNDED-${clock.yearIndex}-${clock.day}-${orderId}`,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'MACHINE_GROUNDED',
          message:
            `Work order ${orderId} paused: its machine is grounded below ` +
            '40 condition. Use repair_machine or schedule_maintenance before resuming.',
        });
      }
      for (const breakdown of breakdownNotices) {
        next = addNoticeOnce(next, {
          id: `NOTICE-BREAKDOWN-${clock.yearIndex}-${clock.day}-${breakdown.machineId}`,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'MACHINE_BREAKDOWN',
          enablingTool: 'repair_machine',
          message:
            `Machine ${breakdown.machineId} broke down; out of service until tick ` +
            `${breakdown.readyTick} (automatic repair quote ${breakdown.repairCents} cents ` +
            `charged to repairs at completion, job ${breakdown.workshopJobId}). ` +
            'Use repair_machine for an immediate paid repair or wait for the workshop.',
        });
      }
      for (const implementId of structuralBroken) {
        next = addNoticeOnce(next, {
          id: `NOTICE-IMPLEMENT-BREAK-${clock.yearIndex}-${clock.day}-${implementId}`,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'IMPLEMENT_STRUCTURAL_BREAK',
          enablingTool: 'repair_machine',
          message:
            `Tillage implement ${implementId} broke a structural member during Night wear; ` +
            'its work order is paused. Use repair_machine before the next pass.',
        });
      }
      next = settleMachineFireLoss(next, clock, fireBurned);
      next = settlePivotFireExposure(next, clock, fireBurned);
      next = applyCalibrationConsequences(next, clock, seed);
      next = applyFuelColdNotice(next, clock, seed);
      next = applyFuelReserveNotices(next, clock, lowReserve);
      // Odometer tracks each tick's field progress, so it must run on every
      // phase, not only Night (daytime work is the bulk of the distance).
      next = applyMachineOdometer(next, clock);
      if (next.clock.phase === 'night') {
        next = applyBulkTankCoolingHours(next, clock, seed);
        next = runScheduledMaintenance(next);
      }
      // T8 lay-up (night pass always on).
      if (clock.phase === 'night') {
        next = applyAutomaticMachineLayUp(next, clock, seed);
        next = applyMachineColdExposure(next, clock, seed);
        next = repossessExpiredLeases(next, clock);
        next = settleMachineSpills(next, clock);
        next = applyYardTankLeak(next, clock);
        next = advanceSensorDriftNight(next, clock);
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
      next = publishCalibrationReadinessAdvisories(next, clock, {
        ...(options.partsLeadTimeSettlementEnabled === undefined
          ? {}
          : {
              partsLeadTimeSettlementEnabled:
                options.partsLeadTimeSettlementEnabled,
            }),
        ...(options.machineWinterisationGateEnabled === undefined
          ? {}
          : {
              machineWinterisationGateEnabled:
                options.machineWinterisationGateEnabled,
            }),
      });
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

/** Catalog fuel rate (L/h) against the active bound equipment view. */
export function machineFuelRateLPerHour(
  machine: FarmState['machinery']['machines'][number],
): number {
  return fuelRateLPerHour(machine, activeEquipmentView);
}

/**
 * Distance-based tank burn for a road haul (catalog `fuel_l_per_km`), or null when the
 * operation belongs on the hours-based field-work basis.
 */
function roadHaulBurnL(
  machine: FarmState['machinery']['machines'][number],
  equipment: MachineryEquipmentView | undefined,
  operation: string,
  order: WorkOrderState | undefined,
  terrainUplift: number,
  effectData?: WorkOrderEffectData,
  state?: FarmState,
): number | null {
  if (operation !== 'haul' && operation !== 'transport_machine') return null;
  const catalog = equipment?.machines.find(
    (item) => item.id === machine.equipmentId,
  );
  const rate = catalog?.fuel_l_per_km;
  // A catalog row with no distance rate (tractors publish a 30 kph travel
  // rating and an hourly burn) still has a road basis: the hourly rate over the
  // published travel speed. Derive the per-km rate from that rating instead of
  // silently dropping the road distance and falling back to field-hour burn.
  const catalogHourly = catalog?.fuel_l_per_hour;
  const catalogSpeed = catalog?.working_speed_kph;
  const roadRateLPerKm =
    typeof rate === 'number' && Number.isFinite(rate) && rate > 0
      ? rate
      : typeof catalogHourly === 'number' &&
          Number.isFinite(catalogHourly) &&
          catalogHourly > 0 &&
          typeof catalogSpeed === 'number' &&
          Number.isFinite(catalogSpeed) &&
          catalogSpeed > 0
        ? catalogHourly / catalogSpeed
        : null;
  if (roadRateLPerKm === null) {
    return null;
  }
  // A haul_grain order carries its own destination and tonnage, so both the
  // road distance and the load count come from the persisted effect rather
  // than the field-geometry plan; the effect on the live order wins, with the
  // caller's copy covering the pre-order/observation seam.
  const persistedEffect = order?.effectData;
  const haulEffect =
    persistedEffect?.kind === 'haul_grain'
      ? persistedEffect
      : effectData?.kind === 'haul_grain'
        ? effectData
        : undefined;
  const dest = haulEffect?.dest ?? 'elevator';
  const haulLot =
    state === undefined || haulEffect === undefined
      ? undefined
      : state.inventory.find((lot) => lot.id === haulEffect.lotId);
  const loads =
    haulEffect === undefined
      ? 1
      : truckLoadsForBushels(
          haulEffect.bushels,
          haulBushelWeightLbForCrop(haulLot?.productId),
        );
  if (loads <= 0) return 0;
  const distanceKm =
    order === undefined || haulEffect !== undefined
      ? haulDistanceKmForDest(dest)
      : chargedRoadKm(order);
  if (distanceKm <= 0) return 0;
  return (
    Math.round(
      distanceKm * roadRateLPerKm * loads * (1 + Math.max(0, terrainUplift)) * 100,
    ) / 100
  );
}

function chargedRoadKm(order: WorkOrderState): number {
  return (
    Math.round(
      (order.totalDistanceKm -
        order.remainingDistanceKm -
        (order.chargedDistanceKm ?? 0)) *
        100,
    ) / 100
  );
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
  readonly effectData?: WorkOrderEffectData | undefined;
}

/**
 * Litres burned by a progressed work order, shared with the machinery tick's tank
 * draw; tankless implements draw from the bound tractor.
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
  const equipment = input.equipment ?? activeEquipmentView;
  const catalogRow = equipment?.machines.find(
    (item) => item.id === machine.equipmentId,
  );
  if (
    catalogRow !== undefined &&
    catalogRow.fuel_capacity_l == null &&
    catalogRow.fuel_l_per_hour == null &&
    machine.fuelTankL === undefined
  ) {
    return 0;
  }
  const terrainUplift = terrainFuelUplift(weather);
  const progressedOrder = state.workOrders.find(
    (candidate) =>
      candidate.machineId === machineId &&
      candidate.operation === operation &&
      candidate.lastProgressTick === clock.ticks &&
      (candidate.lastProgressHours ?? 0) > 0 &&
      (input.effectData === undefined ||
        candidate.effectData?.kind === input.effectData.kind),
  );
  const roadBurnL = roadHaulBurnL(
    machine,
    equipment,
    operation,
    progressedOrder,
    terrainUplift,
    input.effectData,
    state,
  );
  if (roadBurnL !== null) return roadBurnL;
  const implementId =
    progressedOrder === undefined
      ? undefined
      : workingMachineId(state, progressedOrder, progressedOrder.machineId);
  const implementMachine =
    implementId === undefined || implementId === machine.machineId
      ? undefined
      : state.machinery.machines.find(
          (candidate) => candidate.machineId === implementId,
        );
  const uplift = Math.min(
    1,
    regimeFuelUplift(
      machine,
      operation,
      clock,
      input.effectData,
      implementMachine,
    ) + terrainUplift,
  );
  const tillageFactor = tillageFuelMultiplierFor(
    state,
    operation,
    input.fieldId ?? progressedOrder?.fieldId ?? null,
  );
  return (
    machineFuelBurnL(hours, fuelRateLPerHour(machine, equipment), uplift) *
    tillageFactor
  );
}

/**
 * Field tillage strategy multiplier (no-till 0.05x .. conventional 1x) for a
 * `till` pass. Shared by the work-order fuel projection and the physical tank
 * draw so the pre-flight estimate and the tick cannot drift apart.
 */
export function tillageFuelMultiplierFor(
  state: FarmState,
  operation: string,
  fieldId: string | null,
): number {
  if (operation !== 'till' || fieldId === null || fieldId.length === 0) {
    return 1;
  }
  const field = state.fields.find((candidate) => candidate.id === fieldId);
  return field === undefined ? 1 : tillagePolicyFor(field).fuelMultiplier;
}

/**
 * Hours of work the fuel pre-flight must cover before an order may start.
 * Purpose: proves the tank can fund a real first session above the reserve
 * floor without refusing multi-phase orders that refuel between phases.
 */
export const FUEL_PREFLIGHT_SESSION_HOURS = 1;

/**
 * Pre-flight fuel requirement for one order: usable litres above the 5 L
 * reserve versus the fouled first-session burn projection. One helper so
 * activation and the resume surface refuse on the identical threshold.
 */
export function workOrderPreflightFuelL(input: {
  readonly state: FarmState;
  readonly order: WorkOrderState;
  readonly machine: FarmState['machinery']['machines'][number];
  readonly machineId: string;
  readonly foulingPct?: number;
}): { readonly usableL: number; readonly requiredL: number } {
  const usableL = lowFuelReserveObservation(input.machine).usableL;
  const fullOrderHours =
    input.order.areaRateAcH > 0
      ? input.order.acres / input.order.areaRateAcH
      : 1;
  const sessionHours = Math.max(
    0,
    Math.min(fullOrderHours, FUEL_PREFLIGHT_SESSION_HOURS),
  );
  const projectedBurnL = workOrderFuelBurnL({
    state: input.state,
    machineId: input.machineId,
    operation: input.order.operation,
    hours: sessionHours,
    clock: input.state.clock,
    fieldId: input.order.fieldId,
    trafficOverride: input.order.trafficOverride === true,
    effectData: input.order.effectData,
  });
  const requiredL =
    projectedBurnL * (1 + foulingFuelUpliftPct(input.foulingPct ?? 0));
  return { usableL, requiredL };
}

/** Whether the farm holds a spare-parts lot for the dealer queue. */
function hasSpareParts(state: FarmState): boolean {
  return state.inventory.some(
    (lot) => lot.productId === 'spare-parts' && lot.quantity >= 1,
  );
}

/**
 * True when a machine is a catalogue combine (or carries the grain-tank seam
 * a combine alone publishes). Purpose: keeps grain rotor/dockage physics off
 * root lifters that never had a concave. Owner: machinery system; Sync: reads
 * the active catalog view registered by `createMachinerySystem`, and stays
 * neutral for direct engine callers with no catalog registered.
 */
function isCatalogCombine(
  machine: FarmState['machinery']['machines'][number],
): boolean {
  const entry = activeEquipmentView?.machines.find(
    (item) => item.id === machine.equipmentId,
  );
  if (entry === undefined) return machine.grainTankCapacityBu !== undefined;
  return entry.kind === 'combine' || machine.grainTankCapacityBu !== undefined;
}

/** Published cap on the extra draft burn a validated deep-rip setting can add. */
const DEEP_TILL_FUEL_UPLIFT_MAX_PCT = 0.15;

/** Draft fuel uplift from a validated deep-rip pass; legacy and shallow passes stay zero. */
function deepTillFuelUpliftPct(
  effectData: WorkOrderEffectData | undefined,
): number {
  if (effectData?.kind !== 'deep_till') return 0;
  const depthCm = effectData.workingDepthCm;
  const spacingCm = effectData.shankSpacingCm;
  if (!Number.isFinite(depthCm) || !Number.isFinite(spacingCm)) return 0;
  const deepReach = Math.max(0, Math.min(1, (depthCm - 25) / 20));
  const spacingFactor = Math.max(
    0.5,
    Math.min(
      1.5,
      TILL_SETTINGS_DEFAULTS.shankSpacingCm / Math.max(1, spacingCm),
    ),
  );
  return (
    Math.round(
      Math.min(
        DEEP_TILL_FUEL_UPLIFT_MAX_PCT,
        deepReach * spacingFactor * DEEP_TILL_FUEL_UPLIFT_MAX_PCT,
      ) * 10_000,
    ) / 10_000
  );
}

/** Combined calibration fuel uplift for an active order's operation. */
function regimeFuelUplift(
  machine: FarmState['machinery']['machines'][number],
  operation: string,
  clock: SimClock,
  effectData?: WorkOrderEffectData,
  implement?: FarmState['machinery']['machines'][number],
): number {
  const now = dayOrdinal(clock.yearIndex, clock.day);
  // Planter, sprayer and combine calibration stamps live on the implement,
  // not the power unit: read the bound working machine when one exists and
  // fall back to the power unit only when no implement is bound.
  const stampFor = (kind: CalibrationKind): number | undefined =>
    implement?.calibrationDays?.[kind] ?? machine.calibrationDays?.[kind];
  const overdue = (kind: CalibrationKind): boolean =>
    calibrationOverdue(kind, stampFor(kind), now);
  const calibration = calibrationFuelUpliftPct({
    planterOverdue: operation === 'plant' && overdue('planter'),
    sprayerOverdue: operation === 'spray' && overdue('sprayer'),
    combineOverdue:
      operation === 'harvest' &&
      isCatalogCombine(machine) &&
      overdue('combine'),
    tyresOverdue: overdue('tyres'),
    cultivatorDepthOverdue: operation === 'till' && overdue('cultivator_depth'),
  });
  // Configured weight pulls harder: option/ballast mass moves fuel burn
  // through the same draw (planting compaction shape reused, not forked).
  // A mounted header is extra load too (CH-06).
  const headerMounted =
    operation === 'harvest' &&
    ((effectData as { readonly headerId?: string } | undefined)?.headerId !==
      undefined ||
      machine.headerId !== undefined ||
      machine.configure?.headerId !== undefined);
  // A bound implement's stamped weight (e.g. a no-till coulter on the planter)
  // is the working load and wins over the power unit's own configure.
  const implementWeightKg =
    implement?.configure?.implementWeightKg ??
    machine.configure?.implementWeightKg;
  const weight = machineWeightFuelUpliftPct({
    ...(implementWeightKg !== undefined
      ? { implementWeightKg }
      : {}),
    ...(machine.configure?.ballastKg !== undefined
      ? { ballastKg: machine.configure.ballastKg }
      : {}),
    ...(headerMounted ? { headerMounted: true } : {}),
  });
  const quality = fuelQualityUpliftPct(machine);
  return (
    Math.round(
      Math.min(
        1,
        calibration + weight + quality + deepTillFuelUpliftPct(effectData),
      ) * 10_000,
    ) / 10_000
  );
}

/**
 * Whether a retained operator can take its paused order back after downtime.
 * Mirrors the repair tool's own availability gate; an unavailable hand leaves
 * the order paused for the scheduler's normal dispatch instead of resuming it.
 */
export function operatorCanResumeRepair(
  state: FarmState,
  operatorId: string,
): boolean {
  if (operatorId === 'W-owner') {
    return (state.extendedSystems?.wellbeing?.fatigue ?? 0) < 90;
  }
  const worker = state.labour?.workers.find(
    (candidate) => candidate.id === operatorId,
  );
  return (
    worker !== undefined &&
    worker.employed &&
    worker.injury === undefined &&
    worker.illness === undefined &&
    worker.fatigue < 90
  );
}

/**
 * Returns machines whose repair downtime elapsed back to service. The persisted
 * resume-on-repair ids are re-validated through the shared resume decision
 * once each, then cleared in the same write: only a decision that says
 * `resume` rebinds the order, `cancel` settles through `applyResumeCancel`,
 * and `hold` leaves it paused for the scheduler's recovery loop.
 */
function completeReadyRepairs(
  state: FarmState,
  clock: SimClock,
  seed: string,
): FarmState {
  let changed = false;
  let ledger = state.ledger;
  let chargedCents = 0;
  const resumeIds = new Set<string>();
  const machines = state.machinery.machines.map((machine) => {
    if (
      machine.outOfService !== true ||
      machine.readyTick === undefined ||
      machine.readyTick > clock.ticks
    ) {
      return machine;
    }
    // Shop jobs return to service when `manage_shop action=complete` (or
    // cancel) runs; the generic ready-tick pass must not end their downtime
    // early while the job record is still open.
    if (machine.workshopJobId?.startsWith('JOB-') === true) {
      return machine;
    }
    changed = true;
    for (const id of machine.repairResumeWorkOrderIds ?? []) {
      resumeIds.add(id);
    }
    const jobId = machine.workshopJobId;
    const breakdownRepairCents = machine.breakdownRepairCents ?? 0;
    if (breakdownRepairCents > 0 && jobId !== undefined) {
      const settlement = postOnceKeyedLedgerEntry(
        ledger,
        clock,
        `Breakdown repair ${machine.machineId} (automatic)`,
        [
          {
            accountId: 'repairs',
            direction: 'debit',
            amountCents: breakdownRepairCents,
          },
          {
            accountId: 'cash',
            direction: 'credit',
            amountCents: breakdownRepairCents,
          },
        ],
        repairLedgerOnceKey(machine.machineId, jobId),
      );
      if (settlement.posted) {
        ledger = settlement.ledger;
        chargedCents += breakdownRepairCents;
      }
    }
    const {
      readyTick: _ready,
      partsStatus: _parts,
      workshopJobId: _job,
      expressRequested: _express,
      repairTimeDays: _repairDays,
      repairVendor: _repairVendor,
      repairResumeWorkOrderIds: _resume,
      breakdownRepairCents: _breakdownCents,
      ...rest
    } = machine;
    // The quoted breakdown repair restores the condition gain it was priced
    // for, so returning to service at readyTick is a real repair rather than a
    // free downtime (F-08).
    const returned =
      breakdownRepairCents > 0
        ? repairMachine(rest, BREAKDOWN_REPAIR_CONDITION_GAIN, 0).machine
        : rest;
    return { ...returned, outOfService: false };
  });
  if (!changed) return state;
  const baseState: FarmState = {
    ...state,
    ledger,
    ...(chargedCents > 0
      ? {
          finance: {
            ...state.finance,
            cashCents: accountBalanceCents(ledger, 'cash'),
          },
        }
      : {}),
    machinery: { machines },
  };
  const resumed: string[] = [];
  let next = baseState;
  for (const orderId of resumeIds) {
    const order = next.workOrders.find((candidate) => candidate.id === orderId);
    if (order === undefined || !isPaused(order)) continue;
    const field = next.fields.find(
      (candidate) => candidate.id === order.fieldId,
    );
    const decision = autoResumeDecision(order, {
      currentDay: clock.day,
      currentYearIndex: clock.yearIndex,
      windowOpen: resumeWindowOpen(order, clock.day, clock.yearIndex),
      operatorAvailable:
        order.operatorId !== null &&
        operatorCanResumeRepair(next, order.operatorId),
      allowOperatorResume: true,
      ...(field === undefined ? {} : { field }),
      observed: observedConditionsForOrder(next, order, clock, seed),
      workWindow: workWindowGateForOrder(
        next,
        order.operation,
        field?.trafficable !== false,
        {
          activeEvents: next.events,
          completedTick: clock.ticks,
        },
      ),
    });
    if (decision.action === 'cancel') {
      next = applyResumeCancel(
        next,
        order,
        decision.reason,
        clock,
        decision.sunkCostCents,
      );
      continue;
    }
    if (decision.action !== 'resume') continue;
    if (order.status !== 'paused_operator') continue;
    if (order.machineId === null || order.operatorId === null) continue;
    if (!operatorCanResumeRepair(next, order.operatorId)) continue;
    resumed.push(order.id);
    next = {
      ...next,
      workOrders: next.workOrders.map((candidate) =>
        candidate.id === order.id
          ? resumeWorkOrder(order, order.operatorId as string, clock.ticks)
          : candidate,
      ),
    };
  }
  return {
    ...next,
    notices: [
      ...next.notices,
      {
        id: uniqueNoticeId(
          `NOTICE-REPAIR-COMPLETED-${clock.yearIndex}-${clock.day}`,
          next.notices,
        ),
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: state.clock.phase,
        code: 'REPAIR_COMPLETED',
        enablingTool: 'get_machinery_status',
        message:
          `${chargedCents > 0 ? `Automatic breakdown repair charged ${chargedCents} cents to repairs; ` : ''}` +
          (resumed.length === 0
            ? 'Scheduled repair downtime elapsed; machines returned to service'
            : `Scheduled repair downtime elapsed; machines returned to service and resumed persisted work orders: ${resumed.join(', ')}`),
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
    // A diesel delivery settles into the persisted `fuel_tank` structure. If the
    // tank has been sold/removed, defer the order instead of minting a lot that
    // references a missing storage structure (which trips the state invariant).
    if (
      order.productId === 'diesel' &&
      !next.structures.some((structure) => structure.id === 'fuel_tank')
    ) {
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
          ...(order.productId === 'diesel'
            ? {
                storageStructureId: 'fuel_tank',
                fuelGrade: 'summer' as const,
              }
            : {}),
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
export function applyCalibrationConsequences(
  state: FarmState,
  clock: SimClock,
  seed: string,
): FarmState {
  void seed;
  const now = dayOrdinal(clock.yearIndex, clock.day);
  let next = state;
  const efficacyStamps = new Map<
    string,
    { overapplyPct: number; overlapPct: number }
  >();
  for (const order of next.workOrders) {
    if (
      order.lastProgressTick !== clock.ticks ||
      (order.lastProgressHours ?? 0) <= 0 ||
      (order.status !== 'active' && order.status !== 'complete')
    ) {
      continue;
    }
    const boundMachineId =
      order.status === 'complete' ? order.lastMachineId : order.machineId;
    if (boundMachineId === null || boundMachineId === undefined) continue;
    const workingId = workingMachineId(next, order, boundMachineId);
    if (workingId === undefined) continue;
    const machine = next.machinery.machines.find(
      (candidate) => candidate.machineId === workingId,
    );
    if (
      machine === undefined ||
      (machine.calibrationDays === undefined &&
        order.operation !== 'plant' &&
        order.operation !== 'till' &&
        order.operation !== 'mulch' &&
        order.operation !== 'spray' &&
        order.operation !== 'bale_forage' &&
        order.operation !== 'bale_straw')
    ) {
      // A never-calibrated planter or tillage machine is overdue by construction: a missing
      // stamp reads as never calibrated, and till's tyre/depth uplift applies without one.
      continue;
    }
    const overdue = (kind: CalibrationKind): boolean =>
      calibrationOverdue(kind, machine.calibrationDays?.[kind], now);
    if (
      order.operation === 'spray' &&
      order.effectData?.kind === 'spray_field'
    ) {
      const uncalibrated = overdue('sprayer');
      const rtkInstalled =
        machine.configure?.installedOptions?.includes('guidance_rtk_kit') ===
        true;
      // Guidance strength, not kit presence alone, sets the overlap waste: a
      // fresh RTK kit eliminates it, an overdue sprayer calibration lapses the
      // signal and recovers only half the benefit, and an unguided sprayer
      // keeps the published 7.5% waste.
      const lastSprayerCalibration = machine.calibrationDays?.['sprayer'];
      const rtkLapsedDays =
        machine.rtkLapsedDays ??
        (lastSprayerCalibration === undefined
          ? now
          : Math.max(
              0,
              now - lastSprayerCalibration - CALIBRATION_INTERVAL_DAYS.sprayer,
            ));
      const overlap = sprayerOverlapWastePct({ rtkInstalled, rtkLapsedDays });
      const errorPct = uncalibrated ? sprayerOverapplyPct(true) : 0;
      if (uncalibrated || overlap > 0) {
        efficacyStamps.set(order.id, {
          overapplyPct: errorPct,
          overlapPct: overlap,
        });
      }
      // Over-application is physically applied and consumed from inventory at
      // completion; only the overlap wasted outside the swath is priced here
      // so the same litres are never charged twice.
      const wastedL =
        (order.lastProgressHours ?? 0) *
        order.areaRateAcH *
        order.effectData.rateLPerAcre *
        overlap;
      const unitCents = unitValueCents(next, order.effectData.productId, 'L');
      const noticeId = `NOTICE-SPRAY-CALIBRATION-${clock.yearIndex}-${clock.day}-${order.id}`;
      const alreadyPosted = next.notices.some(
        (notice) => notice.id === noticeId,
      );
      if (uncalibrated && wastedL > 0 && unitCents !== null && !alreadyPosted) {
        const wasteCents = Math.max(1, Math.round(wastedL * unitCents));
        next = applyEffects(next, [
          {
            type: 'post',
            memo: `Sprayer overlap waste (${order.id})`,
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
      if (uncalibrated) {
        next = addNoticeOnce(next, {
          id: noticeId,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'SPRAYER_UNCALIBRATED',
          message:
            `Uncalibrated sprayer over-applies by ${(errorPct * 100).toFixed(0)}% ` +
            `with ${(overlap * 100).toFixed(1)}% overlap waste`,
        });
      }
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
          `error; uneven-emergence penalty ${(unevenEmergencePenaltyPct(errorPct) * 100).toFixed(2)}%` +
          ` — run calibrate_equipment {kind:'planter'} to restore the stand`,
      });
    }
    if (
      order.operation === 'irrigate_run' &&
      order.effectData?.kind === 'irrigate_field' &&
      overdue('irrigation')
    ) {
      const fieldIndex = next.fields.findIndex(
        (field) => field.id === order.fieldId,
      );
      const field = next.fields[fieldIndex];
      if (field !== undefined) {
        const current = field.pivotUniformityPct ?? 95;
        const reduced = Math.max(60, current - 10);
        if (reduced < current) {
          const fields = [...next.fields];
          fields[fieldIndex] = { ...field, pivotUniformityPct: reduced };
          next = { ...next, fields };
        }
        next = addNoticeOnce(next, {
          id: `NOTICE-IRRIGATION-CALIBRATION-${clock.yearIndex}-${clock.day}-${order.id}`,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'IRRIGATION_UNCALIBRATED',
          message:
            `Stale irrigation calibration lowers pivot uniformity to ${reduced}% ` +
            '(recalibrate_equipment with kind irrigation)',
        });
      }
    }
    if (order.operation === 'till' && overdue('cultivator_depth')) {
      next = addNoticeOnce(next, {
        id: `NOTICE-CULTIVATOR-DEPTH-CALIBRATION-${clock.yearIndex}-${clock.day}-${order.id}`,
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: 'CULTIVATOR_DEPTH_UNCALIBRATED',
        message:
          'Stale cultivator depth gauge adds draft/fuel burn and coarsens the seedbed; calibrate_equipment with kind cultivator_depth',
      });
    }
    if (order.operation === 'mow_forage' && overdue('mower')) {
      const qualityLossPct = mowerCutQualityLossPct(machine.mowerSettings);
      const currentForage = next.extendedSystems?.forage;
      const windrowIndex =
        currentForage?.fields.findIndex(
          (field) =>
            field.fieldId === order.fieldId && field.status !== 'baled',
        ) ?? -1;
      const windrow =
        windrowIndex >= 0 ? currentForage?.fields[windrowIndex] : undefined;
      if (
        currentForage !== undefined &&
        windrow !== undefined &&
        qualityLossPct > 0
      ) {
        const fields = [...currentForage.fields];
        fields[windrowIndex] = {
          ...windrow,
          qualityPct: Math.max(0, windrow.qualityPct - qualityLossPct),
        };
        next = {
          ...next,
          extendedSystems: {
            ...next.extendedSystems,
            forage: { ...currentForage, fields },
          },
        };
      }
      next = addNoticeOnce(next, {
        id: `NOTICE-MOWER-CALIBRATION-${clock.yearIndex}-${clock.day}-${order.id}`,
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: 'MOWER_UNCALIBRATED',
        message:
          `Uncalibrated mower took ${qualityLossPct.toFixed(1)}% forage quality ` +
          'from out-of-tolerance cutting height/conditioner setup; calibrate_equipment with kind mower',
      });
    }
    if (order.operation === 'mulch' && overdue('mulcher')) {
      // The mulcher calibration debit is the bounded residue-incorporation
      // loss published by `mulcherCalibrationLossPct`: an overdue setting
      // leaves more residue on the surface (MULCHER-M-01).
      const lossPct = mulcherCalibrationLossPct(true);
      const fieldIndex = next.fields.findIndex(
        (field) => field.id === order.fieldId,
      );
      const field = next.fields[fieldIndex];
      if (field !== undefined && lossPct > 0) {
        const fields = [...next.fields];
        fields[fieldIndex] = {
          ...field,
          residueKgHa: (field.residueKgHa ?? 0) * (1 - lossPct / 100),
        };
        next = { ...next, fields };
      }
      next = addNoticeOnce(next, {
        id: `NOTICE-MULCHER-CALIBRATION-${clock.yearIndex}-${clock.day}-${order.id}`,
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: 'MULCHER_UNCALIBRATED',
        message:
          `Uncalibrated mulcher left ${lossPct.toFixed(1)}% more residue on the ` +
          'surface than a calibrated pass; calibrate_equipment with kind mulcher',
      });
    }
    if (
      (order.operation === 'bale_forage' || order.operation === 'bale_straw') &&
      overdue('baler')
    ) {
      // One quality authority: `applyForageWorkOrderCompletion` applies the
      // baler-calibration loss once at bale settlement (`balerCalibrationLossPct`).
      // This Night pass only discloses the overdue routine; it must not debit a
      // second time (the old lot lookup targeted a non-existent `L-<order.id>`
      // id and never matched).
      const lossPct = balerCalibrationLossPct(true);
      next = addNoticeOnce(next, {
        id: `NOTICE-BALER-CALIBRATION-${clock.yearIndex}-${clock.day}-${order.id}`,
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: 'BALER_UNCALIBRATED',
        message:
          `Uncalibrated baler docked bale quality by ${lossPct.toFixed(1)}% at ` +
          'settlement from an overdue pickup/density setting; calibrate_equipment with kind baler',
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
  // Parlor calibration advisory: the parlor is not work-order machine, so its
  // overdue vacuum/liner stamp is settled here through the same shared
  // consequence the collect path applies (SCC +120, components ×0.9).
  for (const machine of next.machinery.machines) {
    if (machine.equipmentId !== 'milking_parlor') continue;
    if (!parlorCalibrationOverdue(machine, now)) continue;
    const consequence = applyParlorCalibrationConsequence({
      overdue: true,
      scc: 0,
    });
    next = addNoticeOnce(next, {
      id: `NOTICE-PARLOR-CALIBRATION-NIGHT-${clock.yearIndex}-${clock.day}-${machine.machineId}`,
      day: clock.day,
      yearIndex: clock.yearIndex,
      phase: clock.phase,
      code: 'PARLOR_UNCALIBRATED',
      message:
        `Parlor calibration overdue: SCC +${consequence.scc} and component multiplier ` +
        `${consequence.multiplier} at collect; calibrate_equipment {kind:'milking_parlor'}`,
    });
  }
  if (efficacyStamps.size > 0) {
    next = {
      ...next,
      workOrders: next.workOrders.map((order) => {
        const stamp = efficacyStamps.get(order.id);
        if (stamp === undefined || order.effectData?.kind !== 'spray_field') {
          return order;
        }
        return {
          ...order,
          effectData: { ...order.effectData, ...stamp },
        };
      }),
    };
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
 * Night-tick lease expiry. Purpose: a leased machine is never owned, so once
 * its stored expiry ordinal has elapsed the lessor takes it back and it must
 * leave the fleet (no sale/auction proceeds, no NAV asset). Owner: machinery
 * system; the lease handler is the only writer of the expiry seam. Sync: the
 * ordinal comparison must use `dayOrdinal` so expiry survives year rollover.
 */
function repossessExpiredLeases(state: FarmState, clock: SimClock): FarmState {
  const returned = returnExpiredLeasedMachines(state, clock);
  if (returned.expiredMachineIds.length === 0) return state;
  return {
    ...returned.state,
    notices: [
      ...state.notices,
      ...returned.expiredMachineIds.map((machineId) => ({
        id: uniqueNoticeId(
          `NOTICE-LEASE-EXPIRED-${clock.yearIndex}-${clock.day}-${machineId}`,
          state.notices,
        ),
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: 'LEASE_EXPIRED',
        message: `Leased machine ${machineId} returned at expiry`,
      })),
    ],
  };
}

/**
 * Deterministic Night-fire event id for one machine. Purpose: the ignition
 * callers (Night roll here, catalog event in the events system) stamp the
 * same id shape so the once-only ledger loss and the repair path agree on
 * which fire damaged the machine. Owner: machinery system.
 */
export function nightFireEventId(
  clock: Pick<SimClock, 'yearIndex' | 'day'>,
  machineId: string,
): string {
  return `EV-FIRE-NIGHT-${clock.yearIndex}-${clock.day}-${machineId}`;
}

/** Annual spontaneous machine-fire rate (per machine-year) for the Night roll. */
export const MACHINE_NIGHT_FIRE_ANNUAL_PROBABILITY = 0.02;

/**
 * Bounded seeded Night ignition roll over machines that worked this tick, on a
 * dedicated `machine-fire` coordinate; laid-up and out-of-service machines never ignite.
 */
function rollMachineFireIgnition(
  state: FarmState,
  clock: SimClock,
  seed: string,
): Set<string> {
  const burned = new Set<string>();
  if (clock.phase !== 'night') return burned;
  // The roll runs once per Night, so the annual rate is converted over the
  // 365 nightly opportunities, not the 1,460 phase ticks.
  const tickProbability =
    1 - (1 - MACHINE_NIGHT_FIRE_ANNUAL_PROBABILITY) ** (1 / DAYS_PER_CROP_YEAR);
  if (tickProbability <= 0) return burned;
  for (const machine of state.machinery.machines) {
    if (machine.outOfService === true || machine.laidUp === true) continue;
    const worked = state.workOrders.some(
      (order) =>
        order.lastProgressTick === clock.ticks &&
        (order.lastProgressHours ?? 0) > 0 &&
        (order.machineId === machine.machineId ||
          workingMachineId(state, order, order.machineId) ===
            machine.machineId ||
          workingHeaderMachineId(state, order) === machine.machineId),
    );
    if (!worked) continue;
    const draw = uniform(
      seed,
      'events',
      clock.day,
      rngPhaseCoordinate(
        clock.yearIndex,
        clock.phase,
        'machine-fire',
        machine.machineId,
      ),
      0,
    );
    if (draw < tickProbability) burned.add(machine.machineId);
  }
  return burned;
}

/** Cap on one Night structural-break chance for a worked tillage implement. */
export const TILLAGE_IMPLEMENT_BREAKAGE_MAX_PROBABILITY = 0.12;

/**
 * Bounded Night structural-break hazard for a worked tillage implement, keyed by
 * implement id so a broken frame is not absorbed into the power-unit hazard.
 */
export function tillageImplementBreakageHazard(
  workedHours: number,
  conditionPct: number,
  deepPass: boolean,
  weather?: MachineWeatherContext,
): number {
  const hours = Number.isFinite(workedHours)
    ? Math.max(0, Math.min(12, workedHours))
    : 0;
  const condition = Number.isFinite(conditionPct)
    ? Math.max(0, Math.min(100, conditionPct))
    : 100;
  if (hours <= 0 || condition <= 0) return 0;
  const wear = (100 - condition) / 100;
  const weatherFactor = Math.max(1, weatherWearMultiplier(weather));
  const raw =
    (hours / 8) * (0.005 + wear * 0.05) * (deepPass ? 1.5 : 1) * weatherFactor;
  return (
    Math.round(
      Math.max(0, Math.min(TILLAGE_IMPLEMENT_BREAKAGE_MAX_PROBABILITY, raw)) *
        10_000,
    ) / 10_000
  );
}

/**
 * Settles the once-only Night-fire cash loss and observation. Purpose: the
 * cash charge posts exactly once per fire (the `onceKey` survives replay
 * and reflection re-runs) while the condition write-down already couples to
 * NAV through the resale basis. Owner: machinery system. Sync: loss equals
 * the resale write-down, integer cents, `losses` debit against cash.
 */
function settleMachineFireLoss(
  state: FarmState,
  clock: SimClock,
  burned: ReadonlySet<string>,
): FarmState {
  if (burned.size === 0) return state;
  let ledger = state.ledger;
  let cashCents = state.finance.cashCents;
  const machines = state.machinery.machines;
  let notices = state.notices;
  for (const machineId of burned) {
    const before = state.machinery.machines.find(
      (candidate) => candidate.machineId === machineId,
    );
    const after = machines.find(
      (candidate) => candidate.machineId === machineId,
    );
    if (before === undefined || after === undefined) continue;
    const fireEventId = nightFireEventId(clock, machineId);
    const lossCents = Math.max(
      1,
      Math.round(Math.max(0, before.resaleValueCents - after.resaleValueCents)),
    );
    const onceKey = `machine-fire-loss:${fireEventId}`;
    if (!ledger.postings.some((posting) => posting.onceKey === onceKey)) {
      ledger = postLedgerEntry(
        ledger,
        clock,
        `Machine fire loss: ${machineId} (${fireEventId})`,
        [
          { accountId: 'losses', direction: 'debit', amountCents: lossCents },
          { accountId: 'cash', direction: 'credit', amountCents: lossCents },
        ],
        onceKey,
      );
      cashCents = accountBalanceCents(ledger, 'cash');
    }
    const notice = {
      id: `NOTICE-${MACHINE_FIRE_OBSERVATION_CODE}-${clock.yearIndex}-${clock.day}-${machineId}`,
      day: clock.day,
      yearIndex: clock.yearIndex,
      phase: clock.phase,
      code: MACHINE_FIRE_OBSERVATION_CODE,
      message:
        `Machine ${machineId} caught fire: condition ${before.condition} -> ` +
        `${after.condition}, out of service until tick ${after.readyTick ?? '?'}. ` +
        `Use repair_machine after the ready tick; fire-service loss ${lossCents}c posted once.`,
    } as const;
    if (!notices.some((candidate) => candidate.id === notice.id)) {
      notices = [...notices, notice];
    }
  }
  return {
    ...state,
    ledger,
    finance: { ...state.finance, cashCents },
    machinery: { machines },
    notices,
  };
}

/** Provisional pivot-fire crop loss share (estimate/low). */
const PIVOT_FIRE_CROP_LOSS_SHARE = 0.15;
/** Provisional adjacent-structure condition loss in points (estimate/low). */
export const PIVOT_FIRE_CONDITION_POINTS = 6;
/** Provisional operator-exposure fatigue points (estimate/low). */
const PIVOT_FIRE_FATIGUE_POINTS = 20;
/** Provisional liability cents per exposed subject (estimate/low, integer cents). */
const PIVOT_FIRE_LIABILITY_CENTS_PER_SUBJECT = 400;

/**
 * Night fire-exposure writer for a pivot burned as a machine. Purpose: the
 * fire already write-downs the machine; adjacent crop, structure and operator
 * losses settle here with one once-keyed liability posting and one observation.
 * Owner: machinery system. Sync: the pivot identity comes from the persisted
 * machine row and its most recent field order, never from a caller label.
 */
export function settlePivotFireExposure(
  state: FarmState,
  clock: SimClock,
  burned: ReadonlySet<string>,
): FarmState {
  if (clock.phase !== 'night' || burned.size === 0) return state;
  let ledger = state.ledger;
  let cashCents = state.finance.cashCents;
  let notices = state.notices;
  let fields = state.fields;
  let structures = state.structures;
  let labour = state.labour;
  let changed = false;
  for (const machineId of burned) {
    const machine = state.machinery.machines.find(
      (candidate) => candidate.machineId === machineId,
    );
    if (machine === undefined || machine.equipmentId !== 'irrigation_pivot') {
      continue;
    }
    const eventId = nightFireEventId(clock, machineId);
    const onceKey = `pivot-fire-exposure:${eventId}`;
    if (ledger.postings.some((posting) => posting.onceKey === onceKey)) {
      continue;
    }
    const order = [...state.workOrders]
      .reverse()
      .find(
        (candidate) =>
          (candidate.machineId === machineId ||
            workingMachineId(state, candidate, candidate.machineId) ===
              machineId) &&
          candidate.fieldId.length > 0,
      );
    let exposedSubjects = 0;
    if (order !== undefined) {
      const fieldIndex = fields.findIndex(
        (candidate) => candidate.id === order.fieldId,
      );
      const field = fields[fieldIndex];
      const stand = field?.cropStand;
      if (
        field !== undefined &&
        stand !== undefined &&
        typeof stand.biologicalYieldPerAcre === 'number' &&
        Number.isFinite(stand.biologicalYieldPerAcre)
      ) {
        const kept =
          Math.max(
            0,
            Math.round(
              stand.biologicalYieldPerAcre *
                (1 - PIVOT_FIRE_CROP_LOSS_SHARE) *
                100,
            ),
          ) / 100;
        const nextFields = [...fields];
        nextFields[fieldIndex] = {
          ...field,
          cropStand: { ...stand, biologicalYieldPerAcre: kept },
        };
        fields = nextFields;
        exposedSubjects += 1;
      }
      const operatorId = order.operatorId;
      if (
        operatorId !== null &&
        operatorId !== undefined &&
        labour !== undefined
      ) {
        const workerIndex = labour.workers.findIndex(
          (candidate) => candidate.id === operatorId,
        );
        const worker = labour.workers[workerIndex];
        if (workerIndex >= 0 && worker !== undefined) {
          labour = {
            ...labour,
            workers: labour.workers.map((candidate, index) =>
              index === workerIndex
                ? {
                    ...candidate,
                    fatigue: Math.min(
                      100,
                      candidate.fatigue + PIVOT_FIRE_FATIGUE_POINTS,
                    ),
                  }
                : candidate,
            ),
          };
          exposedSubjects += 1;
        }
      }
    }
    if (
      structures.some(
        (structure) =>
          structure.id === 'machine_shed' || structure.id === 'fuel_tank',
      )
    ) {
      structures = structures.map((structure) =>
        structure.id === 'machine_shed' || structure.id === 'fuel_tank'
          ? applyStructureConditionWrite(
              structure,
              structure.condition - PIVOT_FIRE_CONDITION_POINTS,
            )
          : structure,
      );
      exposedSubjects += 1;
    }
    const liabilityCents =
      exposedSubjects * PIVOT_FIRE_LIABILITY_CENTS_PER_SUBJECT;
    if (
      liabilityCents > 0 &&
      !ledger.postings.some((posting) => posting.onceKey === onceKey)
    ) {
      ledger = postLedgerEntry(
        ledger,
        clock,
        `Pivot fire exposure: ${machineId} (${eventId})`,
        [
          {
            accountId: 'losses',
            direction: 'debit',
            amountCents: liabilityCents,
          },
          {
            accountId: 'cash',
            direction: 'credit',
            amountCents: liabilityCents,
          },
        ],
        onceKey,
      );
      cashCents = accountBalanceCents(ledger, 'cash');
    }
    const noticeId = `NOTICE-PIVOT-FIRE-EXPOSURE-${eventId}`;
    if (!notices.some((candidate) => candidate.id === noticeId)) {
      notices = [
        ...notices,
        {
          id: noticeId,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'PIVOT_FIRE_EXPOSURE',
          enablingTool: 'get_machinery_status',
          message:
            `Pivot ${machineId} fire exposed ${exposedSubjects} adjacent subject(s): ` +
            'standing crop, nearby structures and the bound operator; ' +
            `${liabilityCents}c liability posted once. Inspect and repair before irrigating.`,
        },
      ];
    }
    changed = true;
  }
  if (!changed) return state;
  return {
    ...state,
    ledger,
    finance: { ...state.finance, cashCents },
    fields,
    structures,
    ...(labour === undefined ? {} : { labour }),
    notices,
  };
}

/**
 * Night settlement for machine spills. The release is stamped with its spread
 * context, the registered alert/violation codes are posted once, and both
 * published money legs settle once each: crew+absorbent containment
 * (`MACHINE_SPILL_CONTAIN_COST_CENTS`) and disposal+reporting cleanup
 * (`machineSpillCleanupQuoteCents`). A replay that already carries either
 * once-key converges the machine stamp without charging twice; only the
 * `cleanMachineSpill` stamp closes the release.
 */
function settleMachineSpills(state: FarmState, clock: SimClock): FarmState {
  let ledger = state.ledger;
  let cashCents = state.finance.cashCents;
  let notices = state.notices;
  const machines = state.machinery.machines.map((machine) => {
    const spill = machine.spill;
    if (spill === undefined || spill.cleaned) return machine;
    let stamped = machine;
    if (
      stamped.spill?.spreadFieldId === undefined ||
      stamped.spill?.spreadImplementId === undefined
    ) {
      const recent = [...state.workOrders]
        .reverse()
        .find(
          (order) =>
            (order.machineId === machine.machineId ||
              workingMachineId(state, order, order.machineId) ===
                machine.machineId) &&
            order.fieldId.length > 0,
        );
      const operatorExposed =
        recent?.operatorId !== undefined && recent.operatorId !== null;
      const workedImplement =
        recent === undefined
          ? undefined
          : workingMachineId(state, recent, recent.machineId);
      const spreadImplementId =
        workedImplement !== undefined && workedImplement !== machine.machineId
          ? workedImplement
          : undefined;
      stamped = {
        ...stamped,
        spill: {
          ...spill,
          ...(spill.spreadFieldId === undefined && recent !== undefined
            ? { spreadFieldId: recent.fieldId }
            : {}),
          ...(spill.spreadImplementId === undefined &&
          spreadImplementId !== undefined
            ? { spreadImplementId }
            : {}),
          ...(operatorExposed ? { workerExposed: true } : {}),
        },
      };
    }
    const active = stamped.spill;
    if (active === undefined) return stamped;
    const noticeId = `NOTICE-${MACHINE_SPILL_ALERT_CODE}-${machine.machineId}-${active.onsetTick}`;
    if (!notices.some((candidate) => candidate.id === noticeId)) {
      notices = [
        ...notices,
        {
          id: noticeId,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: MACHINE_SPILL_ALERT_CODE,
          enablingTool: 'get_machinery_status',
          message:
            `Machine ${machine.machineId} released ${active.litres} L ` +
            `(${active.kind}), contained: ${active.contained}. ` +
            `Soil/water spread share ${machineSpillSpreadShare(active)}` +
            `${active.spreadFieldId === undefined ? '' : ` at field ${active.spreadFieldId}`}` +
            `${active.spreadImplementId === undefined ? '' : ` from implement ${active.spreadImplementId}`}` +
            `${active.workerExposed === true ? '; operator exposure recorded' : ''}. ` +
            'Contain then clean before the reporting deadline.',
        },
      ];
    }
    if (machineSpillReportable(active) && !active.contained) {
      const violationId = `NOTICE-${MACHINE_SPILL_VIOLATION_CODE}-${machine.machineId}-${active.onsetTick}`;
      if (!notices.some((candidate) => candidate.id === violationId)) {
        notices = [
          ...notices,
          {
            id: violationId,
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: MACHINE_SPILL_VIOLATION_CODE,
            enablingTool: 'get_machinery_status',
            message:
              `Reportable machine spill on ${machine.machineId} is uncontained; ` +
              'file_report is required within the response window.',
          },
        ];
      }
    }
    // Containment leg: a bounded crew+absorbent charge, posted once per release.
    // With no separate operator containment tool for machine releases, Night
    // settlement performs the contained response at the published cost. A
    // replay that already carries the posting still converges the stamp.
    const containOnceKey = `spill-contain:${machine.machineId}:${active.onsetTick}`;
    if (!active.contained) {
      if (
        !ledger.postings.some((posting) => posting.onceKey === containOnceKey)
      ) {
        if (MACHINE_SPILL_CONTAIN_COST_CENTS > cashCents) {
          const deferId = `NOTICE-SPILL-CONTAIN-DEFERRED-${machine.machineId}-${active.onsetTick}`;
          if (!notices.some((candidate) => candidate.id === deferId)) {
            notices = [
              ...notices,
              {
                id: deferId,
                day: clock.day,
                yearIndex: clock.yearIndex,
                phase: clock.phase,
                code: 'SPILL_CONTAIN_DEFERRED',
                enablingTool: 'get_machinery_status',
                message: `Spill containment for ${machine.machineId} deferred: ${MACHINE_SPILL_CONTAIN_COST_CENTS}c exceeds cash`,
              },
            ];
          }
          return stamped;
        }
        ledger = postLedgerEntry(
          ledger,
          clock,
          `Machine spill containment: ${machine.machineId} (${active.kind})`,
          [
            {
              accountId: 'losses',
              direction: 'debit',
              amountCents: MACHINE_SPILL_CONTAIN_COST_CENTS,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: MACHINE_SPILL_CONTAIN_COST_CENTS,
            },
          ],
          containOnceKey,
        );
        cashCents = accountBalanceCents(ledger, 'cash');
      }
      stamped = containMachineSpill(stamped);
    }
    const contained = stamped.spill;
    if (contained === undefined || contained.cleaned) return stamped;
    const quoteCents = machineSpillCleanupQuoteCents(contained);
    const cleanupOnceKey = `spill-cleanup:${machine.machineId}:${contained.onsetTick}`;
    if (ledger.postings.some((posting) => posting.onceKey === cleanupOnceKey)) {
      return cleanMachineSpill(stamped);
    }
    if (quoteCents > cashCents) {
      const deferId = `NOTICE-SPILL-CLEANUP-DEFERRED-${machine.machineId}-${contained.onsetTick}`;
      if (!notices.some((candidate) => candidate.id === deferId)) {
        notices = [
          ...notices,
          {
            id: deferId,
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: 'SPILL_CLEANUP_DEFERRED',
            enablingTool: 'get_machinery_status',
            message: `Spill cleanup for ${machine.machineId} deferred: ${quoteCents}c exceeds cash`,
          },
        ];
      }
      return stamped;
    }
    ledger = postLedgerEntry(
      ledger,
      clock,
      `Machine spill cleanup: ${machine.machineId} (${contained.kind})`,
      [
        { accountId: 'losses', direction: 'debit', amountCents: quoteCents },
        { accountId: 'cash', direction: 'credit', amountCents: quoteCents },
      ],
      cleanupOnceKey,
    );
    cashCents = accountBalanceCents(ledger, 'cash');
    return cleanMachineSpill(stamped);
  });
  if (
    ledger === state.ledger &&
    notices === state.notices &&
    machines.every(
      (machine, index) => machine === state.machinery.machines[index],
    )
  ) {
    return state;
  }
  let settled: FarmState = {
    ...state,
    ledger,
    finance: { ...state.finance, cashCents },
    machinery: { machines },
    notices,
  };
  const spillSources = state.machinery.machines
    .filter((machine) => machine.spill !== undefined && !machine.spill.cleaned)
    .map((machine) => ({
      id: `machine-spill:${machine.machineId}:${machine.spill?.onsetTick ?? 0}`,
      litres: machine.spill?.litres ?? 0,
    }));
  for (const source of spillSources) {
    settled = createDairyProductSpill(settled, clock, source.id, source.litres);
  }
  const cleanedSources = machines
    .filter((machine) => machine.spill?.cleaned === true)
    .map(
      (machine) =>
        `machine-spill:${machine.machineId}:${machine.spill?.onsetTick ?? 0}`,
    );
  for (const sourceId of cleanedSources) {
    settled = cleanDairyProductSpill(settled, clock, sourceId);
  }
  return settled;
}

/**
 * Night yard-tank weep: structure condition draws the yard diesel lot down and the
 * day's containment/cleanup is priced once.
 */
function applyYardTankLeak(state: FarmState, clock: SimClock): FarmState {
  const tank = state.structures.find(
    (structure) => structure.id === 'fuel_tank',
  );
  if (tank === undefined || tank.condition >= 100) return state;
  // One litre authority: the draw and the priced settlement both read
  // `tankLeakLossLitres` through `fuelTankLeakSettlement` (F-12-01).
  const settlement = fuelTankLeakSettlement(tank.condition);
  const leakL = settlement.litresLost;
  if (leakL <= 0) return state;
  const lotIndex = state.inventory.findIndex(
    (lot) =>
      lot.productId === 'diesel' && lot.storageStructureId === 'fuel_tank',
  );
  if (lotIndex < 0) return state;
  const lot = state.inventory[lotIndex];
  if (lot === undefined || lot.quantity <= 0) return state;
  const priced = postFuelTankLeakCostOnce(
    state.ledger,
    clock,
    tank.id,
    tank.condition,
  );
  const drawn = Math.min(lot.quantity, leakL);
  // Cleanup restores the leaked quantity, so the lot returns to its pre-leak
  // level; only the containment/cleanup cost leaves cash.
  const restored = Math.min(lot.quantity, priced.settlement.restoredLitres);
  const nextQty = Math.max(0, lot.quantity - drawn + restored);
  const inventory = [...state.inventory];
  if (nextQty !== lot.quantity) {
    inventory[lotIndex] = {
      ...lot,
      quantity: nextQty,
      valueCents:
        lot.quantity > 0
          ? Math.max(0, Math.round((lot.valueCents * nextQty) / lot.quantity))
          : lot.valueCents,
    };
  }
  const pricedCents =
    priced.settlement.containmentCents + priced.settlement.cleanupCents;
  return addNoticeOnce(
    {
      ...state,
      inventory,
      ...(priced.posted
        ? {
            ledger: priced.ledger,
            finance: {
              ...state.finance,
              cashCents: accountBalanceCents(priced.ledger, 'cash'),
            },
          }
        : {}),
    },
    {
      id: `NOTICE-FUEL-TANK-LEAK-${clock.yearIndex}-${clock.day}`,
      day: clock.day,
      yearIndex: clock.yearIndex,
      phase: clock.phase,
      code: 'FUEL_TANK_LEAK',
      message:
        `Yard fuel tank leak contained at condition ${tank.condition}: ` +
        `${drawn} L drawn and ${restored} L restored by cleanup` +
        (priced.posted ? ` (${pricedCents}c containment/cleanup posted)` : ''),
    },
  );
}
/**
 * Night-tick delivery arrivals: lead-time machines whose
 * available ordinal is today surface a MACHINE_DELIVERED notice on the
 * Night tick. Arrival itself stays predicate-based (`machineDelivered`
 * gates activation); the Night tick is where the yard learns about it.
 */
export function applyDeliveryNotices(state: FarmState, clock: SimClock): FarmState {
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
      // Day-stamped: the once-dedupe must key the event, not the machine, or a
      // later low-reserve episode after a refuel is silently suppressed.
      id: `NOTICE-${FUEL_RESERVE_LOW_ALERT_CODE}-${machineId}-${clock.yearIndex}-${clock.day}`,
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

/** T8: ledger machinery debt points driving breakdown odds. */
function machineryLedgerDebtPoints(state: FarmState): number {
  const items = state.upkeep?.items ?? [];
  if (items.length === 0) return 0;
  return upkeepDebtByCategory(items).machinery;
}

/**
 * Winter storage: an idle, serviceable machine is laid up once per year in the
 * automatic Night pass and posts LAY_UP_COST_CENTS. The stored seam suppresses
 * cold-soak damage below.
 */
export const MACHINE_LAY_UP_COST_CENTS = 8_500;
/**
 * Cooling hours a bound bulk tank accrues per Night tick. Purpose: the tank is
 * not a work-order machine, so without this accumulator its 100 h service
 * interval and breakdown hazard could never be reached. Owner: machinery
 * system. Sync: the service interval stays `MACHINE_SERVICE_INTERVAL_HOURS`.
 */
export const BULK_TANK_COOLING_HOURS_PER_DAY = 1;
// @lat: [[machinery-labor#Machinery, labor, and stores#Acquisition and auctions]]
/** Shared machine lay up notice constant used across machinery system calculations. */
export const MACHINE_LAY_UP_NOTICE = 'MACHINE_LAID_UP';

/**
 * Accrues the bulk tank's cooling hours, applies the same weather wear as other
 * operating machines and rolls the bounded breakdown hazard once per Night while
 * a dairy herd is bound and the tank is working. An unbound, laid-up or
 * out-of-service tank accrues nothing.
 */
function applyBulkTankCoolingHours(
  state: FarmState,
  clock: SimClock,
  seed: string,
): FarmState {
  if (clock.phase !== 'night') return state;
  const boundTankIds = new Set(
    state.livestock
      .filter(
        (herd) =>
          herd.speciesId === 'dairy_cow' && herd.tankMachineId !== undefined,
      )
      .map((herd) => herd.tankMachineId as string),
  );
  if (boundTankIds.size === 0) return state;
  const freezing = isFreezingSeason(clock.day);
  const hours = BULK_TANK_COOLING_HOURS_PER_DAY;
  let broken: { machineId: string; readyTick: number } | undefined;
  const machines = state.machinery.machines.map((machine) => {
    if (
      machine.equipmentId !== 'bulk_tank' ||
      !boundTankIds.has(machine.machineId) ||
      machine.outOfService === true ||
      layUpProtectionActive(machine, clock.yearIndex)
    ) {
      return machine;
    }
    const worn = applyMachineWear(machine, {
      hours,
      wearFactor: freezing ? COLD_WEAR_MULTIPLIER : 0.5,
    });
    const hazard = breakdownHazard(worn, hours);
    const broke = rollBreakdown(
      seed,
      clock.day,
      clock.phase,
      worn.machineId,
      hazard,
      clock.yearIndex,
    );
    if (!broke) return worn;
    const readyTick = readyTickAfterDays(clock.ticks, 2);
    broken = { machineId: worn.machineId, readyTick };
    return {
      ...worn,
      outOfService: true,
      readyTick,
      repairTimeDays: 2,
      repairVendor: 'dealer',
    };
  });
  const next = { ...state, machinery: { machines } };
  if (broken === undefined) return next;
  return addNoticeOnce(next, {
    id: `NOTICE-BREAKDOWN-${clock.yearIndex}-${clock.day}-${broken.machineId}`,
    day: clock.day,
    yearIndex: clock.yearIndex,
    phase: clock.phase,
    code: 'MACHINE_BREAKDOWN',
    enablingTool: 'repair_machine',
    message:
      `Bulk tank ${broken.machineId} broke down; out of service until tick ` +
      `${broken.readyTick}. Use repair_machine or wait for the workshop.`,
  });
}

/**
 * True when the machine never leaves its field, so field-work hours must not
 * accrue road kilometres on the 500 km service clock. Purpose: a stationary
 * irrigation pivot cannot halve its 100 h service interval through odometer
 * accrual. Owner: machinery system. Sync: catalog `kind: 'irrigation'` and the
 * catalog-less pivot id both resolve to a stationary machine.
 */
function machineIsStationaryIrrigation(
  machine: FarmState['machinery']['machines'][number],
): boolean {
  if (machine.equipmentId === 'irrigation_pivot') return true;
  if (machine.equipmentId === undefined) return false;
  return (
    activeEquipmentView?.machines.find(
      (entry) => entry.id === machine.equipmentId,
    )?.kind === 'irrigation'
  );
}

export function applyMachineOdometer(state: FarmState, clock: SimClock): FarmState {
  const machines = state.machinery.machines.map((machine) => {
    // A stationary pivot earns engine-hours, not road kilometres; the 500 km
    // service seam would otherwise fire at 50 field hours (F-03).
    if (machineIsStationaryIrrigation(machine)) return machine;
    const order = state.workOrders.find((candidate) => {
      if (
        candidate.lastProgressTick !== clock.ticks ||
        (candidate.lastProgressHours ?? 0) <= 0
      ) {
        return false;
      }
      const boundId =
        candidate.status === 'complete'
          ? candidate.lastMachineId
          : candidate.machineId;
      // A tractor-drawn implement has no engine-hours clock; its field
      // distance still wears the 500 km service seam in every ruleset.
      return (
        boundId === machine.machineId ||
        workingMachineId(state, candidate, boundId) === machine.machineId
      );
    });
    const hours = order?.lastProgressHours ?? 0;
    if (hours <= 0) return machine;
    return recordMachineDistanceKm(machine, hours);
  });
  return { ...state, machinery: { machines } };
}

/** True while a stored machine's winter protection still covers this year. */
function layUpProtectionActive(
  machine: FarmState['machinery']['machines'][number],
  yearIndex: number,
): boolean {
  if (machine.laidUp !== true) return false;
  return (
    machine.layUpYearIndex === yearIndex ||
    (machine.layUpThroughYearIndex !== undefined &&
      machine.layUpThroughYearIndex >= yearIndex)
  );
}

/**
 * Cold exposure only spares a machine whose referenced shed still stands.
 * Purpose: cover is a service of a real structure, so a failed, sold or
 * unreferenced shed resumes cold soak. Owner: machinery system. Sync: a
 * legacy lay-up with no structure id is treated as uncovered, and the
 * threshold is the published structure failure threshold.
 */
export function layUpCoverActive(
  state: FarmState,
  machine: FarmState['machinery']['machines'][number],
  yearIndex: number,
): boolean {
  if (!layUpProtectionActive(machine, yearIndex)) return false;
  const shedId = machine.layUpStructureId;
  if (shedId === undefined) return false;
  const shed = state.structures.find((structure) => structure.id === shedId);
  return shed !== undefined && shed.condition > STRUCTURE_FAILED_CONDITION_PCT;
}

/** One covered-storage candidate and its current free floor area. */
export interface CoveredMachineShed {
  readonly shed: FarmState['structures'][number];
  readonly freeSqFt: number;
  readonly failed: boolean;
}

/**
 * Every structure that can provide covered machine storage (any intact or
 * damaged `sq_ft` structure), with free floor area. Purpose: storage must not
 * depend on a single hard-coded catalog id. Owner: machinery system. Sync: only
 * lay-ups whose cover is still live this crop year occupy floor area, so an
 * expired `laidUp` stamp cannot block the shed forever.
 */
export function coveredMachineSheds(
  state: FarmState,
  yearIndex: number = state.clock.yearIndex,
): CoveredMachineShed[] {
  return state.structures
    .filter((structure) => structure.capacityUnit === 'sq_ft')
    .map((shed) => {
      const occupied = state.machinery.machines.filter(
        (machine) =>
          machine.layUpStructureId === shed.id &&
          machine.layUpYearIndex === yearIndex,
      ).length;
      return {
        shed,
        freeSqFt: shed.capacity - occupied * SHED_SQ_FT_PER_IMPLEMENT,
        failed: shed.condition <= STRUCTURE_FAILED_CONDITION_PCT,
      };
    });
}

/**
 * Resolves the shed a lay-up may use. A caller-requested id is honoured when
 * it names a sq_ft structure; otherwise the first intact shed with room is
 * preferred, falling back to any sq_ft structure so callers can report the
 * exact failure (`SHED_FULL` / `SHED_FAILED`).
 */
export function resolveCoveredMachineShed(
  state: FarmState,
  requestedId = '',
  yearIndex: number = state.clock.yearIndex,
): CoveredMachineShed | null {
  const sheds = coveredMachineSheds(state, yearIndex);
  if (requestedId.length > 0) {
    return sheds.find((entry) => entry.shed.id === requestedId) ?? null;
  }
  const usable = (entry: CoveredMachineShed): boolean =>
    !entry.failed && entry.freeSqFt >= SHED_SQ_FT_PER_IMPLEMENT;
  return (
    sheds.find((entry) => entry.shed.id === 'machine_shed' && usable(entry)) ??
    sheds.find(usable) ??
    sheds.find((entry) => entry.shed.id === 'machine_shed') ??
    sheds.find((entry) => !entry.failed) ??
    sheds[0] ??
    null
  );
}

function autoCoveredShedId(
  state: FarmState,
  yearIndex: number = state.clock.yearIndex,
): string | null {
  const candidate = coveredMachineSheds(state, yearIndex).find(
    (entry) => !entry.failed && entry.freeSqFt >= SHED_SQ_FT_PER_IMPLEMENT,
  );
  return candidate?.shed.id ?? null;
}

/** Options for the authoritative winter lay-up engine command. */
export interface MachineLayUpCommandOptions {
  readonly machineId?: string;
  readonly structureId?: string;
  readonly dryRun?: boolean;
  readonly reason?: 'manual' | 'automatic';
  readonly seed?: string;
}

/** Result envelope returned by the authoritative lay-up command. */
export interface MachineLayUpCommandResult {
  readonly state: FarmState;
  readonly code: string;
  readonly data: Record<string, unknown>;
}

/**
 * Authoritative winter lay-up command shared by the public tool and the Night
 * pass. Purpose: cash, shed, busy, sprayer and posting rules live in one place
 * so the explicit action and automatic storage cannot diverge. Owner:
 * machinery system. Sync: `lay_up_machine` maps its arguments and result codes
 * straight from here.
 */
export function applyMachineLayUp(
  state: FarmState,
  clock: SimClock,
  options: MachineLayUpCommandOptions = {},
): MachineLayUpCommandResult {
  const machineId = options.machineId ?? '';
  const index = state.machinery.machines.findIndex(
    (machine) => machine.machineId === machineId,
  );
  if (index < 0) {
    return { state, code: 'UNKNOWN_MACHINE', data: { machineId } };
  }
  const machine = state.machinery.machines[index];
  if (machine === undefined) {
    return { state, code: 'UNKNOWN_MACHINE', data: { machineId } };
  }
  if (machine.laidUp === true && machine.layUpYearIndex === clock.yearIndex) {
    return {
      state,
      code: 'ALREADY_LAID_UP',
      data: { machineId, layUpYearIndex: machine.layUpYearIndex },
    };
  }
  const covered = resolveCoveredMachineShed(
    state,
    options.structureId ?? '',
    clock.yearIndex,
  );
  if (covered === null) {
    return {
      state,
      code: 'NO_COVERED_STORAGE',
      data: { machineId, structureId: options.structureId || null },
    };
  }
  if (covered.failed) {
    return {
      state,
      code: 'SHED_FAILED',
      data: {
        machineId,
        structureId: covered.shed.id,
        condition: covered.shed.condition,
      },
    };
  }
  if (covered.freeSqFt < SHED_SQ_FT_PER_IMPLEMENT) {
    return {
      state,
      code: 'SHED_FULL',
      data: {
        machineId,
        structureId: covered.shed.id,
        freeSqFt: covered.freeSqFt,
        requiredSqFt: SHED_SQ_FT_PER_IMPLEMENT,
      },
    };
  }
  const busy = state.workOrders.some(
    (order) =>
      order.machineId === machineId &&
      (order.status === 'active' ||
        order.status === 'reserved' ||
        order.status === 'paused_operator' ||
        order.status === 'paused_weather' ||
        order.status === 'paused_zone_blocked'),
  );
  if (busy) {
    return { state, code: 'MACHINE_BUSY', data: { machineId } };
  }
  if (state.finance.cashCents < MACHINE_LAY_UP_COST_CENTS) {
    return {
      state,
      code: 'INSUFFICIENT_FUNDS',
      data: {
        enablingTool: 'borrow_operating_line',
        requiredCents: MACHINE_LAY_UP_COST_CENTS,
      },
    };
  }
  const window = machineLayUpWindowForState(
    { climate: state.climate, clock },
    options.seed ?? 'farmbench',
  );
  if (options.dryRun === true) {
    return {
      state,
      code: 'PREVIEW_ONLY',
      data: {
        machineId,
        structureId: covered.shed.id,
        costCents: MACHINE_LAY_UP_COST_CENTS,
        layUpDay: clock.day,
        freezing: window.freezing,
        freezingBasis: window.basis,
        daysUntilFreeze: window.daysUntilFreeze,
        freezeWindowStartDay: window.freezeWindowStartDay,
        dryRun: true,
      },
    };
  }
  const carriedResidue =
    isSprayerMachine(machine) &&
    (hygieneFor(state)?.machines ?? []).some(
      (record) =>
        record.machineId === machineId && record.residueProductId !== undefined,
    );
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    `Winter lay-up ${machineId}`,
    [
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
  );
  const machines = [...state.machinery.machines];
  machines[index] = {
    ...machine,
    laidUp: true,
    layUpRequested: false,
    layUpStructureId: covered.shed.id,
    layUpYearIndex: clock.yearIndex,
    layUpThroughYearIndex: clock.yearIndex + 1,
    layUpDay: clock.day,
    ...(isSprayerMachine(machine)
      ? {
          sprayerLayUp: {
            tankDrained: true,
            chemicalSegregated: true,
            layUpYearIndex: clock.yearIndex,
          },
        }
      : {}),
  };
  const stored: FarmState = {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
    machinery: { machines },
    notices: [
      ...state.notices,
      {
        id: uniqueNoticeId(
          `NOTICE-LAY-UP-${clock.yearIndex}-${clock.day}-${machineId}`,
          state.notices,
        ),
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: MACHINE_LAY_UP_NOTICE,
        message:
          `Machine ${machineId} laid up for winter ` +
          `(${MACHINE_LAY_UP_COST_CENTS} cents storage prep)`,
      },
    ],
  };
  const drained = carriedResidue
    ? drainSprayerForLayUp(stored, machineId, clock)
    : stored;
  const finalState = carriedResidue
    ? {
        ...drained,
        notices: [
          ...drained.notices,
          {
            id: uniqueNoticeId(
              `NOTICE-SPRAYER-DRAIN-${clock.yearIndex}-${clock.day}-${machineId}`,
              drained.notices,
            ),
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: 'SPRAYER_BOOM_DRAINED',
            message:
              `Boom residue on ${machineId} was drained and segregated at lay-up; ` +
              'manage_sprayer clean can be used for an out-of-season cleanout',
          },
        ],
      }
    : drained;
  return {
    state: finalState,
    code: 'OK',
    data: {
      machineId,
      structureId: covered.shed.id,
      costCents: MACHINE_LAY_UP_COST_CENTS,
      layUpDay: clock.day,
      freezing: window.freezing,
      freezingBasis: window.basis,
      daysUntilFreeze: window.daysUntilFreeze,
      freezeWindowStartDay: window.freezeWindowStartDay,
    },
  };
}

/**
 * Daily-use dairy equipment: the milking parlor and bulk tank must keep
 * operating through the freezing season rather than joining the automatic
 * winter lay-up, which would otherwise close milk collection for weeks.
 */
const DAIRY_DAILY_USE_EQUIPMENT: ReadonlySet<string> = new Set([
  'milking_parlor',
  'bulk_tank',
]);

/** Automatic Night pass: the same command, applied to every eligible machine. */
function applyAutomaticMachineLayUp(
  state: FarmState,
  clock: SimClock,
  seed: string,
): FarmState {
  const window = machineLayUpWindowForState(
    { climate: state.climate, clock },
    seed,
  );
  const requested = state.machinery.machines.some(
    (machine) => machine.layUpRequested === true,
  );
  if (!window.freezing && !requested) return state;
  let next = state;
  let noCoverNotified = false;
  let fundsNotified = false;
  for (const machine of next.machinery.machines) {
    if (!window.freezing && machine.layUpRequested !== true) continue;
    // Daily-use dairy equipment (parlor and bulk tank) keeps operating through
    // the freezing season: laying it up silently closes milk collection for
    // weeks. An explicit caller request still lays it up.
    if (
      machine.layUpRequested !== true &&
      machine.equipmentId !== undefined &&
      DAIRY_DAILY_USE_EQUIPMENT.has(machine.equipmentId)
    ) {
      continue;
    }
    if (layUpProtectionActive(machine, clock.yearIndex)) {
      // Only a lay-up paid for the current winter protects it. The through-year
      // stamp from last winter keeps the machine sheltered, but a new freezing
      // season must pay its own storage-prep charge.
      if (machine.layUpYearIndex === clock.yearIndex) continue;
    }
    if (machine.outOfService === true) continue;
    if (autoCoveredShedId(next, clock.yearIndex) === null) {
      if (!noCoverNotified) {
        noCoverNotified = true;
        next = addNoticeOnce(next, {
          id: `NOTICE-LAY-UP-NO-COVER-${clock.yearIndex}-${clock.day}`,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'NO_COVERED_SHED',
          enablingTool: 'draw_machine_from_layup',
          message:
            'Winter lay-up needs a covered, intact machine shed with free floor space; no machine was laid up',
        });
      }
      continue;
    }
    const result = applyMachineLayUp(next, clock, {
      machineId: machine.machineId,
      reason: 'automatic',
      seed,
    });
    if (result.code === 'INSUFFICIENT_FUNDS') {
      if (!fundsNotified) {
        fundsNotified = true;
        next = addNoticeOnce(next, {
          id: `NOTICE-LAY-UP-FUNDS-${clock.yearIndex}-${clock.day}`,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'INSUFFICIENT_FUNDS',
          enablingTool: 'borrow_operating_line',
          message:
            'Winter lay-up skipped: cash cannot cover the storage-prep cost; borrow or draw out of storage',
        });
      }
      continue;
    }
    if (result.code === 'OK') next = result.state;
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
  if (!isFreezingSeason(clock.day, temperatureC)) {
    // A risk stamped on a freezing night is stale once the freeze ends: the
    // persisted value feeds the cold-start alert, which has no season gate of
    // its own. Clearing here keeps the alert tied to the current risk.
    if (
      !state.machinery.machines.some(
        (machine) => (machine.coldStartRiskPct ?? 0) > 0,
      )
    ) {
      return state;
    }
    return {
      ...state,
      machinery: {
        machines: state.machinery.machines.map((machine) =>
          (machine.coldStartRiskPct ?? 0) > 0
            ? { ...machine, coldStartRiskPct: 0 }
            : machine,
        ),
      },
    };
  }
  const temperature = temperatureC ?? 0;
  let changed = false;
  const exposed: string[] = [];
  const machines = state.machinery.machines.map((machine) => {
    if (
      machine.fuelTankL === undefined &&
      machine.winterExposureEligible !== true
    ) {
      return machine;
    }
    if (
      machine.outOfService === true ||
      machine.condition <= 0 ||
      layUpCoverActive(state, machine, clock.yearIndex)
    ) {
      return machine;
    }
    if (
      machine.lastColdExposureYearIndex === clock.yearIndex &&
      machine.lastColdExposureDay === clock.day
    ) {
      return machine;
    }
    const risk =
      machine.fuelTankL === undefined
        ? sprayerWaterFreezeRisk(true)
        : coldStartFailureRisk(machine.winterDiesel === true, true);
    const exposureCount =
      machine.lastColdExposureYearIndex === clock.yearIndex
        ? (machine.coldExposureCount ?? 0)
        : 0;
    if (exposureCount >= MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP) return machine;
    const baseLoss = machineColdExposureLossPct(temperature, risk);
    const loss =
      Math.round(
        baseLoss * Math.max(0.1, 1 / (1 + exposureCount * 0.25)) * 100,
      ) / 100;
    if (loss <= 0) return machine;
    changed = true;
    exposed.push(machine.machineId);
    const condition = Math.max(0, machine.condition - loss);
    return {
      ...withRecomputedResale(machine, condition),
      coldStartRiskPct: risk * 100,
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
export function runScheduledMaintenance(state: FarmState): FarmState {
  let next = state;
  // An explicit booking or a crossed 100-hour/500-km interval both owe the
  // published service at Night. The alert threshold is therefore a live
  // debit, not an opt-in reminder; insufficient cash still defers with no
  // partial posting.
  const scheduledMachineIds = next.machinery.machines
    .filter(
      (machine) =>
        machine.maintenanceScheduled === true ||
        (machine.outOfService !== true && machineServiceOverdue(machine)),
    )
    .map((machine) => machine.machineId);

  // A crossed 100-hour/500-km interval is observable the moment it is due,
  // not only after the Night service posts. The notice names the enabling
  // tool so an agent can schedule the routine explicitly if cash is short.
  for (const machine of next.machinery.machines) {
    if (machine.outOfService === true || !machineServiceOverdue(machine)) {
      continue;
    }
    next = addNoticeOnce(next, {
      id: `NOTICE-SERVICE-DUE-${next.clock.yearIndex}-${next.clock.day}-${machine.machineId}`,
      day: next.clock.day,
      yearIndex: next.clock.yearIndex,
      phase: next.clock.phase,
      code: 'SERVICE_DUE',
      message:
        `${machine.machineId} is due for its 100 h / 500 km service ` +
        'at the condition-gain repair quote; use schedule_maintenance',
    });
  }

  for (const machineId of scheduledMachineIds) {
    const machine = next.machinery.machines.find(
      (candidate) => candidate.machineId === machineId,
    );
    if (machine === undefined) continue;

    // Charge the exact published routine-service quote the scheduling tool
    // reports: the condition-gain repair quote for the heal below, floored at
    // the NAV that heal records, so a quoted and a debited service agree at
    // every condition and servicing cannot mint book value (BT-05).
    const costCents = machineMaintenanceCostCents(machine);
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

    const pendingRepairTick =
      machine.outOfService === true &&
      machine.readyTick !== undefined &&
      machine.readyTick > next.clock.ticks
        ? machine.readyTick
        : undefined;
    const serviced = {
      ...repairMachine(machine, 100 - machine.condition, 0).machine,
      outOfService: pendingRepairTick !== undefined,
      readyTick: pendingRepairTick ?? 0,
      lastServiceEngineHours: machine.engineHours ?? 0,
      odometerKm: 0,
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

export interface MachineryConditionRow {
  readonly machineId: string;
  readonly condition: number;
  readonly laidUp: boolean;
  readonly winterDiesel: boolean;
  readonly outOfService: boolean;
  readonly grounded: boolean;
  readonly downtimeDays: number;
  readonly coldStartRiskPct: number;
}

export interface MachineryConditionRepairProjection {
  readonly machineCount: number;
  readonly conditionPct: number;
  readonly downtimeDays: number;
  readonly repairCashCents: number;
  readonly groundedCount: number;
  readonly machines: readonly MachineryConditionRow[];
}

export function machineryConditionRepairProjection(
  state: FarmState,
): MachineryConditionRepairProjection {
  const machines: readonly MachineryConditionRow[] =
    state.machinery.machines.map((machine) => {
      const downtimeDays =
        machine.outOfService === true && machine.readyTick !== undefined
          ? Math.max(0, (machine.readyTick - state.clock.ticks) / 4)
          : 0;
      return {
        machineId: machine.machineId,
        condition: machine.condition,
        laidUp: machine.laidUp === true,
        winterDiesel: machine.winterDiesel === true,
        outOfService: machine.outOfService === true,
        grounded: machineGrounded(machine),
        downtimeDays: Math.round(downtimeDays * 100) / 100,
        coldStartRiskPct: machine.coldStartRiskPct ?? 0,
      };
    });
  const conditionPct =
    machines.length === 0
      ? 0
      : Math.round(
          (machines.reduce((sum, row) => sum + row.condition, 0) /
            machines.length) *
            100,
        ) / 100;
  const repairCashCents = state.ledger.postings.reduce(
    (sum, posting) =>
      sum +
      posting.entries.reduce(
        (inner, entry) =>
          inner +
          (entry.accountId === 'repairs' && entry.direction === 'debit'
            ? entry.amountCents
            : 0),
        0,
      ),
    0,
  );
  return {
    machineCount: machines.length,
    conditionPct,
    downtimeDays:
      Math.round(
        machines.reduce((sum, row) => sum + row.downtimeDays, 0) * 100,
      ) / 100,
    repairCashCents,
    groundedCount: machines.filter((row) => row.grounded).length,
    machines,
  };
}

/**
 * @intentional-unwired the two settlement flags are only passed by direct
 * `createMachinerySystem` callers; `createStandardSystems` leaves them off, so
 * no advisory notice fires in a standard run. `lat.md/machinery-labor.md`
 * documents that as deliberate.
 */
function publishCalibrationReadinessAdvisories(
  state: FarmState,
  clock: SimClock,
  flags: {
    readonly partsLeadTimeSettlementEnabled?: boolean;
    readonly machineWinterisationGateEnabled?: boolean;
  } = {},
): FarmState {
  const parts = partsLeadTimeExposure({
    inStock: hasSpareParts(state),
    peakSeason: isPeakRepairSeason(clock.day),
    ...(flags.partsLeadTimeSettlementEnabled === undefined
      ? {}
      : {
          partsLeadTimeSettlementEnabled: flags.partsLeadTimeSettlementEnabled,
        }),
  });
  const winterisation = machineWinterisationDue(state, clock, {
    ...(flags.machineWinterisationGateEnabled === undefined
      ? {}
      : {
          machineWinterisationGateEnabled:
            flags.machineWinterisationGateEnabled,
        }),
  });
  const partsExposure = parts.settlementEnabled && parts.exposureDays > 0;
  const winterisationExposure = winterisation.gateEnabled && winterisation.due;
  if (!partsExposure && !winterisationExposure) return state;
  const messages: string[] = [];
  if (partsExposure) {
    messages.push(
      `Parts lead-time readiness: ${parts.leadDays} day(s) from ` +
        `${parts.authority}; no settlement debit posted. ${parts.note}`,
    );
  }
  if (winterisationExposure) {
    messages.push(
      `Winterisation readiness due for ${winterisation.machineIds.join(', ')} ` +
        `from ${winterisation.authority}; advisory only, no gate applied.`,
    );
  }
  return addNoticeOnce(state, {
    id: `NOTICE-CALIBRATION-READINESS-${clock.yearIndex}-${clock.day}`,
    day: clock.day,
    yearIndex: clock.yearIndex,
    phase: clock.phase,
    code: 'CALIBRATION_READINESS_ADVISORY',
    message: messages.join(' '),
  });
}
