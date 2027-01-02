/** Machinery logistics tools: fuel logistics and calibration ritual (09 gaps). */
import { DAYS_PER_CROP_YEAR } from '../../core/calendar.ts';
import { uniqueNoticeId } from '../../core/ids.ts';
import {
  CALIBRATION_INTERVAL_DAYS,
  CALIBRATION_KINDS,
  CALIBRATION_WORKER_HOURS,
  type CalibrationKind,
  MOWER_CUTTING_HEIGHT_BOUNDS_MM,
  MOWER_WINDROW_WIDTH_BOUNDS_M,
} from '../../engine/calibration.ts';
import {
  haulBushelWeightLbForCrop,
  haulLoadGate,
} from '../../engine/crop-haul.ts';
import { binOccupancyBu } from '../../engine/crop-quality.ts';
import {
  DIESEL_PRICE_CENTS_PER_L,
  FUEL_CONTAMINATED_CODE,
  type FuelDeliveryPricingConfig,
  fuelBulkDiscountRate,
  fuelDeliveryCostCents,
  fuelDeliveryPricingConfig,
  fuelLotContaminationShare,
  fuelLotExitGate,
} from '../../engine/fuel-pricing.ts';
import { ownerDailyHourCeiling, updateWorkerDay } from '../../engine/labor.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import {
  dayOrdinal,
  defaultFuelCapacityL,
  dieselQuoteBreakdown,
  FUEL_TANK_RESERVE_L,
  foulingWearUpliftPct,
  implementFoulingPct,
  isFreezingSeason,
  refuelTank,
  splitGrainLotForUnload,
  stampMachineFuelQuality,
  YARD_TANK_CAPACITY_L,
} from '../../engine/machinery.ts';
import { marketCrop } from '../../engine/markets.ts';
import {
  activeSupplyShocks,
  rationedSupplyQuantity,
  supplyShockRationingPct,
  supplyShockSubstitutes,
} from '../../engine/supply-shocks.ts';

// Back-compat: the gate used to own these helpers. Re-export the engine
// authorities so other tool modules importing from here still resolve them.
export {
  foulingFuelUpliftPct,
  foulingWearUpliftPct,
  IMPLEMENT_FOULING_INTERVAL_DAYS,
  implementFoulingPct,
} from '../../engine/machinery.ts';

import {
  applyMachineLayUp,
  fuelCapacityFor,
} from '../../engine/machinery-system.ts';
import {
  drainSprayerForLayUp,
  hygieneFor,
} from '../../engine/sprayer-hygiene.ts';
import type { InventoryLotState } from '../../engine/state/storage-state.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  storageCapacityAvailable,
  storageQualityAtBinEntry,
} from '../../engine/storage-logistics.ts';
import { weatherForRunDay } from '../../engine/weather.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
  stringArgAny,
} from '../registry-types.ts';

/**
 * Calibration routines a catalog machine actually publishes, so an implement never
 * carries a phantom routine; the catalog row is the authority, never a caller label.
 */
export function calibrationKindsForMachine(
  machine: { readonly equipmentId?: string },
  context:
    | {
        readonly catalog?: {
          readonly equipment: {
            readonly machines: readonly {
              readonly id: string;
              readonly kind: string;
            }[];
          };
        };
      }
    | undefined,
): readonly CalibrationKind[] | undefined {
  const entry = context?.catalog?.equipment.machines.find(
    (item) => item.id === machine.equipmentId,
  );
  if (entry === undefined) return undefined;
  const byId: Readonly<Record<string, readonly CalibrationKind[]>> = {
    bulk_tank: ['thermostat'],
    tmr_mixer: ['tmr_mixer'],
    milking_parlor: ['milking_parlor'],
    irrigation_pivot: ['irrigation'],
  };
  const byKind: Readonly<Record<string, readonly CalibrationKind[]>> = {
    tractor: ['tyres'],
    mower: ['mower', 'tyres'],
    combine: ['combine', 'tyres'],
    sprayer: ['sprayer', 'tyres'],
    truck: ['tyres'],
    loader: ['tyres'],
    planter: ['planter'],
    tillage: ['cultivator_depth'],
    irrigation: ['irrigation'],
    baler: ['baler'],
    mulcher: ['mulcher'],
  };
  return byId[entry.id] ?? byKind[entry.kind] ?? [];
}

