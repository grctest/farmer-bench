/** Estimates field-operation capacity, travel, duration, and machine requirements. */
export interface FieldGeometry {
  readonly acres: number;
  readonly widthM: number;
  readonly lengthM: number;
}

export interface OperationPhysics {
  readonly implementWidthM: number;
  readonly speedKmh: number;
  readonly baseEfficiency: number;
  readonly shapeFactor?: number;
  readonly obstacleFactor?: number;
  readonly headlandTurnLengthKm?: number;
  readonly night?: boolean;
}

export interface OperationPlan {
  readonly passes: number;
  readonly distanceKm: number;
  readonly fieldEfficiency: number;
  readonly areaRateHaH: number;
  readonly areaRateAcH: number;
  readonly timeHours: number;
}

const ACRES_PER_HECTARE = 2.4710538147;

/** Computes pass geometry, area rate, and time from 24 §6.1. */
export function planOperation(
  field: FieldGeometry,
  operation: OperationPhysics,
): OperationPlan {
  const shapeFactor = operation.shapeFactor ?? 1;
  const obstacleFactor = operation.obstacleFactor ?? 1;
  const headlandTurnLengthKm = operation.headlandTurnLengthKm ?? 0.02;
  if (
    !Number.isFinite(field.acres) ||
    field.acres <= 0 ||
    !Number.isFinite(field.widthM) ||
    field.widthM <= 0 ||
    !Number.isFinite(field.lengthM) ||
    field.lengthM <= 0 ||
    !Number.isFinite(operation.implementWidthM) ||
    operation.implementWidthM <= 0 ||
    !Number.isFinite(operation.speedKmh) ||
    operation.speedKmh <= 0 ||
    !Number.isFinite(operation.baseEfficiency) ||
    operation.baseEfficiency <= 0 ||
    operation.baseEfficiency > 1 ||
    !Number.isFinite(shapeFactor) ||
    shapeFactor <= 0 ||
    !Number.isFinite(obstacleFactor) ||
    obstacleFactor <= 0 ||
    !Number.isFinite(headlandTurnLengthKm) ||
    headlandTurnLengthKm < 0
  ) {
    throw new RangeError(
      'field and operation geometry must be finite and positive',
    );
  }

  const passes = Math.ceil(field.widthM / operation.implementWidthM);
  const fieldLengthKm = field.lengthM / 1_000;
  const distanceKm =
    passes * fieldLengthKm + (passes - 1) * headlandTurnLengthKm;
  const efficiency =
    operation.baseEfficiency *
    shapeFactor *
    obstacleFactor *
    (operation.night === true ? 0.85 : 1);
  const areaRateHaH =
    (operation.implementWidthM * operation.speedKmh * efficiency) / 10;
  const areaHa = field.acres / ACRES_PER_HECTARE;
  const timeHours = areaHa / areaRateHaH;
  if (
    !Number.isSafeInteger(passes) ||
    passes <= 0 ||
    !Number.isFinite(distanceKm) ||
    !Number.isFinite(efficiency) ||
    efficiency <= 0 ||
    !Number.isFinite(areaRateHaH) ||
    areaRateHaH <= 0 ||
    !Number.isFinite(areaHa) ||
    !Number.isFinite(timeHours) ||
    timeHours <= 0
  ) {
    throw new RangeError('operation plan must produce finite positive results');
  }
  return {
    passes,
    distanceKm,
    fieldEfficiency: efficiency,
    areaRateHaH,
    areaRateAcH: areaRateHaH * ACRES_PER_HECTARE,
    timeHours,
  };
}

/** Computes field-work fuel from time, burn rate, and load. */
export function fuelLitres(
  plan: OperationPlan,
  fuelLitresPerHour: number,
  loadFactor = 1,
): number {
  if (
    !Number.isFinite(plan.timeHours) ||
    plan.timeHours < 0 ||
    !Number.isFinite(fuelLitresPerHour) ||
    fuelLitresPerHour < 0 ||
    !Number.isFinite(loadFactor) ||
    loadFactor < 0
  ) {
    throw new RangeError(
      'fuel time, rate, and load factor must be non-negative finite numbers',
    );
  }
  const litres = plan.timeHours * fuelLitresPerHour * loadFactor;
  if (!Number.isFinite(litres)) {
    throw new RangeError('calculated fuel must be finite');
  }
  return litres;
}

/** Computes engine wear hours from time and a wear factor. */
export function wearHours(plan: OperationPlan, wearFactor = 1): number {
  if (
    !Number.isFinite(plan.timeHours) ||
    plan.timeHours < 0 ||
    !Number.isFinite(wearFactor) ||
    wearFactor < 0
  ) {
    throw new RangeError(
      'time and wear factor must be non-negative finite numbers',
    );
  }
  const hours = plan.timeHours * wearFactor;
  if (!Number.isFinite(hours)) {
    throw new RangeError('calculated wear hours must be finite');
  }
  return hours;
}

/** Advances work progress by available field hours. */
export function progressAcres(
  plan: OperationPlan,
  hours: number,
  acres: number,
): number {
  if (
    !Number.isFinite(hours) ||
    hours < 0 ||
    !Number.isFinite(acres) ||
    acres <= 0 ||
    !Number.isFinite(plan.areaRateAcH) ||
    plan.areaRateAcH <= 0
  ) {
    throw new RangeError(
      'hours must be non-negative and acres and area rate must be finite and positive',
    );
  }
  return Math.min(acres, hours * plan.areaRateAcH);
}
