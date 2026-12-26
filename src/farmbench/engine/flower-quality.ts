/** State-derived flower grading, vase-life, and cold-holding degradation. */
import {
  FLOWER_GRADES,
  type FlowerGrade,
  isFlowerCropId,
} from './flower-contract.ts';
import { FLOWERING_HEAT_RULES } from './timing-curves.ts';

// @lat: [[flowers#Ornamental flower enterprise#Quality, storage, and postharvest]]
/**
 * Immutable flower-quality snapshot stamped at harvest. Purpose: a later sale
 * cannot regrade a lot by caller label, and vase-life decay has a persisted
 * starting point. Owner: engine/flower-quality.ts. Sync: carried on inventory
 * lots and validated by storage invariants.
 */
export interface FlowerQualityState {
  readonly grade: FlowerGrade;
  readonly turgorPct: number;
  readonly stemLengthCm: number;
  readonly bloomCount: number;
  readonly damagePct: number;
  readonly initialVaseLifeDays: number;
  readonly remainingVaseLifeDays: number;
}

/**
 * Inputs available to the harvest quality overlay. Purpose: keeps grading
 * state-derived from stand health, weather damage, and cut timing. Owner:
 * engine/flower-quality.ts. Sync: all fields come from persisted stand/lot
 * state or catalog-derived crop identity.
 */
export interface FlowerQualityInput {
  readonly cropId: string;
  readonly cumulativeQuality: number;
  readonly infectionPressurePct?: number;
  readonly hailDamagePct?: number;
  readonly frostDamagePct?: number;
  readonly waterStressPct?: number;
  readonly delayedDays?: number;
  readonly floweringHotDays?: number;
}

const GRADE_ORDER: readonly FlowerGrade[] = FLOWER_GRADES;

/** Clamps a finite number into an inclusive range. */
function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Computes a deterministic florist grade from persisted crop condition.
 * Purpose: all cuts must price from the same state-derived ladder. Owner:
 * engine/flower-quality.ts. Sync: grade names come from FLOWER_GRADES.
 */
export function flowerHarvestGrade(input: FlowerQualityInput): FlowerGrade {
  const hotDays = Number.isFinite(input.floweringHotDays)
    ? Math.max(0, input.floweringHotDays ?? 0)
    : 0;
  const heatRule = isFlowerCropId(input.cropId)
    ? FLOWERING_HEAT_RULES[input.cropId]
    : undefined;
  const heatLossPct =
    heatRule === undefined || hotDays < heatRule.minimumHotDays
      ? 0
      : ((heatRule.minimumLossPctPerDay + heatRule.maximumLossPctPerDay) / 2) *
        hotDays;
  const stress =
    clamp(input.cumulativeQuality, 0, 1) * 100 -
    (input.infectionPressurePct ?? 0) -
    (input.hailDamagePct ?? 0) -
    (input.frostDamagePct ?? 0) -
    (input.waterStressPct ?? 0) -
    (input.delayedDays ?? 0) * 4 -
    heatLossPct;
  if (stress >= 88) return 'florist_a';
  if (stress >= 72) return 'florist_b';
  if (stress >= 50) return 'florist_c';
  return 'cull';
}

/**
 * Builds the immutable harvest flower-quality snapshot.
 */
export function evaluateFlowerQuality(
  input: FlowerQualityInput,
): FlowerQualityState {
  if (!isFlowerCropId(input.cropId)) {
    throw new TypeError(`crop ${input.cropId} has no flower quality contract`);
  }
  const quality = clamp(input.cumulativeQuality, 0, 1);
  const disease = clamp((input.infectionPressurePct ?? 0) / 100, 0, 1);
  const physical = clamp(
    ((input.hailDamagePct ?? 0) + (input.frostDamagePct ?? 0)) / 100,
    0,
    1,
  );
  const delay = clamp((input.delayedDays ?? 0) * 0.03, 0, 0.4);
  const damagePct = clamp(
    (disease * 0.4 + physical * 0.6 + delay) * 100,
    0,
    100,
  );
  const stemBase = input.cropId === 'sunflower_flowers' ? 65 : 50;
  const stemLengthCm = Math.round(
    stemBase * (0.75 + 0.25 * quality) - damagePct * 0.18,
  );
  const bloomBase = input.cropId === 'sunflower_flowers' ? 2 : 5;
  const bloomCount = Math.max(
    1,
    Math.round(bloomBase * (0.7 + 0.3 * quality) - damagePct * 0.03),
  );
  const vaseDays = Math.max(
    1,
    Math.round(
      (input.cropId === 'sunflower_flowers' ? 9 : 7) * quality +
        1 -
        damagePct * 0.04,
    ),
  );
  return {
    grade: flowerHarvestGrade(input),
    turgorPct: Math.round(clamp(quality * 100 - damagePct * 0.35, 20, 100)),
    stemLengthCm: Math.round(clamp(stemLengthCm, 20, 140)),
    bloomCount,
    damagePct: Math.round(clamp(damagePct, 0, 100)),
    initialVaseLifeDays: vaseDays,
    remainingVaseLifeDays: vaseDays,
  };
}