// @lat: [[tool-plumbing#Tool plumbing#Machinery and operations tools]]
// @lat: [[machinery-labor#Machinery, labor, and stores#Equipment cross-cutting behavior]]
/** Shared calibrate tool entry constant used across machinery logistics calculations. */
export const calibrateToolEntry: OrderedToolDefinition = {
  order: 69,
  tool: {
    name: 'calibrate_equipment',
    domain: 'machinery',
    action: 'calibrate',
    phase: 'M/A/E',
    description:
      'Calibrate equipment. kind (planter/sprayer/combine/tyres/cultivator_depth/irrigation/tmr_mixer/thermostat/milking_parlor/mower/baler/mulcher) is required: it stamps the calibration debit and consumes worker-hours through the labour path (optional workerId, default W-owner). The published worker-hour cost is accrued as pay through the labour path; no separate cash or repairs line is posted. A laid-up machine or a freezing day cannot be calibrated; retry after thaw or in the next season. Calibrating tmr_mixer clears the ration-setting debit on later mixes; calibrating thermostat restores bulk-tank cooler capacity for a bound dairy herd; calibrating milking_parlor resets vacuum/liner hours so later collects keep full component quality. Baler and mulcher routines clear their bounded bale-quality and residue-incorporation debits. For kind mower, cuttingHeightMm, conditionerEngaged and windrowWidthM persist the mower setup that drives the bounded forage-quality debit (target cutting height 70 mm ± 20 mm). This is machine maintenance calibration and is unrelated to the calibration bands and registry that validity evidence uses.',
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const machineId = stringArg(input, 'machineId');
      const kindRaw = stringArg(input, 'kind');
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
      if (
        !CALIBRATION_KINDS.includes(
          kindRaw as (typeof CALIBRATION_KINDS)[number],
        )
      ) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            field: 'kind',
            kind: kindRaw,
            validKinds: CALIBRATION_KINDS,
          },
        };
      }
      const kind = kindRaw as (typeof CALIBRATION_KINDS)[number];
      const applicableKinds = calibrationKindsForMachine(machine, context);
      if (applicableKinds !== undefined && !applicableKinds.includes(kind)) {
        return {
          state,
          code: 'CALIBRATION_NOT_APPLICABLE',
          data: {
            machineId,
            equipmentId: machine.equipmentId ?? null,
            kind,
            validKinds: [...applicableKinds],
            ...(applicableKinds.length === 0
              ? { reason: 'this implement has no calibration routine' }
              : {}),
          },
        };
      }
      // Mower cutting-height/conditioner/windrow setup is a closed-schema
      // calibration input: a stored out-of-tolerance band is what the mower
      // quality loss reads, so the setting must be enterable (F-01).
      const cuttingHeightRaw =
        input['cuttingHeightMm'] ?? input['cutting_height_mm'];
      const conditionerRaw =
        input['conditionerEngaged'] ?? input['conditioner_engaged'];
      const windrowWidthRaw =
        input['windrowWidthM'] ?? input['windrow_width_m'];
      const hasMowerSettings =
        cuttingHeightRaw !== undefined ||
        conditionerRaw !== undefined ||
        windrowWidthRaw !== undefined;
      if (hasMowerSettings && kind !== 'mower') {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            field: 'mowerSettings',
            kind,
            reason:
              'mower settings (cuttingHeightMm, conditionerEngaged, windrowWidthM) require kind mower',
          },
        };
      }
      if (
        cuttingHeightRaw !== undefined &&
        (typeof cuttingHeightRaw !== 'number' ||
          !Number.isFinite(cuttingHeightRaw) ||
          cuttingHeightRaw < MOWER_CUTTING_HEIGHT_BOUNDS_MM.min ||
          cuttingHeightRaw > MOWER_CUTTING_HEIGHT_BOUNDS_MM.max)
      ) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            field: 'cuttingHeightMm',
            cuttingHeightMm: cuttingHeightRaw,
            min: MOWER_CUTTING_HEIGHT_BOUNDS_MM.min,
            max: MOWER_CUTTING_HEIGHT_BOUNDS_MM.max,
          },
        };
      }
      if (conditionerRaw !== undefined && typeof conditionerRaw !== 'boolean') {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            field: 'conditionerEngaged',
            reason: 'conditionerEngaged must be boolean',
          },
        };
      }
      if (
        windrowWidthRaw !== undefined &&
        (typeof windrowWidthRaw !== 'number' ||
          !Number.isFinite(windrowWidthRaw) ||
          windrowWidthRaw < MOWER_WINDROW_WIDTH_BOUNDS_M.min ||
          windrowWidthRaw > MOWER_WINDROW_WIDTH_BOUNDS_M.max)
      ) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            field: 'windrowWidthM',
            windrowWidthM: windrowWidthRaw,
            min: MOWER_WINDROW_WIDTH_BOUNDS_M.min,
            max: MOWER_WINDROW_WIDTH_BOUNDS_M.max,
          },
        };
      }
      // Lay-up and frozen ground are real gates, not hidden state: both
      // reject before any worker hours or calibration stamp are written.
      if (
        machine.laidUp === true &&
        machine.layUpYearIndex === state.clock.yearIndex
      ) {
        return {
          state,
          code: 'MACHINE_LAID_UP',
          data: {
            machineId,
            layUpYearIndex: machine.layUpYearIndex,
            hint: 'calibration resumes after the next season unlay',
          },
        };
      }
      let temperatureC: number | undefined;
      try {
        const weather = weatherForRunDay({
          seed: context?.seed ?? 'farmbench',
          climate: state.climate,
          yearIndex: state.clock.yearIndex,
          day: state.clock.day,
        });
        temperatureC = (weather.tMinC + weather.tMaxC) / 2;
      } catch {
        temperatureC = undefined;
      }
      if (isFreezingSeason(state.clock.day, temperatureC)) {
        return {
          state,
          code: 'FROZEN_GROUND',
          data: {
            machineId,
            day: state.clock.day,
            ...(temperatureC === undefined ? {} : { temperatureC }),
            hint: `retry after thaw (day ${state.clock.day + 1})`,
          },
        };
      }
      // Once-per-interval guard: the persisted calibration stamp is the
      // authority. A repeat calibration inside the published interval is an
      // idempotent no-op and cannot re-charge the 1 h worker cost. Mower
      // setup changes stay allowed.
      const currentCalibrationOrdinal = dayOrdinal(
        state.clock.yearIndex,
        state.clock.day,
      );
      const lastCalibrationOrdinal = machine.calibrationDays?.[kind];
      if (
        !hasMowerSettings &&
        lastCalibrationOrdinal !== undefined &&
        currentCalibrationOrdinal >= lastCalibrationOrdinal &&
        currentCalibrationOrdinal - lastCalibrationOrdinal <
          CALIBRATION_INTERVAL_DAYS[kind]
      ) {
        return {
          state,
          code: 'ALREADY_CALIBRATED',
          data: {
            machineId,
            kind,
            calibratedOrdinal: lastCalibrationOrdinal,
            nextDueOrdinal:
              lastCalibrationOrdinal + CALIBRATION_INTERVAL_DAYS[kind],
            workerHoursCharged: 0,
          },
        };
      }
      // Worker hours through the existing labour path: a named
      // hired hand accrues pay + fatigue for the ritual; the owner default
      // is unpriced but recorded. Unknown or unavailable hands fail closed.
      const workerIdRaw = stringArgAny(
        input,
        'workerId',
        'worker_id',
        'operatorId',
        'operator',
      );
      const workerHours = CALIBRATION_WORKER_HOURS[kind];
      let labour = state.labour;
      let labourPayCents = 0;
      const labourWorkerId = workerIdRaw.length === 0 ? 'W-owner' : workerIdRaw;
      // The owner default is not free: it consumes the same published worker
      // hours against the owner-day budget as a hired hand does against pay.
      const ownerHoursCharged = labourWorkerId === 'W-owner' ? workerHours : 0;
      // The owner's published daily band is the same authority every other
      // owner-hour writer reads; a full day cannot be overrun by a calibration.
      if (ownerHoursCharged > 0) {
        const worked = state.extendedSystems?.wellbeing?.workedHoursToday ?? 0;
        const ceiling = ownerDailyHourCeiling();
        if (worked + ownerHoursCharged > ceiling) {
          return {
            state,
            code: 'OWNER_HOURS_EXCEEDED',
            data: {
              operatorId: labourWorkerId,
              projectedHours: worked + ownerHoursCharged,
              maxHoursPerDay: ceiling,
              enablingTool: 'advance_one_day',
            },
          };
        }
      }
      if (workerIdRaw.length > 0 && workerIdRaw !== 'W-owner') {
        const found = state.labour?.workers.find(
          (candidate) => candidate.id === workerIdRaw,
        );
        if (found === undefined) {
          return {
            state,
            code: 'NO_OPERATOR',
            data: {
              workerId: workerIdRaw,
              enablingTool: 'manage_workforce',
            },
          };
        }
        if (
          !found.employed ||
          found.injury !== undefined ||
          found.illness !== undefined ||
          found.fatigue >= 90
        ) {
          return {
            state,
            code: 'OPERATOR_EXHAUSTED',
            data: {
              workerId: workerIdRaw,
              enablingTool: 'rest_worker',
              alternativeTool: 'hire_worker',
            },
          };
        }
        const updated = updateWorkerDay(found, {
          hoursWorked: workerHours,
          overtimeAllowed: true,
          overtimeMultiplier: 1.5,
        });
        labourPayCents = updated.payAccruedCents - found.payAccruedCents;
        if (labour !== undefined) {
          labour = {
            ...labour,
            workers: labour.workers.map((candidate) =>
              candidate.id === found.id ? updated : candidate,
            ),
          };
        }
      }
      if (
        kind === 'milking_parlor' &&
        machine.equipmentId !== 'milking_parlor'
      ) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            field: 'kind',
            machineId,
            reason: 'milking_parlor calibration needs a milking parlor',
          },
        };
      }
      const stamped = {
        ...machine,
        calibrationDays: {
          ...(machine.calibrationDays ?? {}),
          [kind]: dayOrdinal(state.clock.yearIndex, state.clock.day),
        },
        ...(kind === 'milking_parlor' ? { vacuumKpa: 42, linerHours: 0 } : {}),
        // Calibrating the sprayer restores the RTK guidance signal: the
        // overlap charge reads guidance strength off this lapse stamp.
        ...(kind === 'sprayer' ? { rtkLapsedDays: 0 } : {}),
        ...(hasMowerSettings
          ? {
              mowerSettings: {
                ...(machine.mowerSettings ?? {}),
                ...(typeof cuttingHeightRaw === 'number'
                  ? { cuttingHeightMm: cuttingHeightRaw }
                  : {}),
                ...(typeof conditionerRaw === 'boolean'
                  ? { conditionerEngaged: conditionerRaw }
                  : {}),
                ...(typeof windrowWidthRaw === 'number'
                  ? { windrowWidthM: windrowWidthRaw }
                  : {}),
              },
            }
          : {}),
      };
      const machines = [...state.machinery.machines];
      machines[index] = stamped;
      const nextDueOrdinal =
        dayOrdinal(state.clock.yearIndex, state.clock.day) +
        CALIBRATION_INTERVAL_DAYS[kind];
      return {
        state: {
          ...state,
          machinery: { machines },
          ...(labour === undefined ? {} : { labour }),
          ...(ownerHoursCharged === 0 ||
          state.extendedSystems?.wellbeing === undefined
            ? {}
            : {
                extendedSystems: {
                  ...state.extendedSystems,
                  wellbeing: {
                    ...state.extendedSystems.wellbeing,
                    workedHoursToday: Math.min(
                      24,
                      (state.extendedSystems.wellbeing.workedHoursToday ?? 0) +
                        ownerHoursCharged,
                    ),
                  },
                },
              }),
        },
        code: 'OK',
        data: {
          machineId,
          kind,
          workerHours,
          labour: {
            workerId: labourWorkerId,
            hours: workerHours,
            payCents: labourPayCents,
            ownerHoursCharged,
          },
          ...(hasMowerSettings
            ? { mowerSettings: stamped.mowerSettings ?? null }
            : {}),
          calibratedDay: state.clock.day,
          calibratedYearIndex: state.clock.yearIndex,
          nextDueDay: ((nextDueOrdinal - 1) % 365) + 1,
          nextDueYearIndex: Math.floor((nextDueOrdinal - 1) / 365),
        },
      };
    },
  },
};

declare module '../../engine/state/land-state.ts' {
  interface MachineState {
    readonly lastCleanoutDay?: number;
    readonly lastCleanoutYearIndex?: number;
    readonly foulingPct?: number;
  }
}

/* ---------------- implement cleaning (tillage/planter, beside calibration) --- */
/** Paid cleanout price for one tillage/planter implement (integer cents). */
export const IMPLEMENT_CLEANING_COST_CENTS = 2_500;
/** Worker hours a paid implement cleanout consumes. */
export const IMPLEMENT_CLEANING_WORKER_HOURS = 1;
// IMPLEMENT_FOULING_INTERVAL_DAYS is imported/re-exported from engine/machinery
// above: the gate and Night wear now share one interval authority.
/** Fouling share at or above which settlement refuses the implement. */
export const IMPLEMENT_FOULING_REFUSAL_PCT = 0.5;
/** Registered refusal code for an implement whose paid cleanout is overdue. */
export const IMPLEMENT_FOULED_CODE = 'IMPLEMENT_FOULED';

// @lat: [[machinery-labor#Machinery, labor, and stores#Machinery wear]]
// `implementFoulingPct` is the engine authority (engine/machinery.ts), imported
// and re-exported above; the Night wear pass reads the identical formula.

/** True when the implement's fouling needs a paid cleanout. */
function implementNeedsCleaning(
  machine: {
    readonly lastCleanoutDay?: number;
    readonly lastCleanoutYearIndex?: number;
  },
  nowYearIndex: number,
  nowDay: number,
): boolean {
  return (
    implementFoulingPct(machine, nowYearIndex, nowDay) >=
    IMPLEMENT_FOULING_REFUSAL_PCT
  );
}

/**
 * One fouling gate for every implement-using settlement path. Purpose: the
 * persisted residue share becomes a real refusal with the paid cleanout as its
 * enabling tool, and the fuel/wear uplifts are published once so no outlet
 * re-derives them. Pure read of persisted stamps, never caller economics.
 */
