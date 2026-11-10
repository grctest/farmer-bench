/** Models irrigation water rights, well yield, pumping energy, and application limits. */
import type { SimClock } from './clock.ts';
import { post } from './ledger.ts';
import type { WorkOrderState } from './scheduler/work-orders.ts';
import type {
  FarmState,
  FieldState,
  IrrigationEventState,
  WaterAllocationState,
  WaterState,
  WellCapacityState,
} from './state/types.ts';

/** Minimal catalog water-source contract used by the engine helpers. */
export interface WaterSourceLike {
  readonly id: string;
  readonly sourceType: 'well' | 'surface' | 'reclaimed';
  readonly maxFlowLpm: number;
  readonly annualLimitMl: number;
  readonly energyKwhPerMl: number;
  readonly energyCostCentsPerKwh: number;
}

/** Litres represented by one millimetre of water spread over one acre. */
export const LITRES_PER_ACRE_MM = 4_046.8564224;

/** Litres in one megalitre. */
export const LITRES_PER_ML = 1_000_000;

/** Provisional implied right for the legacy farmstead well (25 ML/year). */
export const DEFAULT_ANNUAL_LIMIT_ML = 25;

/** Provisional implied irrigation-well flow (litres per minute). */
export const DEFAULT_WELL_FLOW_LPM = 3_000;

/** Provisional pumping energy per megalitre at perfect efficiency. */
export const DEFAULT_ENERGY_KWH_PER_ML = 1.8;

/** Provisional electricity price fallback (cents per kWh). */
export const DEFAULT_ELECTRICITY_CENTS_PER_KWH = 12;

/** Maximum bounded irrigation-event history retained on the farm. */
const MAX_IRRIGATION_EVENTS = 400;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function permitId(fieldId: string): string {
  return `WR-${fieldId}`;
}

function wellId(fieldId: string): string {
  return `WELL-${fieldId}`;
}

/** True when a parcel's published features imply an existing stock-water/irrigation right. */
export function parcelSupportsIrrigation(
  features: readonly string[] | undefined,
): boolean {
  if (features === undefined) return false;
  // home_yard carries the legacy farmstead well; pivot parcels carry a full right.
  return (
    features.includes('irrigation_pivot') || features.includes('home_yard')
  );
}

/** Applies the yearly allocation reset once per crop year. */
function normalizeWater(water: WaterState, yearIndex: number): WaterState {
  if (water.lastIrrigationYearIndex === yearIndex) return water;
  return {
    ...water,
    rights: (water.rights ?? []).map((right) => ({ ...right, usedMl: 0 })),
    lastIrrigationYearIndex: yearIndex,
  };
}

function defaultRight(
  field: FieldState,
  yearIndex: number,
): WaterAllocationState {
  return {
    id: permitId(field.id),
    sourceType: 'well',
    acres: field.acres,
    annualLimitMl: DEFAULT_ANNUAL_LIMIT_ML,
    usedMl: 0,
    priorityYear: yearIndex,
  };
}

function defaultWell(field: FieldState, rightId: string): WellCapacityState {
  return {
    id: wellId(field.id),
    waterRightId: rightId,
    capacityLpm: DEFAULT_WELL_FLOW_LPM,
    pumpEfficiency: 0.65,
    energyKwhPerMl: DEFAULT_ENERGY_KWH_PER_ML,
    condition: 100,
  };
}

export interface ResolvedFieldWater {
  readonly water: WaterState;
  readonly right: WaterAllocationState;
  readonly well: WellCapacityState;
}

/**
 * Resolves (and lazily creates) the field's right and well. A purchased right
 * survives without parcel features; an unlisted parcel without a right returns
 * undefined, which blocks irrigation.
 */
