/** Machinery logistics tools: fuel logistics and calibration ritual (09 gaps). */
import { DAYS_PER_CROP_YEAR } from '../../core/calendar.ts';
import { uniqueNoticeId } from '../../core/ids.ts';
import {
  CALIBRATION_INTERVAL_DAYS,
  CALIBRATION_KINDS,
  CALIBRATION_WORKER_HOURS,
  type CalibrationKind,
  calibrationOverdue,
} from '../../engine/calibration.ts';
import {
  DIESEL_PRICE_CENTS_PER_L,
  FUEL_DELIVERY_FEE_CENTS_PER_L,
  fuelBulkDiscountRate,
  fuelDeliveryCostCents,
} from '../../engine/fuel-pricing.ts';
import {
  SHED_SQ_FT_PER_IMPLEMENT,
  structureProvidesService,
} from '../../engine/infrastructure-assets.ts';
import { updateWorkerDay } from '../../engine/labor.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import {
  dayOrdinal,
  daysUntilFreezingSeason,
  defaultFuelCapacityL,
  dieselQuoteCentsPerL,
  ELEVATOR_PUMP_PREMIUM_CENTS_PER_L,
  FUEL_TANK_RESERVE_L,
  isFreezingSeason,
  MACHINE_SERVICE_DISTANCE_KM,
  MACHINE_SERVICE_INTERVAL_HOURS,
  refuelTank,
  splitGrainLotForUnload,
  YARD_TANK_CAPACITY_L,
} from '../../engine/machinery.ts';
import {
  fuelCapacityFor,
  MACHINE_LAY_UP_COST_CENTS,
  MACHINE_LAY_UP_NOTICE,
} from '../../engine/machinery-system.ts';
import {
  drainSprayerForLayUp,
  hygieneFor,
} from '../../engine/sprayer-hygiene.ts';
import type { InventoryLotState } from '../../engine/state/storage-state.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  storageCapacityAvailable,
  storedQuantityInStructure,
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
 * Calibration routines a catalog machine actually publishes.
 * Purpose: stops an implement from carrying a routine it does not have, so a
 * roller cannot accrue a phantom tyre overdue notice or fuel uplift. Owner:
 * machinery logistics; the catalog row is the authority, never the caller's
 * `kind` label. Sync: add a kind here when a catalog machine gains that
 * routine; a missing catalog row is neutral for direct engine callers.
 */