export function implementCleaningGate(
  machine: {
    readonly lastCleanoutDay?: number;
    readonly lastCleanoutYearIndex?: number;
  },
  nowYearIndex: number,
  nowDay: number,
): {
  readonly code: typeof IMPLEMENT_FOULED_CODE;
  readonly data: {
    readonly foulingPct: number;
    readonly fuelUpliftPct: number;
    readonly wearUpliftPct: number;
    readonly enablingTool: 'clean_implement';
  };
} | null {
  if (!implementNeedsCleaning(machine, nowYearIndex, nowDay)) return null;
  const foulingPct = implementFoulingPct(machine, nowYearIndex, nowDay);
  return {
    code: IMPLEMENT_FOULED_CODE,
    data: {
      foulingPct,
      fuelUpliftPct: foulingFuelUpliftPct(foulingPct),
      wearUpliftPct: foulingWearUpliftPct(foulingPct),
      enablingTool: 'clean_implement',
    },
  };
}

// `foulingWearUpliftPct` is the engine authority (engine/machinery.ts),
// imported and re-exported above; Night wear reads the same formula.

/** Kinds that carry a paid cleaning routine (tillage, planters and combines). */
const CLEANABLE_KINDS: ReadonlySet<string> = new Set([
  'tillage',
  'planter',
  'combine',
]);

/** Shared clean-implement tool entry beside `calibrate_equipment`. */
export const cleanImplementToolEntry: OrderedToolDefinition = {
  order: 69.5,
  tool: {
    name: 'clean_implement',
    domain: 'machinery',
    action: 'clean_implement',
    phase: 'M/A/E',
    description:
      'Paid cleanout for a tillage/planter/combine implement. Stamps lastCleanoutDay so wear/fuel/emergence settlement and specialty identity cleanout evidence read a clean implement; refusal and contamination persist until this paid action clears them.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        action: { type: 'string' },
        machineId: { type: 'string' },
        machine_id: { type: 'string' },
        implementId: { type: 'string' },
        implement_id: { type: 'string' },
        workerId: { type: 'string' },
        worker_id: { type: 'string' },
        operatorId: { type: 'string' },
        operator: { type: 'string' },
      },
    },
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const machineId = stringArgAny(
        input,
        'machineId',
        'machine_id',
        'implementId',
        'implement_id',
      );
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
      const catalogRow = context?.catalog?.equipment.machines.find(
        (item) => item.id === machine.equipmentId,
      );
      if (catalogRow !== undefined && !CLEANABLE_KINDS.has(catalogRow.kind)) {
        return {
          state,
          code: 'CLEANING_NOT_APPLICABLE',
          data: { machineId, kind: catalogRow.kind },
        };
      }
      if (state.finance.cashCents < IMPLEMENT_CLEANING_COST_CENTS) {
        return {
          state,
          code: 'INSUFFICIENT_FUNDS',
          data: {
            enablingTool: 'borrow_operating_line',
            requiredCents: IMPLEMENT_CLEANING_COST_CENTS,
          },
        };
      }
      const workerIdRaw = stringArgAny(
        input,
        'workerId',
        'worker_id',
        'operatorId',
        'operator',
      );
      let labour = state.labour;
      let labourPayCents = 0;
      const labourWorkerId = workerIdRaw.length === 0 ? 'W-owner' : workerIdRaw;
      if (workerIdRaw.length > 0 && workerIdRaw !== 'W-owner') {
        const found = state.labour?.workers.find(
          (candidate) => candidate.id === workerIdRaw,
        );
        if (found === undefined) {
          return {
            state,
            code: 'NO_OPERATOR',
            data: {
              workerId: workerIdRaw,
              enablingTool: 'manage_workforce',
            },
          };
        }
        if (
          !found.employed ||
          found.injury !== undefined ||
          found.illness !== undefined ||
          found.fatigue >= 90
        ) {
          return {
            state,
            code: 'OPERATOR_EXHAUSTED',
            data: {
              workerId: workerIdRaw,
              enablingTool: 'rest_worker',
              alternativeTool: 'hire_worker',
            },
          };
        }
        const updated = updateWorkerDay(found, {
          hoursWorked: IMPLEMENT_CLEANING_WORKER_HOURS,
          overtimeAllowed: true,
          overtimeMultiplier: 1.5,
        });
        labourPayCents = updated.payAccruedCents - found.payAccruedCents;
        if (labour !== undefined) {
          labour = {
            ...labour,
            workers: labour.workers.map((candidate) =>
              candidate.id === found.id ? updated : candidate,
            ),
          };
        }
      }
      const ledger = postLedgerEntry(
        state.ledger,
        state.clock,
        `Implement cleanout ${machineId}`,
        [
          {
            accountId: 'repairs',
            direction: 'debit',
            amountCents: IMPLEMENT_CLEANING_COST_CENTS,
          },
          {
            accountId: 'cash',
            direction: 'credit',
            amountCents: IMPLEMENT_CLEANING_COST_CENTS,
          },
        ],
      );
      const machines = [...state.machinery.machines];
      machines[index] = {
        ...machine,
        lastCleanoutDay: state.clock.day,
        lastCleanoutYearIndex: state.clock.yearIndex,
        foulingPct: 0,
      };
      return {
        state: {
          ...state,
          ledger,
          finance: {
            ...state.finance,
            cashCents: accountBalanceCents(ledger, 'cash'),
          },
          machinery: { machines },
          ...(labour === undefined ? {} : { labour }),
        },
        code: 'OK',
        data: {
          machineId,
          costCents: IMPLEMENT_CLEANING_COST_CENTS,
          workerHours: IMPLEMENT_CLEANING_WORKER_HOURS,
          labour: { workerId: labourWorkerId, payCents: labourPayCents },
          cleanedDay: state.clock.day,
          cleanedYearIndex: state.clock.yearIndex,
        },
      };
    },
  },
};

/**
 * Unloads a combine's onboard grain tank into a bushel bin or onto a haul truck,
 * clearing a `GRAIN_TANK_FULL` gate without minting phantom grain: bound to lots
 * real harvests minted, capped by the destination capacity, and a rejection
 * changes nothing. The movable quantity comes from the onboard lots, never the
 * tank counter alone, so a remainder above the counter is never stranded.
 */