export function ensureFieldWater(
  water: WaterState | undefined,
  field: FieldState,
  yearIndex: number,
  parcelFeatures?: readonly string[],
): ResolvedFieldWater | undefined {
  let next: WaterState = normalizeWater(
    water ?? { rights: [], wells: [], irrigationEvents: [] },
    yearIndex,
  );
  const rights = [...(next.rights ?? [])];
  const wells = [...(next.wells ?? [])];
  const rightIndex = rights.findIndex(
    (right) => right.id === permitId(field.id),
  );
  let right = rightIndex >= 0 ? rights[rightIndex] : undefined;
  if (right === undefined) {
    if (!parcelSupportsIrrigation(parcelFeatures)) return undefined;
    right = defaultRight(field, yearIndex);
    rights.push(right);
  } else if (
    right.expiresYearIndex !== undefined &&
    right.expiresYearIndex < yearIndex
  ) {
    return undefined;
  }
  const wellIndex = wells.findIndex((well) => well.id === wellId(field.id));
  let well = wellIndex >= 0 ? wells[wellIndex] : undefined;
  if (well === undefined) {
    well = defaultWell(field, right.id);
    wells.push(well);
  }
  next = { ...next, rights, wells };
  return { water: next, right, well };
}

/** Adds a purchased catalog right and matching well for a field. */
export function acquireWaterRight(
  water: WaterState | undefined,
  field: FieldState,
  source: WaterSourceLike,
  yearIndex: number,
  years = 1,
): ResolvedFieldWater {
  const base = normalizeWater(
    water ?? { rights: [], wells: [], irrigationEvents: [] },
    yearIndex,
  );
  const right: WaterAllocationState = {
    id: permitId(field.id),
    sourceType: source.sourceType,
    acres: field.acres,
    annualLimitMl: source.annualLimitMl,
    usedMl: 0,
    priorityYear: yearIndex,
    expiresYearIndex: yearIndex + Math.max(1, years),
  };
  const well: WellCapacityState = {
    id: wellId(field.id),
    waterRightId: right.id,
    capacityLpm: source.maxFlowLpm,
    pumpEfficiency: 0.65,
    energyKwhPerMl: source.energyKwhPerMl,
    condition: 100,
  };
  return {
    water: {
      ...base,
      rights: [
        ...(base.rights ?? []).filter((candidate) => candidate.id !== right.id),
        right,
      ],
      wells: [
        ...(base.wells ?? []).filter((candidate) => candidate.id !== well.id),
        well,
      ],
    },
    right,
    well,
  };
}

/** Well capacity expressed as millimetres of applied depth over the requested acres. */
export function wellCapacityMm(well: WellCapacityState, acres: number): number {
  if (!Number.isFinite(acres) || acres <= 0) return 0;
  const condition = clamp(well.condition ?? 100, 0, 100) / 100;
  const litresPerDay = Math.max(0, well.capacityLpm) * 1_440 * condition;
  return litresPerDay / (acres * LITRES_PER_ACRE_MM);
}

/** Litres already pumped on a field for the current day. */
function pumpedTodayLitres(
  water: WaterState,
  fieldId: string,
  yearIndex: number,
  day: number,
): number {
  return (water.irrigationEvents ?? [])
    .filter(
      (event) =>
        event.fieldId === fieldId &&
        event.yearIndex === yearIndex &&
        event.day === day,
    )
    .reduce((total, event) => total + event.volumeMl * LITRES_PER_ML, 0);
}

export interface IrrigationFeasibilityInput {
  readonly water?: WaterState;
  readonly field: FieldState;
  readonly mm: number;
  readonly acres: number;
  readonly yearIndex: number;
  readonly day: number;
  readonly parcelFeatures?: readonly string[];
}

export type IrrigationFeasibility =
  | {
      readonly ok: true;
      readonly water: WaterState;
      readonly right: WaterAllocationState;
      readonly well: WellCapacityState;
      readonly effectiveMm: number;
      readonly remainingRightMm: number;
      readonly capacityMm: number;
    }
  | {
      readonly ok: false;
      readonly code:
        | 'NO_WATER_RIGHT'
        | 'WATER_RIGHT_ACREAGE_EXCEEDED'
        | 'WATER_RIGHT_EXCEEDED'
        | 'WELL_CAPACITY_EXCEEDED';
      readonly data: Record<string, unknown>;
    };

