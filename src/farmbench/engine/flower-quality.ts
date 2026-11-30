/** State-derived flower grading, vase-life, and cold-holding degradation. */
import {
  FLOWER_GRADES,
  type FlowerCropId,
  type FlowerGrade,
  isFlowerCropId,
} from './flower-contract.ts';
import { FLOWERING_HEAT_RULES } from './timing-curves.ts';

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

// @lat: [[flowers#Quality, storage, and postharvest]]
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
  const linkedCooler =
    typeof input.holdingTemperatureC === 'number' ||
    typeof input.holdingRhPct === 'number';
  const mode = input.holdingMode ?? (linkedCooler ? 'cooler' : 'no_cooler');
  const temperature =
    mode === 'no_cooler'
      ? NO_COOLER_TEMPERATURE_C
      : (input.holdingTemperatureC ?? 12);
  const humidity =
    mode === 'no_cooler' ? NO_COOLER_RH_PCT : (input.holdingRhPct ?? 70);
  const temperaturePenalty = clamp((temperature - 4) * 0.18, 0, 3);
  const humidityPenalty =
    humidity < 80 ? clamp((80 - humidity) * 0.03, 0, 2) : 0;
  const spoilage = Number.isFinite(input.spoilageFactor)
    ? Math.max(1, Math.min(2, input.spoilageFactor ?? 1))
    : 1;
  const decayPerDay = (1 + temperaturePenalty + humidityPenalty) * spoilage;
  const remaining = Math.max(
    0,
    input.quality.remainingVaseLifeDays - input.days * decayPerDay,
  );
  const turgorPct = Math.round(
    clamp(input.quality.turgorPct - input.days * decayPerDay * 3, 0, 100),
  );
  const damagePct = Math.round(
    clamp(input.quality.damagePct + input.days * decayPerDay * 2, 0, 100),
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

/**
 * Converts a flower crop id and grade into a lot grade label.
 */
export function flowerLotGrade(
  cropId: FlowerCropId,
  grade: FlowerGrade,
): string {
  return `${cropId}:${grade}`;
}

/**
 * Resolves the sale grade for a persisted flower lot. Purpose: every flower
 * outlet must price from the lot's persisted grade — never a caller label or a
 * grain default — so Night decay downgrades reach cash. Owner:
 * engine/flower-quality.ts. Sync: prefers the stamped lot grade, then the
 * persisted flower-quality snapshot grade, and floors to `cull` when neither
 * is a valid florist grade.
 */
export function persistedFlowerSaleGrade(lot: {
  readonly grade?: string | null;
  readonly storageQuality?: {
    readonly flowerQuality?: { readonly grade?: string | null } | null;
  } | null;
}): FlowerGrade {
  const stamped = lot.grade;
  if (typeof stamped === 'string' && isFlowerGrade(stamped)) {
    return stamped as FlowerGrade;
  }
  const snapshot = lot.storageQuality?.flowerQuality?.grade;
  if (typeof snapshot === 'string' && isFlowerGrade(snapshot)) {
    return snapshot as FlowerGrade;
  }
  return 'cull';
}