export const unloadGrainToolEntry: OrderedToolDefinition = {
  order: 71.5,
  tool: {
    name: 'unload_grain',
    domain: 'machinery',
    action: 'unload_grain',
    phase: 'M/A/E',
    description:
      'Move grain from a combine tank into a bushel bin or onto an owned haul truck: binds the graded harvest lots still onboard to the named destination, subject to its free capacity, and clears the tank-full gate. An optional bushels argument moves only that amount, splitting the boundary lot so the tank and the destination stay in balance. Repeat until the onboard lots are gone.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        machineId: { type: 'string' },
        machine_id: { type: 'string' },
        structureId: { type: 'string' },
        structure_id: { type: 'string' },
        binId: { type: 'string' },
        bin_id: { type: 'string' },
        bushels: { type: 'number' },
        bushels_bu: { type: 'number' },
      },
    },
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const machineId = stringArgAny(input, 'machineId', 'machine_id');
      const structureId =
        stringArg(input, 'structureId') ||
        stringArgAny(input, 'structure_id', 'binId', 'bin_id');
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
      // A combine unloads its onboard grain tank; a haul truck unloads its
      // cargo bed. The catalog row decides which, so the truck's advertised
      // `unload_grain` capability is reachable instead of failing the
      // grain-tank gate with no way to clear the load.
      const machineEntry = context?.catalog?.equipment.machines.find(
        (candidate) => candidate.id === machine.equipmentId,
      );
      const hasGrainTank = machine.grainTankCapacityBu !== undefined;
      const isCargoTruck =
        !hasGrainTank &&
        machineEntry?.capabilities.includes('haul') === true &&
        (machineEntry.payload_tons ?? 0) > 0;
      if (!hasGrainTank && !isCargoTruck) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: { machineId, reason: 'machine has no grain tank' },
        };
      }
      // Destination may be a bushel bin (a structure) or an owned haul truck
      // (a machine whose catalog row carries `haul` and a payload rating).
      const destination = state.structures.find(
        (candidate) => candidate.id === structureId,
      );
      const binDestination =
        destination !== undefined && destination.capacityUnit === 'bu'
          ? destination
          : undefined;
      const truck = state.machinery.machines.find(
        (candidate) =>
          candidate.machineId === structureId &&
          candidate.machineId !== machineId,
      );
      const truckEntry =
        truck === undefined || truck.equipmentId === undefined
          ? undefined
          : context?.catalog?.equipment.machines.find(
              (entry) => entry.id === truck.equipmentId,
            );
      const truckDestination =
        truck !== undefined &&
        truckEntry?.capabilities.includes('haul') === true
          ? truck
          : undefined;
      if (binDestination === undefined && truckDestination === undefined) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            structureId,
            reason:
              'a bushel-capacity storage structure or an owned haul truck must exist',
          },
        };
      }
      const requestedRaw = input['bushels'] ?? input['bushels_bu'];
      if (
        requestedRaw !== undefined &&
        (typeof requestedRaw !== 'number' ||
          !Number.isSafeInteger(requestedRaw) ||
          requestedRaw <= 0)
      ) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            field: 'bushels',
            reason: 'bushels must be a positive integer',
          },
        };
      }
      const onboardLotIds = new Set(
        state.workOrders
          .filter(
            (order) =>
              order.machineId === machineId && order.operation === 'harvest',
          )
          .map((order) => `L-${order.id}`),
      );
      // A split remainder keeps its lineage stamp, so it still resolves to the
      // harvest order that filled the tank after any number of partial unloads.
      // A lot already loaded onto a truck is not onboard any more; for a truck
      // the cargo bed itself is the source, keyed by `truckLoadMachineId`.
      const isOnboardLot = (lot: InventoryLotState): boolean =>
        isCargoTruck
          ? lot.truckLoadMachineId === machineId && lot.unit === 'bu'
          : lot.storageStructureId === undefined &&
            lot.truckLoadMachineId === undefined &&
            lot.unit === 'bu' &&
            (onboardLotIds.has(lot.id) ||
              (lot.grainTankRemainderOf !== undefined &&
                onboardLotIds.has(lot.grainTankRemainderOf)));
      const onboardBu = state.inventory
        .filter(isOnboardLot)
        .reduce((total, lot) => total + lot.quantity, 0);
      const held = isCargoTruck
        ? Math.ceil(onboardBu)
        : Math.max(0, machine.grainTankBu ?? 0);
      if (onboardBu <= 0) {
        if (held <= 0) {
          return {
            state,
            code: 'GRAIN_TANK_EMPTY',
            data: { machineId, grainTankBu: held },
          };
        }
        return {
          state,
          code: 'NO_GRAIN_TO_UNLOAD',
          data: { machineId, grainTankBu: held },
        };
      }
      const ceiling = isCargoTruck
        ? onboardBu
        : Math.max(held, Math.min(onboardBu, machine.grainTankCapacityBu ?? 0));
      // Default unload moves one tank load (capacity-bounded), so a large
      // onboard lot is drained by repeated calls rather than one over-tank move.
      const requested =
        typeof requestedRaw === 'number'
          ? requestedRaw
          : Math.min(ceiling, Math.floor(onboardBu));
      // The tank counter and the onboard lots are the same grain: the movable
      // ceiling is the tank capacity clamped to the grain actually onboard, so
      // an over-request above the tank is refused rather than minting grain.
      if (requested > ceiling + 1e-9) {
        return {
          state,
          code: 'GRAIN_TANK_EMPTY',
          data: {
            machineId,
            grainTankBu: held,
            onboardBu: Math.floor(onboardBu),
            requested,
          },
        };
      }
      if (binDestination !== undefined) {
        const occupiedBu = binOccupancyBu(state.inventory, binDestination.id);
        const availableBu = storageCapacityAvailable(
          occupiedBu,
          binDestination.capacity,
        );
        if (requested > availableBu) {
          return {
            state,
            code: 'TANK_CAPACITY',
            data: {
              structureId: binDestination.id,
              requested,
              availableBu,
            },
          };
        }
      } else if (truckDestination !== undefined) {
        // Existing load already riding on this truck counts against its payload.
        const existingTruckLoadBu = state.inventory
          .filter(
            (lot) => lot.truckLoadMachineId === truckDestination.machineId,
          )
          .reduce((total, lot) => total + lot.quantity, 0);
        const gate = haulLoadGate(
          truckDestination,
          existingTruckLoadBu + requested,
          state.clock.day,
          context?.catalog?.equipment,
          haulBushelWeightLbForCrop(
            state.inventory.find(isOnboardLot)?.productId,
          ),
        );
        if (!gate.ok) {
          return { state, code: gate.code, data: gate.data };
        }
      }
      // Move exactly what leaves the tank: never more than the request and
      // never more than the onboard lots hold.
      const targetBu = Math.min(requested, onboardBu);
      const unloadedIds = new Set<string>();
      const remainders: InventoryLotState[] = [];
      const inventory: InventoryLotState[] = [];
      let movedBu = 0;
      for (const lot of state.inventory) {
        const take = isOnboardLot(lot)
          ? Math.min(targetBu - movedBu, lot.quantity)
          : 0;
        if (take <= 0) {
          inventory.push(lot);
          continue;
        }
        const split = splitGrainLotForUnload(lot, take, [
          ...state.inventory,
          ...remainders,
        ]);
        unloadedIds.add(split.moved.id);
        movedBu += split.moved.quantity;
        if (split.remainder !== null) {
          remainders.push(split.remainder);
          inventory.push(split.remainder);
        }
        if (binDestination !== undefined) {
          // A combine-tank or truck-bed unload is bin entry: stamp the
          // storage-quality record so the Night aging clock starts here instead
          // of waiting for a second `store_grain` call on the already-binned
          // lot, and drop the truck-load stamp so it rides in the bin.
          const binnedLot = isCargoTruck
            ? (({
                truckLoadMachineId: _loadedOnTruck,
                ...rest
              }: InventoryLotState) => rest)(split.moved)
            : split.moved;
          const handlingProfile = context?.catalog?.grainHandling.profiles.find(
            (profile) =>
              profile.crop_id === binnedLot.productId ||
              profile.crop_id === marketCrop(binnedLot.productId),
          );
          const entryQuality = storageQualityAtBinEntry(
            binnedLot,
            handlingProfile?.handling_class ?? 'grain',
            state.clock,
          );
          inventory.push({
            ...binnedLot,
            storageStructureId: binDestination.id,
            ...(entryQuality === undefined
              ? {}
              : { storageQuality: entryQuality }),
          });
        } else {
          // A truck load stays unstored and carries the truck stamp so it is no
          // longer onboard the combine; a haul_grain order can pick it up by id.
          inventory.push({
            ...split.moved,
            truckLoadMachineId: truckDestination?.machineId,
          });
        }
      }
      const machines = [...state.machinery.machines];
      machines[index] = isCargoTruck
        ? machine
        : {
            ...machine,
            // The counter equals the grain still onboard, capped at tank capacity.
            grainTankBu: Math.min(
              machine.grainTankCapacityBu ?? 0,
              Math.max(0, Math.floor(onboardBu - movedBu)),
            ),
          };
      const noticeId = uniqueNoticeId(
        `NOTICE-GRAIN-UNLOADED-${state.clock.yearIndex}-${state.clock.day}-${machineId}`,
        state.notices,
      );
      return {
        state: {
          ...state,
          machinery: { machines },
          inventory,
          notices: [
            ...state.notices,
            {
              id: noticeId,
              day: state.clock.day,
              yearIndex: state.clock.yearIndex,
              phase: state.clock.phase,
              code: 'GRAIN_TANK_UNLOADED',
              message:
                `Unloaded ${movedBu} bu from ${machineId} into ` +
                `${binDestination?.id ?? truckDestination?.machineId ?? structureId}`,
            },
          ],
        },
        code: 'OK',
        data: {
          machineId,
          structureId,
          destinationKind: binDestination !== undefined ? 'bin' : 'truck',
          bushels: movedBu,
          grainTankBu: machines[index]?.grainTankBu ?? 0,
          onboardBu: Math.max(0, Math.floor(onboardBu - movedBu)),
          lotIds: [...unloadedIds],
        },
      };
    },
  },
};