/**
 * Cold-chain inputs for one night pass. Purpose: temperature and humidity
 * must come from persisted holding state, never a caller grade claim.
 */
export interface FlowerNightInput {
  readonly quality: FlowerQualityState;
  readonly days: number;
  readonly holdingTemperatureC?: number | null;
  readonly holdingRhPct?: number | null;
  readonly holdingMode?: 'cooler' | 'no_cooler';
  readonly spoilageFactor?: number;
}

export const NO_COOLER_TEMPERATURE_C = 24;
export const NO_COOLER_RH_PCT = 55;

/** Resolved holding inputs and per-day penalties behind one flower night pass. */
interface FlowerDecayParameters {
  readonly mode: 'cooler' | 'no_cooler';
  readonly temperatureC: number;
  readonly rhPct: number;
  readonly temperaturePenalty: number;
  readonly humidityPenalty: number;
  readonly spoilageFactor: number;
  readonly decayPerDay: number;
}

function flowerDecayParameters(input: FlowerNightInput): FlowerDecayParameters {
  const linkedCooler =
    typeof input.holdingTemperatureC === 'number' ||
    typeof input.holdingRhPct === 'number';
  const mode = input.holdingMode ?? (linkedCooler ? 'cooler' : 'no_cooler');
  const temperatureC =
    mode === 'no_cooler'
      ? NO_COOLER_TEMPERATURE_C
      : (input.holdingTemperatureC ?? 12);
  const rhPct =
    mode === 'no_cooler' ? NO_COOLER_RH_PCT : (input.holdingRhPct ?? 70);
  const temperaturePenalty = clamp((temperatureC - 4) * 0.18, 0, 3);
  const humidityPenalty = rhPct < 80 ? clamp((80 - rhPct) * 0.03, 0, 2) : 0;
  const spoilageFactor = Number.isFinite(input.spoilageFactor)
    ? Math.max(1, Math.min(2, input.spoilageFactor ?? 1))
    : 1;
  const decayPerDay =
    (1 + temperaturePenalty + humidityPenalty) * spoilageFactor;
  return {
    mode,
    temperatureC,
    rhPct,
    temperaturePenalty,
    humidityPenalty,
    spoilageFactor,
    decayPerDay,
  };
}

/** Per-day decay rate and the one-night grade step for a held flower lot. */
export interface FlowerDecayProfile {
  readonly mode: 'cooler' | 'no_cooler';
  readonly holdingTemperatureC: number;
  readonly holdingRhPct: number;
  readonly temperaturePenalty: number;
  readonly humidityPenalty: number;
  readonly spoilageFactor: number;
  readonly decayPerDay: number;
  /** Grade after one more night at these holding conditions. */
  readonly nextGrade: FlowerGrade;
  /** Why the grade can step, when it does. */
  readonly nextGradeReason?: string;
}

/**
 * Resolves the decay profile behind the next night pass without mutating a lot.
 * Purpose: the bench can show the per-day rate, the warm/humidity penalty and
 * the grade the next night would settle at, from the same math as
 * `advanceFlowerQuality`.
 */
export function flowerDecayProfile(
  input: FlowerNightInput,
): FlowerDecayProfile {
  const params = flowerDecayParameters(input);
  const next = advanceFlowerQuality({ ...input, days: 1 });
  const initial = input.quality.initialVaseLifeDays;
  const remainingAfterNight =
    input.quality.remainingVaseLifeDays - params.decayPerDay;
  const damageAfterNight = Math.round(
    clamp(input.quality.damagePct + params.decayPerDay * 2, 0, 100),
  );
  let nextGradeReason: string | undefined;
  if (next.grade !== input.quality.grade) {
    if (remainingAfterNight <= 0 || damageAfterNight >= 75) {
      nextGradeReason = 'vase life exhausted or damage at 75%';
    } else if (remainingAfterNight < initial * 0.35 || damageAfterNight >= 45) {
      nextGradeReason = 'vase life below 35% of initial or damage at 45%';
    } else if (remainingAfterNight < initial * 0.65 || damageAfterNight >= 25) {
      nextGradeReason = 'vase life below 65% of initial or damage at 25%';
    }
  }
  return {
    mode: params.mode,
    holdingTemperatureC: params.temperatureC,
    holdingRhPct: params.rhPct,
    temperaturePenalty: Math.round(params.temperaturePenalty * 100) / 100,
    humidityPenalty: Math.round(params.humidityPenalty * 100) / 100,
    spoilageFactor: params.spoilageFactor,
    decayPerDay: Math.round(params.decayPerDay * 100) / 100,
    nextGrade: next.grade,
    ...(nextGradeReason === undefined ? {} : { nextGradeReason }),
  };
}

