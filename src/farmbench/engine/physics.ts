/** Estimates field-operation capacity, travel, duration, and machine requirements. */
export interface FieldGeometry {
  readonly acres: number;
  readonly widthM: number;
  readonly lengthM: number;
}

/** Structured operation physics exchanged between physics callers. */
export interface OperationPhysics {
  readonly implementWidthM: number;
  readonly speedKmh: number;
  readonly baseEfficiency: number;
  readonly shapeFactor?: number;
  readonly obstacleFactor?: number;
  readonly headlandTurnLengthKm?: number;
  readonly night?: boolean;
}

/** Structured operation plan exchanged between physics callers. */
export interface OperationPlan {
  readonly passes: number;
  readonly distanceKm: number;
  readonly fieldEfficiency: number;
  readonly areaRateHaH: number;
  readonly areaRateAcH: number;
  readonly timeHours: number;
}

const ACRES_PER_HECTARE = 2.4710538147;

/**
 * Published working speed used when a catalog implement row carries no
 * `working_speed_kph`. Purpose: the capacity plan and the status projection
 * must derive the same acres-per-hour from the same fallback. Owner:
 * engine/physics; Sync: matches the legacy `speedKmh` default of 6.
 */
export const DEFAULT_IMPLEMENT_WORK_SPEED_KPH = 6;

/** Base field efficiency applied to implement width and speed plans. */
export const IMPLEMENT_BASE_EFFICIENCY = 0.8;

/**
 * Derived acres-per-hour from a published implement width and working speed.
 * Purpose: one shared authority for the capacity plan and the machinery
 * status projection instead of a duplicated constant. Owner: engine/physics.
 */
export function areaRateAcHFor(
  widthM: number,
  speedKph: number,
  efficiency: number = IMPLEMENT_BASE_EFFICIENCY,
): number {
  const areaRateHaH = (widthM * speedKph * efficiency) / 10;
  return areaRateHaH * ACRES_PER_HECTARE;
}

// @lat: [[engine-support#Engine support utilities#Memory and physics]]
/** Computes pass geometry, area rate, and time from */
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

/**
 * Zone planner: a zone is a length-preserving strip (same `lengthM`, width
 * scaled by `zoneAcres / field.acres`). A single zone covering the whole field
 * plans byte-identically to the legacy whole-field plan; multi-zone orders plan
 * in input order and the machine stays bound across zones.
 */
export function planZoneOperation(
  field: FieldGeometry,
  zoneAcres: number,
  operation: OperationPhysics,
): OperationPlan {
  if (
    !Number.isFinite(zoneAcres) ||
    zoneAcres <= 0 ||
    !Number.isFinite(field.acres) ||
    zoneAcres - field.acres > 1e-9
  ) {
    throw new RangeError(
      'zone acres must be finite, positive, and <= field acres',
    );
  }
  const zoneWidthM = (field.widthM * zoneAcres) / field.acres;
  return planOperation(
    { acres: zoneAcres, widthM: zoneWidthM, lengthM: field.lengthM },
    operation,
  );
}

/** Structured multi zone plan exchanged between physics callers. */
export interface MultiZonePlan {
  readonly zonePlans: readonly OperationPlan[];
  readonly distanceKm: number;
  readonly timeHours: number;
  readonly areaRateAcH: number;
}

/** Ordered per-zone plans plus summed distance/time (zone order preserved). */
export function planMultiZoneOperation(
  field: FieldGeometry,
  zoneAcres: readonly number[],
  operation: OperationPhysics,
): MultiZonePlan {
  if (zoneAcres.length === 0) {
    throw new RangeError('multi-zone plans need at least one zone');
  }
  const zonePlans = zoneAcres.map((acres) =>
    planZoneOperation(field, acres, operation),
  );
  const distanceKm = zonePlans.reduce((sum, plan) => sum + plan.distanceKm, 0);
  const timeHours = zonePlans.reduce((sum, plan) => sum + plan.timeHours, 0);
  const totalAcres = zoneAcres.reduce((sum, acres) => sum + acres, 0);
  const areaRateAcH =
    timeHours > 0 ? totalAcres / timeHours : (zonePlans[0]?.areaRateAcH ?? 0);
  return { zonePlans, distanceKm, timeHours, areaRateAcH };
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