/** Shared refuel tool entry constant used across machinery logistics calculations. */
export const refuelToolEntry: OrderedToolDefinition = {
  order: 73,
  tool: {
    name: 'refuel',
    domain: 'machinery',
    action: 'refuel',
    phase: 'M/A/E',
    description:
      'Refuel a machine from the 2,000 L yard tank (next-morning delivery when the yard runs short) or the elevator pump at a premium. Yard deliveries earn bulk tiers (2% from 500 L, 5% from 1,000 L). Winter grade protects cold starts; pass drainFirst: true to dispose of an existing summer tank and refill with winter grade. The 5 L fuel reserve is a floor on the machine\'s own tank, not on the yard stock: the yard tank may draw down to 0 L and then triggers the next-morning delivery.',
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const machineId = stringArg(input, 'machineId');
      const litres = numberArg(input, 'litres', 0);
      if (!Number.isSafeInteger(litres) || litres <= 0) {
        return { state, code: 'VALIDATION_ERROR', data: { litres } };
      }
      const source = stringArg(input, 'source') || 'yard';
      if (source !== 'yard' && source !== 'pump') {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: { field: 'source', source },
        };
      }
      // A caller grade is a request label, never fuel truth: a yard draw
      // settles winter protection from the grade stamped on the lots it
      // actually consumes, and the label is echoed in ignoredArgs.
      const callerGrade = stringArg(input, 'grade');
      if (
        callerGrade.length > 0 &&
        callerGrade !== 'summer' &&
        callerGrade !== 'winter'
      ) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: { field: 'grade', grade: callerGrade },
        };
      }
      const ignoredArgs: readonly string[] =
        callerGrade.length === 0 ? [] : ['grade'];
      // The elevator pump sells a fresh load with no persisted lot behind it,
      // so its grade remains the caller's purchase choice; the catalog still
      // leaves the winter blend premium unspecified.
      const pumpGrade: DieselGrade =
        callerGrade === 'winter' ? 'winter' : 'summer';
      // One shared quote for every diesel path: catalog base when published,
      // then the fuel supply-shock multiplier and the macro coupling used by
      // placeInputOrder. The published 120c/L base is only the fallback.
      const dieselProduct = context?.catalog?.products.products.find(
        (product) => product.id === 'diesel',
      );
      const dieselQuote = dieselQuoteBreakdown({
        catalogProduct: dieselProduct,
        supplyShocks: state.supplyShocks,
        market: state.market,
        yearIndex: state.clock.yearIndex,
        day: state.clock.day,
      });
      const dieselCentsPerL = dieselQuote.quoteCentsPerL;
      // Delivery fee, pump premium and bulk tiers come from the diesel product
      // row and its supplier policy, falling back to the published constants.
      const dieselPricing: FuelDeliveryPricingConfig =
        fuelDeliveryPricingConfig(
          dieselProduct,
          context?.catalog?.products.supplier_policies.find(
            (policy) => policy.id === dieselProduct?.supplier_id,
          ),
        );
      // Supply-shock rationing caps every diesel purchase path, not only
      // `order_input`: the same active-shock rationing cap and substitute
      // recovery that `placeInputOrder` applies to diesel now caps the yard
      // delivery and the elevator pump before capacity or cash is touched.
      const activeShocks = activeSupplyShocks(state.supplyShocks?.records, {
        yearIndex: state.clock.yearIndex,
        day: state.clock.day,
      });
      const rationingPct = supplyShockRationingPct(
        activeShocks,
        'fuel',
        'diesel',
        {
          yearIndex: state.clock.yearIndex,
          day: state.clock.day,
        },
      );
      const fuelSubstitutes = supplyShockSubstitutes(
        activeShocks,
        'fuel',
        'diesel',
      );
      const rationed = rationedSupplyQuantity({
        desiredQuantity: litres,
        rationingPct,
        ...(fuelSubstitutes.length === 0
          ? {}
          : { substitutes: fuelSubstitutes }),
      });
      const fulfilledLitres = Math.max(
        0,
        Math.floor(rationed.availableQuantity),
      );
      if (fulfilledLitres <= 0) {
        return {
          state,
          code: 'STOCK_OUT',
          data: {
            machineId: machineId.length === 0 ? null : machineId,
            requestedQuantity: litres,
            fulfilledQuantity: 0,
            rationingPct,
            reason: 'fuel supply is fully rationed by an active supply shock',
            enablingTool: 'get_supply_shocks',
          },
        };
      }
      const rationedShort = fulfilledLitres < litres;
      const rationingReadout = rationedShort
        ? {
            rationingPct,
            substituteUsed: rationed.substituteUsed,
            requestedQuantity: litres,
            fulfilledQuantity: fulfilledLitres,
          }
        : {};
      // Yard-tank restock without a machine: next-morning diesel delivery.
      // Yard deliveries arrive summer-grade, so a caller grade is disclosed
      // as ignored instead of silently dropped.
      if (machineId.length === 0) {
        if (source === 'pump') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'source',
              source,
              reason:
                'pump refuelling requires machineId; omit source or use yard for a yard delivery',
              enablingTool: 'refuel',
            },
          };
        }
        const ordered = orderYardFuel(
          state,
          fulfilledLitres,
          dieselCentsPerL,
          dieselPricing,
          dieselQuote,
        );
        return {
          ...ordered,
          code:
            ordered.code === 'OK' && rationedShort
              ? 'PARTIAL_FILL'
              : ordered.code,
          data: {
            ...asRecord(ordered.data),
            ...rationingReadout,
            ...(ignoredArgs.length === 0 ? {} : { ignoredArgs }),
          },
        };
      }
      const index = state.machinery.machines.findIndex(
        (candidate) => candidate.machineId === machineId,
      );
      if (index < 0) {
        return { state, code: 'UNKNOWN_ID', data: { machineId } };
      }
      const machine = state.machinery.machines[index];
      if (machine === undefined) {
        return { state, code: 'UNKNOWN_ID', data: { machineId } };
      }
      // Implements burn through their tractor and publish a null catalog
      // capacity. Refusing them here keeps them out of the on-board fuel and
      // cold-exposure regime; a machine with a stamped capacity (or a legacy
      // caller with no catalog) keeps its previous tank behaviour.
      const catalogCapacity = catalogFuelCapacity(context, machine.equipmentId);
      const catalogEntry = context?.catalog?.equipment.machines.find(
        (item) => item.id === machine.equipmentId,
      );
      if (
        machine.fuelCapacityL === undefined &&
        catalogEntry !== undefined &&
        catalogEntry.fuel_capacity_l === null
      ) {
        return {
          state,
          code: 'POWER_UNIT_REQUIRED',
          data: {
            machineId,
            equipmentId: machine.equipmentId ?? null,
            reason:
              'this implement has no on-board fuel tank; refuel its tractor power unit',
            enablingTool: 'refuel',
          },
        };
      }
      const capacity =
        machine.fuelCapacityL ?? catalogCapacity ?? defaultFuelCapacityL();
      // `drainFirst` lets an agent swap a full summer tank for winter grade:
      // the undrawn fuel is disposed of at the quoted diesel price (posted to
      // fuel_expense/cash), then the tank refills from an empty basis.
      const drainFirst = input['drainFirst'] === true;
      let baseState = state;
      let tankBefore = machine.fuelTankL ?? 0;
      let disposalCents = 0;
      let drainedLitres = 0;
      if (drainFirst && tankBefore > 0) {
        disposalCents = Math.round(tankBefore * dieselCentsPerL);
        if (state.finance.cashCents < disposalCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              enablingTool: 'borrow_operating_line',
              requiredCents: disposalCents,
              cashCents: state.finance.cashCents,
            },
          };
        }
        const ledger = postLedgerEntry(
          state.ledger,
          state.clock,
          `Drain fuel ${machineId}`,
          [
            {
              accountId: 'fuel_expense',
              direction: 'debit',
              amountCents: disposalCents,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: disposalCents,
            },
          ],
        );
        drainedLitres = tankBefore;
        baseState = {
          ...state,
          ledger,
          finance: {
            ...state.finance,
            cashCents: accountBalanceCents(ledger, 'cash'),
          },
          machinery: {
            machines: state.machinery.machines.map((candidate, i) =>
              i === index
                ? { ...candidate, fuelTankL: 0, winterDiesel: false }
                : candidate,
            ),
          },
        };
        tankBefore = 0;
      }
      const currentMachine = baseState.machinery.machines[index] ?? machine;
      const space = capacity - tankBefore;
      if (space <= 0) {
        return {
          state: baseState,
          code: 'TANK_FULL',
          data: {
            machineId,
            fuelTankL: tankBefore,
            capacity,
            reason:
              'a full tank cannot take a fuel load; burn fuel or refuel with drainFirst to switch grade',
            enablingTool: 'refuel',
            note: 'pass drainFirst: true to dispose of the current tank and refill with winter grade',
            ...(drainedLitres > 0 ? { drainedLitres, disposalCents } : {}),
          },
        };
      }
      const fillResult = refuelTank(
        tankBefore,
        fulfilledLitres,
        capacity,
        true,
      );
      if (!fillResult.ok) {
        return {
          state: baseState,
          code: 'TANK_OVERFILL',
          data: {
            machineId,
            requestedL: fulfilledLitres,
            spaceL: space,
            capacityL: capacity,
            fuelTankL: tankBefore,
            overflowL: fillResult.overflowL,
            reason:
              'the requested litres exceed the remaining tank capacity; refuel no more than spaceL',
            enablingTool: 'refuel',
            ...(drainedLitres > 0 ? { drainedLitres, disposalCents } : {}),
          },
        };
      }
      const fill = fillResult.litres - tankBefore;
      if (source === 'pump') {
        const pumpPremium = dieselPricing.pumpPremiumCentsPerL;
        const costCents = Math.round(fill * (dieselCentsPerL + pumpPremium));
        if (baseState.finance.cashCents < costCents) {
          return {
            state: baseState,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              enablingTool: 'borrow_operating_line',
              requiredCents: costCents,
              cashCents: baseState.finance.cashCents,
            },
          };
        }
        const ledger = postLedgerEntry(
          baseState.ledger,
          baseState.clock,
          `Refuel ${machineId} (pump)`,
          [
            {
              accountId: 'fuel_expense',
              direction: 'debit',
              amountCents: costCents,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: costCents,
            },
          ],
        );
        const machines = [...baseState.machinery.machines];
        const winterAfterFill = tankWinterDieselAfterFill(
          tankBefore,
          currentMachine.winterDiesel === true,
          fill,
          pumpGrade,
        );
        machines[index] = stampMachineFuelQuality(
          {
            ...currentMachine,
            fuelCapacityL: capacity,
            fuelTankL:
              Math.round(refuelTank(0, tankBefore + fill, capacity) * 100) /
              100,
            winterDiesel: winterAfterFill,
            // Winter grade is the start-risk mitigation: drop the stale stamp so
            // the status and alert stop reporting a risk the fuel just removed.
            ...(winterAfterFill ? { coldStartRiskPct: 0 } : {}),
          },
          pumpGrade,
          0,
        );
        const tankAfter = machines[index]?.fuelTankL ?? tankBefore;
        return {
          state: {
            ...baseState,
            ledger,
            finance: {
              ...baseState.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            },
            machinery: { machines },
          },
          code: rationedShort ? 'PARTIAL_FILL' : 'OK',
          data: {
            machineId,
            litres: fill,
            costCents: costCents + disposalCents,
            source,
            grade: pumpGrade,
            fuelTankL: tankAfter,
            fuelReserveL: FUEL_TANK_RESERVE_L,
            usableL: Math.max(
              0,
              Math.round((tankAfter - FUEL_TANK_RESERVE_L) * 100) / 100,
            ),
            effectiveCentsPerL:
              fill > 0 ? Math.round((costCents / fill) * 100) / 100 : 0,
            fuelPricing: {
              ...dieselQuote,
              deliveryFeeCentsPerL: 0,
              pumpPremiumCentsPerL: pumpPremium,
              bulkDiscountRate: 0,
              deliveredCentsPerL: dieselCentsPerL + pumpPremium,
            },
            ledgerPostingId: ledger.postings.at(-1)?.id ?? null,
            winterDiesel: winterAfterFill,
            ...rationingReadout,
            ...(drainedLitres > 0 ? { drainedLitres, disposalCents } : {}),
          },
        };
      }
      // Yard source: draw the tank down FIFO, then schedule next-morning
      // delivery for any shortfall.
      const yardTank = baseState.structures.find(
        (item) => item.id === 'fuel_tank',
      );
      if (yardTank === undefined) {
        return {
          state: baseState,
          code: 'FUEL_TANK_MISSING',
          data: {
            machineId,
            structureId: 'fuel_tank',
            enablingTool: 'get_structure_status',
            reason:
              'the yard fuel_tank structure is missing; no yard stock or delivery can settle without it',
          },
        };
      }
      const yardCapacityL =
        yardTank.capacity > 0 ? yardTank.capacity : YARD_TANK_CAPACITY_L;
      const yardStock = yardDieselLitres(baseState);
      const fromYard = Math.min(fill, yardStock);
      const shortfall = fill - fromYard;
      const pendingIncoming = pendingFuelLitres(baseState);
      const yardAfter = yardStock - fromYard;
      if (yardAfter + pendingIncoming + shortfall > yardCapacityL + 1e-9) {
        return {
          state: baseState,
          code: 'TANK_CAPACITY',
          data: {
            capacityL: yardCapacityL,
            onHandL: yardStock,
            incomingL: pendingIncoming,
            requestedL: litres,
          },
        };
      }
      const deliveryCost = fuelDeliveryCostCents(shortfall, dieselCentsPerL, {
        deliveryFeeCentsPerL: dieselPricing.deliveryFeeCentsPerL,
        bulkTiers: dieselPricing.bulkTiers,
      });
      if (baseState.finance.cashCents < deliveryCost) {
        return {
          state: baseState,
          code: 'INSUFFICIENT_FUNDS',
          data: {
            enablingTool: 'borrow_operating_line',
            requiredCents: deliveryCost,
            cashCents: baseState.finance.cashCents,
          },
        };
      }
      const { inventory, consumedValueCents, drawnLots } = consumeDiesel(
        baseState.inventory,
        fromYard,
      );
      const gatedDraw = drawnLots.find((drawn) => {
        const lot = baseState.inventory.find(
          (candidate) => candidate.id === drawn.lotId,
        );
        return (
          lot !== undefined &&
          !fuelLotExitGate(lot, { requireWinter: pumpGrade === 'winter' })
            .allowed
        );
      });
      if (gatedDraw !== undefined) {
        const gatedLot = baseState.inventory.find(
          (candidate) => candidate.id === gatedDraw.lotId,
        );
        const gate =
          gatedLot === undefined
            ? undefined
            : fuelLotExitGate(gatedLot, {
                requireWinter: pumpGrade === 'winter',
              });
        return {
          state: baseState,
          code: gate?.code ?? FUEL_CONTAMINATED_CODE,
          data: {
            machineId,
            lotId: gatedDraw.lotId,
            reason:
              gate?.detail ?? 'diesel lot refused by the shared fuel exit gate',
            enablingTool: 'get_inventory',
            ...(ignoredArgs.length === 0 ? {} : { ignoredArgs }),
          },
        };
      }
      const ungraded = drawnLots.find((drawn) => drawn.grade === null);
      if (ungraded !== undefined) {
        return {
          state: baseState,
          code: 'VALIDATION_ERROR',
          data: {
            field: 'grade',
            lotId: ungraded.lotId,
            productId: 'diesel',
            reason:
              'drawn diesel lot has no persisted fuel grade; refusing to assume summer or winter',
            enablingTool: 'get_inventory',
            ...(ignoredArgs.length === 0 ? {} : { ignoredArgs }),
          },
        };
      }
      // Mixed yard stock protects nothing: winter is stamped only when every
      // litre drawn came from a winter-grade lot and the tank held no summer.
      const drawnGrade: DieselGrade | null =
        drawnLots.length === 0
          ? null
          : drawnLots.every((drawn) => drawn.grade === 'winter')
            ? 'winter'
            : 'summer';
      const yardWinterAfterFill =
        fromYard > 0
          ? tankWinterDieselAfterFill(
              tankBefore,
              currentMachine.winterDiesel === true,
              fromYard,
              drawnGrade ?? 'summer',
            )
          : false;
      // Contamination share of the drawn litres (0..100): the persisted
      // quality stamp that moves the next burn's `fuelQualityUpliftPct`.
      const drawnContaminationPct =
        fromYard > 0
          ? Math.round(
              (drawnLots.reduce((total, drawn) => {
                const lot = baseState.inventory.find(
                  (candidate) => candidate.id === drawn.lotId,
                );
                const share =
                  lot === undefined ? 0 : fuelLotContaminationShare(lot);
                return total + drawn.litres * share * 100;
              }, 0) /
                fromYard) *
                100,
            ) / 100
          : 0;
      let next: typeof state = {
        ...baseState,
        inventory,
        machinery: {
          machines: baseState.machinery.machines.map(
            (candidate, candidateIndex) => {
              if (candidateIndex !== index) return candidate;
              const filled = {
                ...candidate,
                fuelCapacityL: capacity,
                fuelTankL:
                  Math.round(
                    refuelTank(0, tankBefore + fromYard, capacity) * 100,
                  ) / 100,
                ...(fromYard > 0
                  ? {
                      winterDiesel: yardWinterAfterFill,
                      ...(yardWinterAfterFill ? { coldStartRiskPct: 0 } : {}),
                    }
                  : {}),
              };
              return fromYard > 0 && drawnGrade !== null
                ? stampMachineFuelQuality(
                    filled,
                    drawnGrade,
                    drawnContaminationPct,
                  )
                : filled;
            },
          ),
        },
      };
      if (consumedValueCents > 0) {
        const ledger = postLedgerEntry(
          next.ledger,
          next.clock,
          `Refuel ${machineId} (yard)`,
          [
            {
              accountId: 'fuel_expense',
              direction: 'debit',
              amountCents: consumedValueCents,
            },
            {
              accountId: 'inventory',
              direction: 'credit',
              amountCents: consumedValueCents,
            },
          ],
        );
        next = { ...next, ledger };
      }
      let delivery: {
        readonly id: string;
        readonly dueDay: number;
        readonly dueYearIndex: number;
        readonly litres: number;
        readonly costCents: number;
      } | null = null;
      if (shortfall > 0) {
        if (deliveryOutsideHorizon(state.clock)) {
          return {
            state,
            code: 'LIMIT_REACHED',
            data: {
              reason: 'next-morning delivery falls outside the session horizon',
              ...nextMorning(state.clock.yearIndex, state.clock.day),
              shortfallL: shortfall,
            },
          };
        }
        const order = scheduleFuelDelivery(
          next,
          shortfall,
          machineId,
          dieselCentsPerL,
          dieselPricing,
          dieselQuote,
        );
        next = order.state;
        delivery = order.delivery;
      }
      const tankAfter = next.machinery.machines[index]?.fuelTankL ?? null;
      const postedCostCents =
        consumedValueCents + (delivery?.costCents ?? 0) + disposalCents;
      const deliveryOnly = fromYard === 0 && shortfall > 0;
      return {
        state: next,
        code: rationedShort
          ? 'PARTIAL_FILL'
          : deliveryOnly
            ? 'FUEL_DELIVERY_SCHEDULED'
            : 'OK',
        data: {
          machineId,
          litres: fromYard,
          costCents: postedCostCents,
          source,
          grade: drawnGrade,
          ...(ignoredArgs.length === 0 ? {} : { ignoredArgs }),
          ...rationingReadout,
          yardDrawnL: fromYard,
          ...(shortfall > 0 ? { pendingDeliveryL: shortfall } : {}),
          ...(deliveryOnly
            ? {
                enablingTool: 'refuel',
                reason:
                  'yard diesel is empty; a delivery is scheduled for next morning and the machine tank is unchanged — refuel again after it arrives',
              }
            : {}),
          delivery,
          quotedDeliveryCents: delivery?.costCents ?? 0,
          consumedBookCents: consumedValueCents,
          effectiveCentsPerL:
            fromYard > 0
              ? Math.round((consumedValueCents / fromYard) * 100) / 100
              : 0,
          fuelPricing: {
            ...dieselQuote,
            deliveryFeeCentsPerL: dieselPricing.deliveryFeeCentsPerL,
            bulkDiscountRate:
              shortfall > 0
                ? fuelBulkDiscountRate(shortfall, dieselPricing.bulkTiers)
                : 0,
            deliveredCentsPerL:
              Math.round(
                (dieselCentsPerL + dieselPricing.deliveryFeeCentsPerL) *
                  (1 -
                    (shortfall > 0
                      ? fuelBulkDiscountRate(shortfall, dieselPricing.bulkTiers)
                      : 0)) *
                  100,
              ) / 100,
          },
          ledgerPostingId:
            next.ledger.postings.at(-1)?.id ??
            state.ledger.postings.at(-1)?.id ??
            null,
          fuelReserveL: FUEL_TANK_RESERVE_L,
          usableL:
            tankAfter === null
              ? 0
              : Math.max(
                  0,
                  Math.round((tankAfter - FUEL_TANK_RESERVE_L) * 100) / 100,
                ),
          fuelTankL: tankAfter,
          winterDiesel: next.machinery.machines[index]?.winterDiesel === true,
          ...(drainedLitres > 0 ? { drainedLitres, disposalCents } : {}),
        },
      };
    },
  },
};