/** One step of the monotonic vase-life curve for a held flower lot. */
export interface FlowerVaseLifeCurvePoint {
  readonly inDays: number;
  readonly remainingVaseLifeDays: number;
  readonly grade: FlowerGrade;
}

/**
 * Bounded monotonic vase-life curve from the same per-night decay math as
 * `advanceFlowerQuality`. Stops when the bunch reaches zero vase life.
 */
export function flowerVaseLifeCurve(
  input: FlowerNightInput,
  days = 7,
): readonly FlowerVaseLifeCurvePoint[] {
  const points: FlowerVaseLifeCurvePoint[] = [];
  let quality = input.quality;
  for (let inDays = 1; inDays <= days; inDays += 1) {
    quality = advanceFlowerQuality({ ...input, quality, days: 1 });
    points.push({
      inDays,
      remainingVaseLifeDays: quality.remainingVaseLifeDays,
      grade: quality.grade,
    });
    if (quality.remainingVaseLifeDays <= 0) break;
  }
  return points;
}

/**
 * Degrades flower quality and downgrades the grade monotonically. Purpose:
 * perishable inventory cannot hold premium value forever. Owner:
 * engine/flower-quality.ts. Sync: grade order is the published ladder.
 */
export function advanceFlowerQuality(
  input: FlowerNightInput,
): FlowerQualityState {
  if (!Number.isFinite(input.days) || input.days < 0) {
    throw new RangeError('flower decay days must be non-negative and finite');
  }
  if (input.days === 0) return input.quality;
  const params = flowerDecayParameters(input);
  const remaining = Math.max(
    0,
    input.quality.remainingVaseLifeDays - input.days * params.decayPerDay,
  );
  const turgorPct = Math.round(
    clamp(
      input.quality.turgorPct - input.days * params.decayPerDay * 3,
      0,
      100,
    ),
  );
  const damagePct = Math.round(
    clamp(
      input.quality.damagePct + input.days * params.decayPerDay * 2,
      0,
      100,
    ),
  );
  let index = GRADE_ORDER.indexOf(input.quality.grade);
  if (index < 0) index = 0;
  if (remaining <= 0 || damagePct >= 75) {
    index = GRADE_ORDER.length - 1;
  } else if (
    remaining < input.quality.initialVaseLifeDays * 0.35 ||
    damagePct >= 45
  ) {
    index = Math.max(index, 2);
  } else if (
    remaining < input.quality.initialVaseLifeDays * 0.65 ||
    damagePct >= 25
  ) {
    index = Math.max(index, 1);
  }
  return {
    ...input.quality,
    grade: GRADE_ORDER[index] ?? 'cull',
    turgorPct,
    damagePct,
    remainingVaseLifeDays: Math.round(remaining * 10) / 10,
  };
}

/**
 * True when a grade string belongs to the florist ladder.
 */
export function isFlowerGrade(grade: string | null | undefined): boolean {
  return (
    grade !== null &&
    grade !== undefined &&
    (GRADE_ORDER as readonly string[]).includes(grade)
  );
}

/** Resolves the sale grade for a persisted flower lot: every outlet must price
 * from the persisted grade (stamped lot grade, else the flower-quality
 * snapshot) — never a caller label or grain default — flooring to `cull`. */
export function persistedFlowerSaleGrade(lot: {
  readonly grade?: string | null;
  readonly storageQuality?: {
    readonly flowerQuality?: { readonly grade?: string | null } | null;
  } | null;
}): FlowerGrade {
  const labels = [lot.grade, lot.storageQuality?.flowerQuality?.grade].filter(
    (grade): grade is string =>
      typeof grade === 'string' && isFlowerGrade(grade),
  );
  if (labels.length === 0) return 'cull';
  // A lot may carry both a stamped label and a decayed snapshot: the worst
  // grade is the honest sale grade, never the best label.
  return labels.reduce((worst, label) =>
    GRADE_ORDER.indexOf(label as FlowerGrade) >
    GRADE_ORDER.indexOf(worst as FlowerGrade)
      ? (label as FlowerGrade)
      : (worst as FlowerGrade),
  ) as FlowerGrade;
}