function calibrationKindsForMachine(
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
/** Shared calibrate tool entry constant used across machinery logistics calculations. */
export const calibrateToolEntry: OrderedToolDefinition = {
  order: 69,
  tool: {
    name: 'calibrate_equipment',
    domain: 'machinery',
    action: 'calibrate',
    phase: 'M/A/E',
    description:
      'Calibrate equipment. kind (planter/sprayer/combine/tyres/cultivator_depth/irrigation/tmr_mixer/thermostat/milking_parlor/mower/baler/mulcher) is required: it stamps the calibration debit and consumes worker-hours through the labour path (optional workerId, default W-owner). The published worker-hour cost is accrued as pay through the labour path; no separate cash or repairs line is posted. A laid-up machine or a freezing day cannot be calibrated; retry after thaw or in the next season. Calibrating tmr_mixer clears the ration-setting debit on later mixes; calibrating thermostat restores bulk-tank cooler capacity for a bound dairy herd; calibrating milking_parlor resets vacuum/liner hours so later collects keep full component quality. Baler and mulcher routines clear their bounded bale-quality and residue-incorporation debits.',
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
          },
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
/** Days after a cleanout before fouling is full again. */
export const IMPLEMENT_FOULING_INTERVAL_DAYS = 30;
/** Fouling share at or above which settlement refuses the implement. */
export const IMPLEMENT_FOULING_REFUSAL_PCT = 0.5;
/** Refusal code when residue/fouling persists until a paid cleanout. */
export const IMPLEMENT_FOULED_CODE = 'IMPLEMENT_FOULED';

/**
 * Persisted fouling/residue share 0..1 for a tillage/planter implement.
 * Purpose: one clamp read by wear/fuel/emergence settlement so residue
 * persists until a paid cleaning clears it. Owner: machinery logistics;
 * Sync: absent stamp means never cleaned (0.6 fouled), values clamp 0..1.
 */
export function implementFoulingPct(
  machine: {
    readonly lastCleanoutDay?: number;
    readonly lastCleanoutYearIndex?: number;
  },
  nowYearIndex: number,
  nowDay: number,
): number {
  if (
    machine.lastCleanoutDay === undefined ||
    machine.lastCleanoutYearIndex === undefined
  ) {
    return 0.6;
  }
  const then = machine.lastCleanoutYearIndex * 365 + machine.lastCleanoutDay;
  const now = nowYearIndex * 365 + nowDay;
  const age = Math.max(0, now - then);
  return (
    Math.round(
      Math.max(0, Math.min(1, age / IMPLEMENT_FOULING_INTERVAL_DAYS)) * 10_000,
    ) / 10_000
  );
}

/** True when the implement's fouling needs a paid cleanout. */
export function implementNeedsCleaning(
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
 * Cleaning gate for wear/fuel/emergence settlement. Purpose: refusal with
 * contamination persisting until the paid cleanout clears it. Owner:
 * machinery logistics; Sync: pure, no state writes.
 */
export function implementCleaningGate(
  machine: {
    readonly lastCleanoutDay?: number;
    readonly lastCleanoutYearIndex?: number;
  },
  nowYearIndex: number,
  nowDay: number,
): {
  readonly allowed: boolean;
  readonly code?: typeof IMPLEMENT_FOULED_CODE;
  readonly foulingPct: number;
} {
  const foulingPct = implementFoulingPct(machine, nowYearIndex, nowDay);
  if (foulingPct >= IMPLEMENT_FOULING_REFUSAL_PCT) {
    return { allowed: false, code: IMPLEMENT_FOULED_CODE, foulingPct };
  }
  return { allowed: true, foulingPct };
}

/** Fuel-burn uplift share from implement fouling (bounded 0..0.08). */
export function foulingFuelUpliftPct(foulingPct: number): number {
  const fouling = Math.max(
    0,
    Math.min(1, Number.isFinite(foulingPct) ? foulingPct : 0),
  );
  return Math.round(fouling * 0.08 * 10_000) / 10_000;
}

/** Wear uplift share from implement fouling (bounded 0..0.1). */
export function foulingWearUpliftPct(foulingPct: number): number {
  const fouling = Math.max(
    0,
    Math.min(1, Number.isFinite(foulingPct) ? foulingPct : 0),
  );
  return Math.round(fouling * 0.1 * 10_000) / 10_000;
}

/** Kinds that carry a paid cleaning routine (tillage + planters only). */
const CLEANABLE_KINDS: ReadonlySet<string> = new Set(['tillage', 'planter']);

/** Shared clean-implement tool entry beside `calibrate_equipment`. */
export const cleanImplementToolEntry: OrderedToolDefinition = {
  order: 69.5,
  tool: {
    name: 'clean_implement',
    domain: 'machinery',
    action: 'clean_implement',
    phase: 'M/A/E',
    description:
      'Paid cleanout for a tillage/planter implement. Stamps lastCleanoutDay so wear/fuel/emergence settlement reads a clean implement; refusal and contamination persist until this paid action clears them.',
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const machineId = stringArg(input, 'machineId');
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
 * Machinery-view service diagnostics. Purpose: surface the hour clock and the
 * distance clock together, plus stale-stamp flags for bulkTank/cooler assets
 * whose thermostat calibration lapsed. Owner: machinery logistics; Sync: pure
 * read of persisted stamps, no state writes.
 */
export function machineryServiceDiagnostics(
  machines: readonly {
    readonly machineId: string;
    readonly equipmentId?: string;
    readonly engineHours: number | null;
    readonly lastServiceEngineHours?: number;
    readonly odometerKm?: number;
    readonly calibrationDays?: Readonly<Record<string, number>>;
  }[],
  yearIndex: number,
  day: number,
): readonly {
  readonly machineId: string;
  readonly hoursUntilService: number;
  readonly odometerKm: number | null;
  readonly distanceUntilServiceKm: number | null;
  readonly staleBulkTankStamp: boolean;
  readonly staleCoolerStamp: boolean;
}[] {
  const nowOrdinal = yearIndex * 365 + day;
  return machines.map((machine) => {
    const engineHours = machine.engineHours ?? 0;
    const lastService = machine.lastServiceEngineHours ?? engineHours;
    const hoursUntilService = Math.max(
      0,
      MACHINE_SERVICE_INTERVAL_HOURS - (engineHours - lastService),
    );
    const odometer = machine.odometerKm ?? null;
    const distanceUntilServiceKm =
      odometer === null
        ? null
        : Math.max(
            0,
            Math.round((MACHINE_SERVICE_DISTANCE_KM - odometer) * 100) / 100,
          );
    const thermostatOverdue = calibrationOverdue(
      'thermostat',
      machine.calibrationDays?.['thermostat'],
      nowOrdinal,
    );
    const isBulkTank = machine.equipmentId === 'bulk_tank';
    const isCoolerAsset =
      isBulkTank || machine.equipmentId === 'milking_parlor';
    return {
      machineId: machine.machineId,
      hoursUntilService,
      odometerKm: odometer,
      distanceUntilServiceKm,
      staleBulkTankStamp: isBulkTank && thermostatOverdue,
      staleCoolerStamp: isCoolerAsset && thermostatOverdue,
    };
  });
}

/**
 * Unloads a combine's onboard grain tank into a bushel bin. Purpose: gives the
 * catalog grain-tank capacity an actionable recovery step so a `GRAIN_TANK_FULL`
 * gate can be cleared without minting phantom grain. Owner: machinery logistics;
 * the graded lots minted by committed harvests are bound to the destination bin,
 * so no lot exists unless a harvest actually ran. Sync: bushels moved cannot
 * exceed the tank hold or the bin's free capacity, and a rejected unload leaves
 * tank, inventory and ledger untouched.
 */
export const unloadGrainToolEntry: OrderedToolDefinition = {
  order: 71.5,
  tool: {
    name: 'unload_grain',
    domain: 'machinery',
    action: 'unload_grain',
    phase: 'M/A/E',
    description:
      'Move grain from a combine tank into a bushel bin: binds the graded harvest lots still onboard to the named structure, subject to the bin free capacity, and clears the tank-full gate. An optional bushels argument moves only that amount, splitting the boundary lot so the tank and the bin stay in balance.',
    invoke: (state, args) => {
      const input = asRecord(args);
      const machineId = stringArg(input, 'machineId');
      const structureId =
        stringArg(input, 'structureId') ||
        stringArgAny(input, 'binId', 'bin_id');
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
      if (machine.grainTankCapacityBu === undefined) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: { machineId, reason: 'machine has no grain tank' },
        };
      }
      const destination = state.structures.find(
        (candidate) => candidate.id === structureId,
      );
      if (destination === undefined || destination.capacityUnit !== 'bu') {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            structureId,
            reason: 'a bushel-capacity storage structure must exist',
          },
        };
      }
      const held = Math.max(0, machine.grainTankBu ?? 0);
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
      const requested = typeof requestedRaw === 'number' ? requestedRaw : held;
      if (held <= 0 || requested > held) {
        return {
          state,
          code: 'GRAIN_TANK_EMPTY',
          data: { machineId, grainTankBu: held, requested },
        };
      }
      const occupiedBu = storedQuantityInStructure(
        state.inventory,
        structureId,
      );
      const availableBu = storageCapacityAvailable(
        occupiedBu,
        destination.capacity,
      );
      if (requested > availableBu) {
        return {
          state,
          code: 'TANK_CAPACITY',
          data: {
            structureId,
            requested,
            availableBu,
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
      const isOnboardLot = (lot: InventoryLotState): boolean =>
        lot.storageStructureId === undefined &&
        lot.unit === 'bu' &&
        (onboardLotIds.has(lot.id) ||
          (lot.grainTankRemainderOf !== undefined &&
            onboardLotIds.has(lot.grainTankRemainderOf)));
      const onboardBu = state.inventory
        .filter(isOnboardLot)
        .reduce((total, lot) => total + lot.quantity, 0);
      if (onboardBu <= 0) {
        return {
          state,
          code: 'NO_GRAIN_TO_UNLOAD',
          data: { machineId, grainTankBu: held },
        };
      }
      // Move exactly what leaves the tank: never more than the request and
      // never more than the onboard lots hold. A tank counter above the lots
      // (harvest caps it at capacity) stays behind instead of minting grain.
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
        inventory.push({ ...split.moved, storageStructureId: structureId });
      }
      const machines = [...state.machinery.machines];
      machines[index] = {
        ...machine,
        grainTankBu: Math.max(0, held - movedBu),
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
              message: `Unloaded ${movedBu} bu from ${machineId} into ${structureId}`,
            },
          ],
        },
        code: 'OK',
        data: {
          machineId,
          structureId,
          bushels: movedBu,
          grainTankBu: machines[index]?.grainTankBu ?? 0,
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
      'Refuel a machine from the 2,000 L yard tank (next-morning delivery when the yard runs short) or the elevator pump at a premium. Yard deliveries earn bulk tiers (2% from 500 L, 5% from 1,000 L). Winter grade protects cold starts.',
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
      const dieselCentsPerL = dieselQuoteCentsPerL({
        catalogProduct: context?.catalog?.products.products.find(
          (product) => product.id === 'diesel',
        ),
        supplyShocks: state.supplyShocks,
        market: state.market,
        yearIndex: state.clock.yearIndex,
        day: state.clock.day,
      });
      // Yard-tank restock without a machine: next-morning diesel delivery.
      // The delivery lot's grade is not persisted yet, so a caller grade is
      // disclosed as ignored instead of silently dropped.
      if (machineId.length === 0) {
        const ordered = orderYardFuel(state, litres, dieselCentsPerL);
        if (ignoredArgs.length === 0) return ordered;
        return {
          ...ordered,
          data: { ...asRecord(ordered.data), ignoredArgs },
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
      const tankBefore = machine.fuelTankL ?? 0;
      const space = capacity - tankBefore;
      // A winter-grade request may swap the existing load even when the tank
      // is full, leaving the tank at its current level. The swap accepts
      // litres only; the winter stamp below still comes from the drawn lot,
      // so a caller label can never winterise summer stock.
      const winterSwap = callerGrade === 'winter' && space <= 0;
      if (space <= 0 && !winterSwap) {
        return {
          state,
          code: 'TANK_FULL',
          data: { machineId, fuelTankL: tankBefore, capacity },
        };
      }
      const fill = winterSwap
        ? Math.min(litres, capacity)
        : Math.min(litres, space);
      if (source === 'pump') {
        const costCents =
          fill * (dieselCentsPerL + ELEVATOR_PUMP_PREMIUM_CENTS_PER_L);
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
        const ledger = postLedgerEntry(
          state.ledger,
          state.clock,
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
        const machines = [...state.machinery.machines];
        machines[index] = {
          ...machine,
          fuelCapacityL: capacity,
          fuelTankL:
            Math.round(
              refuelTank(
                0,
                winterSwap ? tankBefore : tankBefore + fill,
                capacity,
              ) * 100,
            ) / 100,
          winterDiesel: pumpGrade === 'winter',
          // Winter grade is the start-risk mitigation: drop the stale stamp so
          // the status and alert stop reporting a risk the fuel just removed.
          ...(pumpGrade === 'winter' ? { coldStartRiskPct: 0 } : {}),
        };
        const tankAfter = machines[index]?.fuelTankL ?? tankBefore;
        return {
          state: {
            ...state,
            ledger,
            finance: {
              ...state.finance,
              cashCents: state.finance.cashCents - costCents,
            },
            machinery: { machines },
          },
          code: 'OK',
          data: {
            machineId,
            litres: fill,
            costCents,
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
            ledgerPostingId: ledger.postings.at(-1)?.id ?? null,
            winterDiesel: pumpGrade === 'winter',
          },
        };
      }
      // Yard source: draw the tank down FIFO, then schedule next-morning
      // delivery for any shortfall.
      const yardStock = yardDieselLitres(state);
      const fromYard = Math.min(fill, yardStock);
      const shortfall = fill - fromYard;
      const pendingIncoming = pendingFuelLitres(state);
      const yardAfter = yardStock - fromYard;
      if (
        yardAfter + pendingIncoming + shortfall >
        YARD_TANK_CAPACITY_L + 1e-9
      ) {
        return {
          state,
          code: 'TANK_CAPACITY',
          data: {
            capacityL: YARD_TANK_CAPACITY_L,
            onHandL: yardStock,
            incomingL: pendingIncoming,
            requestedL: litres,
          },
        };
      }
      const deliveryCost = fuelDeliveryCostCents(shortfall, dieselCentsPerL);
      if (state.finance.cashCents < deliveryCost) {
        return {
          state,
          code: 'INSUFFICIENT_FUNDS',
          data: {
            enablingTool: 'borrow_operating_line',
            requiredCents: deliveryCost,
            cashCents: state.finance.cashCents,
          },
        };
      }
      const { inventory, consumedValueCents, drawnLots } = consumeDiesel(
        state.inventory,
        fromYard,
      );
      const ungraded = drawnLots.find((drawn) => drawn.grade === null);
      if (ungraded !== undefined) {
        return {
          state,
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
      // litre drawn came from a winter-grade lot.
      const drawnGrade: DieselGrade | null =
        drawnLots.length === 0
          ? null
          : drawnLots.every((drawn) => drawn.grade === 'winter')
            ? 'winter'
            : 'summer';
      let next: typeof state = {
        ...state,
        inventory,
        machinery: {
          machines: state.machinery.machines.map((candidate, candidateIndex) =>
            candidateIndex === index
              ? {
                  ...candidate,
                  fuelCapacityL: capacity,
                  fuelTankL:
                    Math.round(
                      refuelTank(
                        0,
                        winterSwap ? tankBefore : tankBefore + fromYard,
                        capacity,
                      ) * 100,
                    ) / 100,
                  ...(fromYard > 0
                    ? {
                        winterDiesel: drawnGrade === 'winter',
                        ...(drawnGrade === 'winter'
                          ? { coldStartRiskPct: 0 }
                          : {}),
                      }
                    : {}),
                }
              : candidate,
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
        );
        next = order.state;
        delivery = order.delivery;
      }
      const tankAfter = next.machinery.machines[index]?.fuelTankL ?? null;
      const postedCostCents = consumedValueCents + (delivery?.costCents ?? 0);
      return {
        state: next,
        code: 'OK',
        data: {
          machineId,
          litres: fromYard,
          costCents: postedCostCents,
          source,
          grade: drawnGrade,
          ...(ignoredArgs.length === 0 ? {} : { ignoredArgs }),
          yardDrawnL: fromYard,
          delivery,
          quotedDeliveryCents: delivery?.costCents ?? 0,
          consumedBookCents: consumedValueCents,
          effectiveCentsPerL:
            fromYard > 0
              ? Math.round((consumedValueCents / fromYard) * 100) / 100
              : 0,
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
        },
      };
    },
  },
};

/* ---------------- 09 fuel-logistics helpers (module scope) ---------------- */

type MachineryFarmState = import('../../engine/state/types.ts').FarmState;

/** Yard diesel on hand in litres across all diesel lots. */
function yardDieselLitres(
  state: Pick<MachineryFarmState, 'inventory'>,
): number {
  return state.inventory
    .filter((lot) => lot.productId === 'diesel')
    .reduce((total, lot) => total + lot.quantity, 0);
}

/** Diesel litres already inbound on scheduled fuel deliveries. */
function pendingFuelLitres(
  state: Pick<MachineryFarmState, 'scheduled'>,
): number {
  return state.scheduled
    .filter((item) => item.kind === 'fuel_delivery')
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
 * Catalog tank size for an equipment id, if the catalog is available.
 * Purpose: tells `refuel` whether a machine actually has an on-board tank.
 * Owner: catalog equipment data — implements burn through their tractor and
 * publish `fuel_capacity_l: null`, which must never be turned into a kind-based
 * default. Sync: engine authority is `fuelCapacityFor`; a null here means "no
 * tank", not "unknown capacity", so callers must fail closed.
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
function scheduleFuelDelivery(
  state: MachineryFarmState,
  litres: number,
  machineId: string,
  dieselCentsPerL: number = DIESEL_PRICE_CENTS_PER_L,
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
  const grossCents = litres * (dieselCentsPerL + FUEL_DELIVERY_FEE_CENTS_PER_L);
  const costCents = fuelDeliveryCostCents(litres, dieselCentsPerL);
  const discountRate = fuelBulkDiscountRate(litres);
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
        cashCents: state.finance.cashCents - costCents,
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
      discountCents: grossCents - costCents,
    },
  };
}

/** Yard-tank restock path for refuel without a machine id. */
function orderYardFuel(
  state: MachineryFarmState,
  litres: number,
  dieselCentsPerL: number = DIESEL_PRICE_CENTS_PER_L,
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
  const onHand = yardDieselLitres(state);
  const incoming = pendingFuelLitres(state);
  if (onHand + incoming + litres > YARD_TANK_CAPACITY_L + 1e-9) {
    return {
      state,
      code: 'TANK_CAPACITY',
      data: {
        capacityL: YARD_TANK_CAPACITY_L,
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
  const costCents = fuelDeliveryCostCents(litres, dieselCentsPerL);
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
  );
  return {
    state: next,
    code: 'OK',
    data: {
      machineId: null,
      litres: 0,
      costCents: delivery.costCents,
      discountRate: delivery.discountRate,
      discountCents: delivery.discountCents,
      source: 'delivery',
      grade: 'summer',
      delivery,
      yardCapacityL: YARD_TANK_CAPACITY_L,
      yardOnHandL: onHand,
    },
  };
}

/** Diesel grade authority: the persisted lot stamp, never a caller label. */
type DieselGrade = 'summer' | 'winter';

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
function consumeDiesel(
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

/**
 * Finds a covered shed for lay-up and reports its free floor area. Purpose:
 * winter cover is a service of a real `machine_shed`, not a bare machine flag.
 * Owner: machinery logistics. Sync: footprint comes from the shed's sq_ft
 * capacity and the published per-implement constant, never from caller input.
 */
function coveredShedForLayUp(
  state: FarmState,
  requestedId: string,
): {
  readonly shed: FarmState['structures'][number];
  readonly freeSqFt: number;
  readonly failed: boolean;
} | null {
  const sheds = state.structures.filter(
    (structure) =>
      structure.id === 'machine_shed' && structure.capacityUnit === 'sq_ft',
  );
  const shed =
    requestedId.length > 0
      ? sheds.find((candidate) => candidate.id === requestedId)
      : sheds[0];
  if (shed === undefined) return null;
  const occupied = state.machinery.machines.filter(
    (machine) =>
      machine.layUpStructureId === shed.id && machine.laidUp === true,
  ).length;
  return {
    shed,
    freeSqFt: shed.capacity - occupied * SHED_SQ_FT_PER_IMPLEMENT,
    failed: !structureProvidesService(shed),
  };
}

/** Authoritative winter lay-up setter: posts the storage cost and stamps the protective seam. */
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
        daysUntilFreeze: { type: 'number' },
        fuelLitres: { type: 'number' },
        dry_run: { type: 'boolean' },
      },
    },
    invoke: (state, args, context) => {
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
      if (
        machine.laidUp === true &&
        machine.layUpYearIndex === state.clock.yearIndex
      ) {
        return {
          state,
          code: 'ALREADY_LAID_UP',
          data: { machineId, layUpYearIndex: machine.layUpYearIndex },
        };
      }
      const requestedShedId = stringArgAny(
        input,
        'structureId',
        'structure_id',
      );
      const covered = coveredShedForLayUp(state, requestedShedId);
      if (covered === null) {
        return {
          state,
          code: 'NO_COVERED_STORAGE',
          data: { machineId, structureId: requestedShedId || null },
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
      const busy = state.workOrders.some(
        (order) =>
          order.machineId === machineId &&
          (order.status === 'active' || order.status === 'reserved'),
      );
      if (busy) {
        return { state, code: 'MACHINE_BUSY', data: { machineId } };
      }
      if (input['dry_run'] === true) {
        return {
          state,
          code: 'PREVIEW_ONLY',
          data: {
            machineId,
            costCents: MACHINE_LAY_UP_COST_CENTS,
            layUpDay: state.clock.day,
            daysUntilFreeze: daysUntilFreezingSeason(state.clock.day),
            dryRun: true,
          },
        };
      }
      const ledger = postLedgerEntry(
        state.ledger,
        state.clock,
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
        // The tool posts the single annual charge; the Night pass must not
        // post it again next year. Protection still runs through the following
        // spring via the stored through-year stamp.
        layUpRequested: false,
        layUpStructureId: covered.shed.id,
        layUpYearIndex: state.clock.yearIndex,
        layUpThroughYearIndex: state.clock.yearIndex + 1,
        layUpDay: state.clock.day,
        ...(machine.equipmentId?.includes('sprayer') === true
          ? {
              sprayerLayUp: {
                tankDrained: true,
                chemicalSegregated: true,
                layUpYearIndex: state.clock.yearIndex,
              },
            }
          : {}),
      };
      const stored = {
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
              `NOTICE-LAY-UP-TOOL-${state.clock.yearIndex}-${state.clock.day}-${machineId}`,
              state.notices,
            ),
            day: state.clock.day,
            yearIndex: state.clock.yearIndex,
            phase: state.clock.phase,
            code: MACHINE_LAY_UP_NOTICE,
            message: `Machine ${machineId} stored for winter (${MACHINE_LAY_UP_COST_CENTS} cents)`,
          },
        ],
      };
      const hadResidue = (hygieneFor(stored)?.machines ?? []).some(
        (record) =>
          record.machineId === machineId &&
          record.residueProductId !== undefined,
      );
      const drained = hadResidue
        ? drainSprayerForLayUp(stored, machineId, state.clock)
        : stored;
      return {
        state: hadResidue
          ? {
              ...drained,
              notices: [
                ...drained.notices,
                {
                  id: uniqueNoticeId(
                    `NOTICE-SPRAYER-DRAIN-TOOL-${state.clock.yearIndex}-${state.clock.day}-${machineId}`,
                    drained.notices,
                  ),
                  day: state.clock.day,
                  yearIndex: state.clock.yearIndex,
                  phase: state.clock.phase,
                  code: 'SPRAYER_BOOM_DRAINED',
                  message:
                    `Boom residue on ${machineId} was drained at lay-up; ` +
                    'manage_sprayer clean is available for a separate cleanout',
                },
              ],
            }
          : drained,
        code: 'OK',
        data: {
          machineId,
          structureId: covered.shed.id,
          costCents: MACHINE_LAY_UP_COST_CENTS,
          layUpDay: state.clock.day,
          daysUntilFreeze: daysUntilFreezingSeason(state.clock.day),
        },
      };
    },
  },
};

/**
 * Priced reversal of a winter lay-up. Purpose: a laid-up machine is gated out
 * of dispatch, so the agent needs a recovery step that clears the stamp rather
 * than waiting for a year rollover. Owner: machinery logistics; the same
 * storage-prep price funds the reversal, and the ledger is the only cash
 * authority. Sync: clear every lay-up stamp the gate reads, and leave an
 * unlaid machine completely untouched on rejection.
 */
export const unLayUpToolEntry: OrderedToolDefinition = {
  order: 72.85,
  tool: {
    name: 'unlay_machine',
    domain: 'machinery',
    action: 'unlay_machine',
    phase: 'M/A/E',
    description:
      'Bring a laid-up machine back into service at the published storage-prep price. Clears the laidUp stamp and its year for this machine only, so a winter roll order can be dispatched again; a machine that is not laid up is refused without a charge.',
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
      if (input['dry_run'] === true) {
        return {
          state,
          code: 'PREVIEW_ONLY',
          data: {
            machineId,
            costCents: MACHINE_LAY_UP_COST_CENTS,
            dryRun: true,
          },
        };
      }
      const ledger = postLedgerEntry(
        state.ledger,
        state.clock,
        `Return laid-up machine ${machineId} to service`,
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
                `NOTICE-UNLAY-${state.clock.yearIndex}-${state.clock.day}-${machineId}`,
                state.notices,
              ),
              day: state.clock.day,
              yearIndex: state.clock.yearIndex,
              phase: state.clock.phase,
              code: 'MACHINE_UNLAID_UP',
              message: `Machine ${machineId} returned to service (${MACHINE_LAY_UP_COST_CENTS} cents)`,
            },
          ],
        },
        code: 'OK',
        data: { machineId, costCents: MACHINE_LAY_UP_COST_CENTS },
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