/* ---------------- 09 fuel-logistics helpers (module scope) ---------------- */

type MachineryFarmState = import('../../engine/state/types.ts').FarmState;

/** Yard diesel on hand in litres across all diesel lots. */
export function yardDieselLitres(
  state: Pick<MachineryFarmState, 'inventory'>,
): number {
  return state.inventory
    .filter((lot) => lot.productId === 'diesel')
    .reduce((total, lot) => total + lot.quantity, 0);
}

/** Diesel litres already inbound on scheduled fuel or input deliveries. */
function pendingFuelLitres(
  state: Pick<MachineryFarmState, 'scheduled'>,
): number {
  return state.scheduled
    .filter(
      (item) =>
        item.productId === 'diesel' &&
        (item.kind === 'fuel_delivery' || item.kind === 'input_delivery'),
    )
    .reduce((total, item) => total + (item.quantity ?? 0), 0);
}

/** Next-morning arrival for a fuel order placed now. */
function nextMorning(
  yearIndex: number,
  day: number,
): { readonly dueYearIndex: number; readonly dueDay: number } {
  if (day >= DAYS_PER_CROP_YEAR) {
    return { dueYearIndex: yearIndex + 1, dueDay: 1 };
  }
  return { dueYearIndex: yearIndex, dueDay: day + 1 };
}