/** Checks an irrigation request against the permit and the well before scheduling. */
export function checkIrrigationFeasibility(
  input: IrrigationFeasibilityInput,
): IrrigationFeasibility {
  if (!Number.isFinite(input.mm) || input.mm <= 0) {
    throw new RangeError('irrigation depth must be finite and positive');
  }
  if (
    !Number.isFinite(input.acres) ||
    input.acres <= 0 ||
    input.acres > input.field.acres + 1e-9
  ) {
    throw new RangeError('irrigated acres must be finite and on the field');
  }
  const resolved = ensureFieldWater(
    input.water,
    input.field,
    input.yearIndex,
    input.parcelFeatures,
  );
  if (resolved === undefined) {
    return {
      ok: false,
      code: 'NO_WATER_RIGHT',
      data: { fieldId: input.field.id, reason: 'no water right on this field' },
    };
  }
  const { water, right, well } = resolved;
  if (input.acres > right.acres + 1e-9) {
    return {
      ok: false,
      code: 'WATER_RIGHT_ACREAGE_EXCEEDED',
      data: {
        fieldId: input.field.id,
        permitId: right.id,
        permittedAcres: right.acres,
        requestedAcres: input.acres,
      },
    };
  }
  const remainingRightMm =
    (Math.max(0, right.annualLimitMl - right.usedMl) * LITRES_PER_ML) /
    (input.acres * LITRES_PER_ACRE_MM);
  if (input.mm > remainingRightMm + 1e-9) {
    return {
      ok: false,
      code: 'WATER_RIGHT_EXCEEDED',
      data: {
        fieldId: input.field.id,
        permitId: right.id,
        remainingMm: remainingRightMm,
        requestedMm: input.mm,
      },
    };
  }
  const capacityMm =
    wellCapacityMm(well, input.acres) -
    pumpedTodayLitres(water, input.field.id, input.yearIndex, input.day) /
      (input.acres * LITRES_PER_ACRE_MM);
  if (input.mm > capacityMm + 1e-9) {
    return {
      ok: false,
      code: 'WELL_CAPACITY_EXCEEDED',
      data: {
        fieldId: input.field.id,
        wellId: well.id,
        remainingCapacityMm: Math.max(0, capacityMm),
        requestedMm: input.mm,
      },
    };
  }
  return {
    ok: true,
    water,
    right,
    well,
    effectiveMm: input.mm,
    remainingRightMm,
    capacityMm,
  };
}

/** Converts an applied depth over acres into litres. */
export function irrigationVolumeLitres(mm: number, acres: number): number {
  if (!Number.isFinite(mm) || mm < 0) {
    throw new RangeError('irrigation depth must be finite and non-negative');
  }
  if (!Number.isFinite(acres) || acres < 0) {
    throw new RangeError('irrigation acres must be finite and non-negative');
  }
  return mm * acres * LITRES_PER_ACRE_MM;
}

/** Pumping energy for an irrigation pass in kWh. */
export function irrigationEnergyKwh(input: {
  readonly mm: number;
  readonly acres: number;
  readonly well?: Pick<WellCapacityState, 'pumpEfficiency' | 'energyKwhPerMl'>;
}): number {
  const litres = irrigationVolumeLitres(input.mm, input.acres);
  const efficiency = clamp(input.well?.pumpEfficiency ?? 0.65, 0.05, 1);
  const energyPerMl = input.well?.energyKwhPerMl ?? DEFAULT_ENERGY_KWH_PER_ML;
  if (!Number.isFinite(energyPerMl) || energyPerMl < 0) {
    throw new RangeError('pumping energy must be finite and non-negative');
  }
  return (litres / LITRES_PER_ML) * (energyPerMl / efficiency);
}