/**
 * A prepaid delivery is claimable only inside the current session year.
 * Purpose: a day-365 order would come due in year 2 and never settle inside a
 * one-year run, leaving cash in `prepaid_expenses` with no diesel lot. Owner:
 * machinery logistics. Sync: uses the same `nextMorning` ordinal as scheduling.
 */
function deliveryOutsideHorizon(clock: {
  readonly yearIndex: number;
  readonly day: number;
}): boolean {
  return nextMorning(clock.yearIndex, clock.day).dueYearIndex > clock.yearIndex;
}

/**
 * Catalog tank size for an equipment id: a null means "no tank", never "unknown",
 * so callers fail closed; implements burn through their tractor.
 */
function catalogFuelCapacity(
  context:
    | {
        readonly catalog?: {
          readonly equipment: {
            readonly machines: readonly {
              readonly id: string;
              readonly kind: string;
              readonly tier: string;
              readonly fuel_l_per_hour: number | null;
              readonly fuel_l_per_km: number | null;
              readonly fuel_capacity_l: number | null;
            }[];
          };
        };
      }
    | undefined,
  equipmentId: string | undefined,
): number | null {
  if (equipmentId === undefined || context?.catalog === undefined) return null;
  return fuelCapacityFor(equipmentId, context.catalog.equipment);
}

/** Schedules a prepaid next-morning yard delivery, returning the new state. */
export function scheduleFuelDelivery(
  state: MachineryFarmState,
  litres: number,
  machineId: string,
  dieselCentsPerL: number = DIESEL_PRICE_CENTS_PER_L,
  pricing: FuelDeliveryPricingConfig = fuelDeliveryPricingConfig(),
): {
  readonly state: MachineryFarmState;
  readonly delivery: {
    readonly id: string;
    readonly dueDay: number;
    readonly dueYearIndex: number;
    readonly litres: number;
    readonly costCents: number;
    readonly discountRate: number;
    readonly discountCents: number;
  };
} {
  const { dueYearIndex, dueDay } = nextMorning(
    state.clock.yearIndex,
    state.clock.day,
  );
  const grossCents = litres * (dieselCentsPerL + pricing.deliveryFeeCentsPerL);
  const costCents = fuelDeliveryCostCents(litres, dieselCentsPerL, {
    deliveryFeeCentsPerL: pricing.deliveryFeeCentsPerL,
    bulkTiers: pricing.bulkTiers,
  });
  const discountRate = fuelBulkDiscountRate(litres, pricing.bulkTiers);
  const id = uniqueNoticeId(
    `FUEL-${machineId}-${state.clock.ticks}`,
    state.scheduled,
  );
  const lotId = uniqueNoticeId(
    `FUEL-LOT-${state.clock.ticks}-${machineId}`,
    state.inventory,
  );
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    `Order fuel delivery ${id}`,
    [
      {
        accountId: 'prepaid_expenses',
        direction: 'debit',
        amountCents: costCents,
      },
      { accountId: 'cash', direction: 'credit', amountCents: costCents },
    ],
  );
  return {
    state: {
      ...state,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      scheduled: [
        ...state.scheduled,
        {
          id,
          dueDay,
          dueYearIndex,
          kind: 'fuel_delivery',
          amountCents: costCents,
          productId: 'diesel',
          quantity: litres,
          unit: 'L',
          inventoryLotId: lotId,
          supplierId: 'fuel-depot',
        },
      ],
    },
    delivery: {
      id,
      dueDay,
      dueYearIndex,
      litres,
      costCents,
      discountRate,
      discountCents: Math.round(grossCents - costCents),
    },
  };
}

/** Yard-tank restock path for refuel without a machine id. */
function orderYardFuel(
  state: MachineryFarmState,
  litres: number,
  dieselCentsPerL: number = DIESEL_PRICE_CENTS_PER_L,
  pricing: FuelDeliveryPricingConfig = fuelDeliveryPricingConfig(),
  quote?: {
    readonly catalogBaseCentsPerL: number;
    readonly shockMultiplier: number;
    readonly macroMovePct: number;
    readonly quoteCentsPerL: number;
  },
): {
  readonly state: MachineryFarmState;
  readonly code: string;
  readonly data: unknown;
} {
  if (deliveryOutsideHorizon(state.clock)) {
    const due = nextMorning(state.clock.yearIndex, state.clock.day);
    return {
      state,
      code: 'LIMIT_REACHED',
      data: {
        reason: 'next-morning delivery falls outside the session horizon',
        ...due,
      },
    };
  }
  const yardTank = state.structures.find((item) => item.id === 'fuel_tank');
  if (yardTank === undefined) {
    return {
      state,
      code: 'FUEL_TANK_MISSING',
      data: {
        structureId: 'fuel_tank',
        enablingTool: 'get_structure_status',
        reason:
          'the yard fuel_tank structure is missing; no diesel delivery can be scheduled without it',
      },
    };
  }
  const yardCapacityL =
    yardTank.capacity > 0 ? yardTank.capacity : YARD_TANK_CAPACITY_L;
  const onHand = yardDieselLitres(state);
  const incoming = pendingFuelLitres(state);
  if (onHand + incoming + litres > yardCapacityL + 1e-9) {
    return {
      state,
      code: 'TANK_CAPACITY',
      data: {
        capacityL: yardCapacityL,
        onHandL: onHand,
        incomingL: incoming,
        requestedL: litres,
        structureId: 'fuel_tank',
        structureCondition:
          state.structures.find((item) => item.id === 'fuel_tank')?.condition ??
          null,
        structureCapacityL:
          state.structures.find((item) => item.id === 'fuel_tank')?.capacity ??
          null,
      },
    };
  }
  const costCents = fuelDeliveryCostCents(litres, dieselCentsPerL, {
    deliveryFeeCentsPerL: pricing.deliveryFeeCentsPerL,
    bulkTiers: pricing.bulkTiers,
  });
  if (state.finance.cashCents < costCents) {
    return {
      state,
      code: 'INSUFFICIENT_FUNDS',
      data: {
        enablingTool: 'borrow_operating_line',
        requiredCents: costCents,
        cashCents: state.finance.cashCents,
      },
    };
  }
  const { state: next, delivery } = scheduleFuelDelivery(
    state,
    litres,
    'YARD',
    dieselCentsPerL,
    pricing,
  );
  const discountRate = delivery.discountRate;
  return {
    state: next,
    code: 'OK',
    data: {
      machineId: null,
      litres: delivery.litres,
      costCents: delivery.costCents,
      discountRate: delivery.discountRate,
      discountCents: delivery.discountCents,
      source: 'delivery',
      grade: 'summer',
      delivery,
      yardCapacityL,
      yardOnHandL: onHand,
      fuelPricing: {
        ...(quote ?? {
          catalogBaseCentsPerL: DIESEL_PRICE_CENTS_PER_L,
          shockMultiplier: 1,
          macroMovePct: 0,
          quoteCentsPerL: dieselCentsPerL,
        }),
        deliveryFeeCentsPerL: pricing.deliveryFeeCentsPerL,
        bulkDiscountRate: discountRate,
        deliveredCentsPerL:
          Math.round(
            (dieselCentsPerL + pricing.deliveryFeeCentsPerL) *
              (1 - discountRate) *
              100,
          ) / 100,
      },
    },
  };
}

/** Diesel grade authority: the persisted lot stamp, never a caller label. */
type DieselGrade = 'summer' | 'winter';

/**
 * Grade of the resulting tank after adding fuel. Purpose: a winter top-up
 * cannot re-stamp a summer tank as winter-protected, so winter protection is
 * set only when every litre in the tank is winter grade. Owner: machinery
 * logistics. Sync: the pump and yard refuel paths both call this helper.
 */
function tankWinterDieselAfterFill(
  tankBeforeL: number,
  existingWinter: boolean,
  fillL: number,
  addedGrade: DieselGrade,
): boolean {
  if (fillL <= 0) return existingWinter;
  if (tankBeforeL <= 0) return addedGrade === 'winter';
  return existingWinter && addedGrade === 'winter';
}

/**
 * Persisted fuel grade on a diesel lot. Purpose: refuel must settle winter
 * protection from the stock it actually burns, so the diesel-specific
 * `fuelGrade` stamp wins and a generic `grade` counts only when it is exactly
 * a fuel grade. Owner: machinery logistics. Sync: an unrecognised or absent
 * stamp returns null so the caller fails closed instead of assuming summer.
 */
function persistedFuelGrade(lot: {
  readonly fuelGrade?: 'summer' | 'winter';
  readonly grade?: string | null;
}): DieselGrade | null {
  if (lot.fuelGrade === 'summer' || lot.fuelGrade === 'winter') {
    return lot.fuelGrade;
  }
  if (lot.grade === 'summer' || lot.grade === 'winter') {
    return lot.grade;
  }
  return null;
}

/**
 * Draws diesel FIFO from yard lots, returning remaining lots, book value and
 * the persisted grade of each lot actually drawn. Purpose: refuel derives
 * winterDiesel from this record rather than from the caller's `grade`. Owner:
 * machinery logistics. Sync: `drawnLots` holds one entry per consumed lot in
 * draw order, with a null grade when the lot carries no persisted fuel grade.
 */
export function consumeDiesel(
  inventory: MachineryFarmState['inventory'],
  litres: number,
): {
  readonly inventory: MachineryFarmState['inventory'];
  readonly consumedValueCents: number;
  readonly drawnLots: readonly {
    readonly lotId: string;
    readonly litres: number;
    readonly grade: DieselGrade | null;
  }[];
} {
  let remaining = litres;
  let consumedValueCents = 0;
  const drawnLots: {
    readonly lotId: string;
    readonly litres: number;
    readonly grade: DieselGrade | null;
  }[] = [];
  const next: MachineryFarmState['inventory'][number][] = [];
  for (const lot of inventory) {
    if (lot.productId !== 'diesel' || remaining <= 1e-9) {
      next.push(lot);
      continue;
    }
    const take = Math.min(lot.quantity, remaining);
    remaining -= take;
    if (take > 1e-9) {
      drawnLots.push({
        lotId: lot.id,
        litres: take,
        grade: persistedFuelGrade(lot),
      });
    }
    const takenValue =
      lot.quantity <= 1e-9
        ? 0
        : lot.quantity <= take + 1e-9
          ? lot.valueCents
          : Math.round((lot.valueCents * take) / lot.quantity);
    consumedValueCents += takenValue;
    if (lot.quantity - take > 1e-9) {
      next.push({
        ...lot,
        quantity: lot.quantity - take,
        valueCents: lot.valueCents - takenValue,
      });
    }
  }
  return { inventory: next, consumedValueCents, drawnLots };
}

/** Authoritative winter lay-up setter: delegates to the shared engine command. */
export const layUpToolEntry: OrderedToolDefinition = {
  order: 72.8,
  tool: {
    name: 'lay_up_machine',
    domain: 'machinery',
    action: 'lay_up_machine',
    phase: 'M/A/E',
    description:
      'Fog and store one machine for the winter. Posts the storage-prep cost and stamps laidUp for this crop year so overnight cold-soak cannot damage it; for a sprayer the storage seam also records a drained tank and segregated chemicals (sprayerLayUp), and the existing laid-up gate blocks spraying for that year.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        machineId: { type: 'string' },
        machine_id: { type: 'string' },
        structureId: { type: 'string' },
        structure_id: { type: 'string' },
        dry_run: { type: 'boolean' },
      },
    },
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const machineId = stringArgAny(input, 'machineId', 'machine_id');
      const structureId = stringArgAny(input, 'structureId', 'structure_id');
      const machine = state.machinery.machines.find(
        (candidate) => candidate.machineId === machineId,
      );
      if (machine === undefined) {
        return { state, code: 'UNKNOWN_MACHINE', data: { machineId } };
      }
      if (
        context?.catalog !== undefined &&
        machine.equipmentId !== undefined &&
        !context.catalog.equipment.machines.some(
          (entry) => entry.id === machine.equipmentId,
        )
      ) {
        return {
          state,
          code: 'UNKNOWN_IMPLEMENT',
          data: { machineId, equipmentId: machine.equipmentId },
        };
      }
      const result = applyMachineLayUp(state, state.clock, {
        machineId,
        structureId,
        reason: 'manual',
        ...(context?.seed === undefined ? {} : { seed: context.seed }),
      });
      return {
        state: result.state,
        code: result.code,
        data: result.data,
      };
    },
  },
};

/**
 * Return-to-service alias of `draw_machine_from_layup`: clears every stamp the
 * dispatch gate reads without charging a second storage fee; an unlaid
 * machine is untouched on rejection.
 */
export const unLayUpToolEntry: OrderedToolDefinition = {
  order: 72.85,
  tool: {
    name: 'unlay_machine',
    domain: 'machinery',
    action: 'unlay_machine',
    phase: 'M/A/E',
    description:
      'Bring a laid-up machine back into service without a second storage charge. Clears the laidUp stamp and its year for this machine only, so a winter roll order can be dispatched again; a machine that is not laid up is refused.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        machineId: { type: 'string' },
        machine_id: { type: 'string' },
        dry_run: { type: 'boolean' },
      },
    },
    invoke: (state, args) => {
      const input = asRecord(args);
      const machineId = stringArgAny(input, 'machineId', 'machine_id');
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
      if (machine.laidUp !== true) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: { machineId, reason: 'machine is not laid up' },
        };
      }
      const {
        laidUp: _laidUp,
        layUpRequested: _layUpRequested,
        layUpStructureId: _layUpStructureId,
        layUpYearIndex: _layUpYearIndex,
        layUpThroughYearIndex: _layUpThroughYearIndex,
        layUpDay: _layUpDay,
        sprayerLayUp: _sprayerLayUp,
        ...unstored
      } = machine;
      void _laidUp;
      void _layUpRequested;
      void _layUpStructureId;
      void _layUpYearIndex;
      void _layUpThroughYearIndex;
      void _layUpDay;
      void _sprayerLayUp;
      const machines = [...state.machinery.machines];
      machines[index] = unstored;
      return {
        state: {
          ...state,
          machinery: { machines },
          notices: [
            ...state.notices,
            {
              id: uniqueNoticeId(
                `NOTICE-UNLAY-${state.clock.yearIndex}-${state.clock.day}-${machineId}`,
                state.notices,
              ),
              day: state.clock.day,
              yearIndex: state.clock.yearIndex,
              phase: state.clock.phase,
              code: 'MACHINE_UNLAID_UP',
              message: `Machine ${machineId} returned to service`,
            },
          ],
        },
        code: 'OK',
        data: { machineId, costCents: 0 },
      };
    },
  },
};

/**
 * Free draw-out of a laid-up machine. Purpose: the agent needs a recovery step
 * that restores field availability without a second storage charge or a
 * condition change. Owner: machinery logistics. Sync: clears every stamp read
 * by lay-up, cold-exposure and work-order gates and leaves all economics
 * fields untouched.
 */
export const drawMachineFromLayupToolEntry: OrderedToolDefinition = {
  order: 72.86,
  tool: {
    name: 'draw_machine_from_layup',
    domain: 'machinery',
    action: 'draw_machine_from_layup',
    phase: 'M/A/E',
    description:
      'Draw a laid-up machine back out of covered storage without a second storage charge. Clears laidUp, its year stamps and the shed reference; condition and resale are untouched.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        machineId: { type: 'string' },
        machine_id: { type: 'string' },
      },
    },
    invoke: (state, args) => {
      const input = asRecord(args);
      const machineId = stringArgAny(input, 'machineId', 'machine_id');
      const index = state.machinery.machines.findIndex(
        (machine) => machine.machineId === machineId,
      );
      const machine = state.machinery.machines[index];
      if (machine === undefined) {
        return { state, code: 'UNKNOWN_MACHINE', data: { machineId } };
      }
      if (machine.laidUp !== true) {
        return {
          state,
          code: 'ALREADY_DRAWN_OUT',
          data: { machineId, reason: 'machine is not laid up' },
        };
      }
      const {
        laidUp: _laidUp,
        layUpRequested: _layUpRequested,
        layUpStructureId: _layUpStructureId,
        layUpYearIndex: _layUpYearIndex,
        layUpThroughYearIndex: _layUpThroughYearIndex,
        layUpDay: _layUpDay,
        sprayerLayUp: _sprayerLayUp,
        ...drawn
      } = machine;
      void _laidUp;
      void _layUpRequested;
      void _layUpStructureId;
      void _layUpYearIndex;
      void _layUpThroughYearIndex;
      void _layUpDay;
      void _sprayerLayUp;
      const machines = [...state.machinery.machines];
      machines[index] = drawn;
      return {
        state: {
          ...state,
          machinery: { machines },
          notices: [
            ...state.notices,
            {
              id: uniqueNoticeId(
                `NOTICE-DRAW-FROM-LAYUP-${state.clock.yearIndex}-${state.clock.day}-${machineId}`,
                state.notices,
              ),
              day: state.clock.day,
              yearIndex: state.clock.yearIndex,
              phase: state.clock.phase,
              code: 'MACHINE_UNLAID_UP',
              message: `Machine ${machineId} drawn out of covered storage`,
            },
          ],
        },
        code: 'OK',
        data: {
          machineId,
          condition: machine.condition,
          resaleValueCents: machine.resaleValueCents,
          costCents: 0,
        },
      };
    },
  },
};