/** Irrigation energy cost in whole cents. */
export function irrigationEnergyCostCents(input: {
  readonly mm: number;
  readonly acres: number;
  readonly well?: Pick<WellCapacityState, 'pumpEfficiency' | 'energyKwhPerMl'>;
  readonly electricityCentsPerKwh?: number;
}): number {
  const price =
    input.electricityCentsPerKwh ?? DEFAULT_ELECTRICITY_CENTS_PER_KWH;
  if (!Number.isFinite(price) || price < 0) {
    throw new RangeError('electricity price must be finite and non-negative');
  }
  const cost = Math.round(irrigationEnergyKwh(input) * price);
  if (!Number.isSafeInteger(cost) || cost < 0) {
    throw new RangeError('irrigation energy cost is invalid');
  }
  return cost;
}

/**
 * Applies an irrigation completion: enforce the permit and well, add only the
 * water that can actually be pumped, and post the electricity expense.
 */
export function applyIrrigateCompletion(
  state: FarmState,
  order: WorkOrderState,
  effectData: Extract<
    NonNullable<WorkOrderState['effectData']>,
    { readonly kind: 'irrigate_field' }
  >,
  completedClock: SimClock,
): FarmState {
  const fieldIndex = state.fields.findIndex((f) => f.id === order.fieldId);
  const field = state.fields[fieldIndex];
  if (field === undefined) return state;
  const resolved = ensureFieldWater(
    state.water,
    field,
    completedClock.yearIndex,
  );
  if (resolved === undefined) return state;
  const { right, well } = resolved;
  const remainingRightMl = Math.max(0, right.annualLimitMl - right.usedMl);
  const remainingRightMm =
    (remainingRightMl * LITRES_PER_ML) / (order.acres * LITRES_PER_ACRE_MM);
  const remainingCapacityMm =
    wellCapacityMm(well, order.acres) -
    pumpedTodayLitres(
      resolved.water,
      field.id,
      completedClock.yearIndex,
      completedClock.day,
    ) /
      (order.acres * LITRES_PER_ACRE_MM);
  const appliedMm = Math.max(
    0,
    Math.min(effectData.mm, remainingRightMm, remainingCapacityMm),
  );
  if (appliedMm <= 1e-9) return state;
  const volumeMl =
    irrigationVolumeLitres(appliedMm, order.acres) / LITRES_PER_ML;
  const energyKwh = irrigationEnergyKwh({
    mm: appliedMm,
    acres: order.acres,
    well,
  });
  const costCents = irrigationEnergyCostCents({
    mm: appliedMm,
    acres: order.acres,
    well,
    electricityCentsPerKwh:
      right.sourceType === 'surface'
        ? 11
        : right.sourceType === 'reclaimed'
          ? 10
          : DEFAULT_ELECTRICITY_CENTS_PER_KWH,
  });
  const rights = (resolved.water.rights ?? []).map((candidate) =>
    candidate.id === right.id
      ? { ...candidate, usedMl: candidate.usedMl + volumeMl }
      : candidate,
  );
  const event: IrrigationEventState = {
    id: `IRR-${order.id}`,
    fieldId: field.id,
    yearIndex: completedClock.yearIndex,
    day: completedClock.day,
    volumeMl,
    energyKwh,
    costCents,
  };
  const water: WaterState = {
    ...resolved.water,
    rights,
    irrigationEvents: [...(resolved.water.irrigationEvents ?? []), event].slice(
      -MAX_IRRIGATION_EVENTS,
    ),
    lastIrrigationYearIndex: completedClock.yearIndex,
    lastIrrigationDay: completedClock.day,
  };
  const targetWater = Math.min(
    field.soil.fieldCapacityMm,
    field.soil.waterMm + appliedMm,
  );
  const fields = [...state.fields];
  fields[fieldIndex] = {
    ...field,
    soil: { ...field.soil, waterMm: targetWater },
  };
  if (costCents <= 0) return { ...state, fields, water };
  const ledger = post(state.ledger, completedClock, `Irrigate ${order.id}`, [
    { accountId: 'utilities', direction: 'debit', amountCents: costCents },
    { accountId: 'cash', direction: 'credit', amountCents: costCents },
  ]);
  return {
    ...state,
    fields,
    water,
    ledger,
    finance: {
      ...state.finance,
      cashCents: state.finance.cashCents - costCents,
    },
  };
}
