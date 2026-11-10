/**
 * Apiary quality, economics and geography (M8-06).
 *
 * Adds honey grading, extraction labour, dry-storage keepability, a richer
 * forage index, buyer standing and placement geography on top of the colony
 * dynamics. All helpers are pure and bounded so the apiary system and tools can
 * share them without new persisted state.
 */

/** Calibrated extraction throughput (kg honey per worker-day). */
export const HONEY_EXTRACTION_KG_PER_WORKER_DAY = 200;

/** Calibrated bloom foraging temperature band (C). */
export const FORAGE_MIN_BLOOM_TEMP_C = 12;
export const FORAGE_MAX_BLOOM_TEMP_C = 38;
export const FORAGE_OPTIMAL_MAX_TEMP_C = 32;

export type HoneyGrade = 'A' | 'B' | 'C' | 'processing';

export interface HoneyQuality {
  readonly grade: HoneyGrade;
  readonly moisturePct: number;
  readonly floralPurityPct: number;
  readonly crystallized: boolean;
  readonly residueViolation: boolean;
  readonly priceMultiplier: number;
  readonly issues: readonly string[];
}

/** Grades raw extracted honey from moisture, purity, crystallization and residue. */
export function honeyGrade(input: {
  readonly moisturePct: number;
  readonly floralPurityPct?: number;
  readonly crystallized?: boolean;
  readonly residueViolation?: boolean;
}): HoneyQuality {
  if (
    !Number.isFinite(input.moisturePct) ||
    input.moisturePct < 0 ||
    input.moisturePct > 100
  ) {
    throw new RangeError('honey moisture must be between 0 and 100');
  }
  const purity = Math.max(0, Math.min(100, input.floralPurityPct ?? 90));
  if (!Number.isFinite(purity)) {
    throw new RangeError('floral purity must be finite');
  }
  const issues: string[] = [];
  if (input.residueViolation === true) issues.push('treatment residue');
  if (input.crystallized === true) issues.push('crystallized');
  if (input.moisturePct > 18.6) issues.push('moisture above grade A');
  if (purity < 80) issues.push('low floral purity');
  let grade: HoneyGrade;
  if (input.residueViolation === true) grade = 'processing';
  else if (input.moisturePct <= 18.6 && purity >= 90 && !input.crystallized)
    grade = 'A';
  else if (input.moisturePct <= 20 && purity >= 80) grade = 'B';
  else if (input.moisturePct <= 22) grade = 'C';
  else grade = 'processing';
  const multipliers: Record<HoneyGrade, number> = {
    A: 1,
    B: 0.9,
    C: 0.72,
    processing: 0.4,
  };
  return {
    grade,
    moisturePct: input.moisturePct,
    floralPurityPct: purity,
    crystallized: input.crystallized === true,
    residueViolation: input.residueViolation === true,
    priceMultiplier: multipliers[grade],
    issues,
  };
}

/** Extraction labour: one worker-day per ~200 kg plus setup time. */
export function extractionLabour(input: {
  readonly honeyKg: number;
  readonly crewSize?: number;
  readonly hourlyWageCents?: number;
}): {
  readonly workerHours: number;
  readonly workerDays: number;
  readonly costCents: number;
} {
  if (!Number.isFinite(input.honeyKg) || input.honeyKg < 0) {
    throw new RangeError('honey kg must be finite and non-negative');
  }
  const crew = Math.max(1, Math.floor(input.crewSize ?? 1));
  const wage = Math.max(0, input.hourlyWageCents ?? 1_800);
  const workerHours = Math.ceil(
    (input.honeyKg / HONEY_EXTRACTION_KG_PER_WORKER_DAY) * 8 + 0.5,
  );
  return {
    workerHours,
    workerDays: Math.round((workerHours / 8) * 10) / 10,
    costCents: Math.round(workerHours * wage * crew),
  };
}

/**
 * Dry ambient storage keepability. Honey is shelf-stable when dry, but high
 * moisture, heat and humidity allow fermentation and grade loss.
 */
export function dryStorageSuitability(input: {
  readonly moisturePct: number;
  readonly tempC: number;
  readonly humidityPct: number;
  readonly days: number;
}): {
  readonly keepable: boolean;
  readonly lossPct: number;
  readonly gradeAfterDays: HoneyGrade;
  readonly issues: readonly string[];
} {
  for (const [label, value] of [
    ['moisture', input.moisturePct],
    ['temperature', input.tempC],
    ['humidity', input.humidityPct],
    ['days', input.days],
  ] as const) {
    if (!Number.isFinite(value) || value < 0) {
      throw new RangeError(`${label} must be finite and non-negative`);
    }
  }
  const issues: string[] = [];
  let lossPct = 0;
  if (input.tempC > 30) {
    lossPct += Math.min(10, (input.tempC - 30) * 0.5);
    issues.push('storage too warm');
  }
  if (input.humidityPct > 65) {
    lossPct += Math.min(15, (input.humidityPct - 65) * 0.4);
    issues.push('storage too humid');
  }
  if (input.moisturePct > 18.6) {
    lossPct += Math.min(20, (input.moisturePct - 18.6) * 5);
    issues.push('high moisture honey');
  }
  lossPct = Math.min(60, lossPct * Math.max(0, input.days) ** 0.5);
  const projected = honeyGrade({
    moisturePct: input.moisturePct,
    floralPurityPct: 92,
    crystallized: input.tempC < 10 && input.days > 90,
  });
  const gradeAfterDays: HoneyGrade =
    lossPct <= 2
      ? projected.grade
      : lossPct <= 8
        ? 'B'
        : lossPct <= 20
          ? 'C'
          : 'processing';
  return {
    keepable: gradeAfterDays !== 'processing',
    lossPct: Math.round(lossPct * 10) / 10,
    gradeAfterDays,
    issues,
  };
}

/**
 * Forage index 0..1 from bloom temperature, wind, rain and bloom presence.
 * Replaces the provisional rain-only proxy for reporting and contract checks.
 */
export function forageIndex(input: {
  readonly tMaxC: number;
  readonly tMinC: number;
  readonly windMs: number;
  readonly precipMm: number;
  readonly blooming: boolean;
}): number {
  if (!input.blooming) return 0;
  for (const [label, value] of [
    ['maximum temperature', input.tMaxC],
    ['minimum temperature', input.tMinC],
    ['wind', input.windMs],
    ['precipitation', input.precipMm],
  ] as const) {
    if (!Number.isFinite(value)) {
      throw new RangeError(`${label} must be finite`);
    }
  }
  if (input.precipMm > 5) return 0;
  const tempScore =
    input.tMaxC < FORAGE_MIN_BLOOM_TEMP_C ||
    input.tMaxC > FORAGE_MAX_BLOOM_TEMP_C
      ? 0.2
      : input.tMaxC >= 18 && input.tMaxC <= FORAGE_OPTIMAL_MAX_TEMP_C
        ? 1
        : 0.65;
  const windScore =
    input.windMs <= 4 ? 1 : Math.max(0.2, 1 - (input.windMs - 4) * 0.12);
  const rainScore =
    input.precipMm === 0 ? 1 : Math.max(0, 1 - input.precipMm / 5);
  const frostPenalty = input.tMinC < 2 ? 0.7 : 1;
  return (
    Math.round(tempScore * windScore * rainScore * frostPenalty * 1000) / 1000
  );
}

export interface BuyerStanding {
  readonly score: number;
  readonly band: 'preferred' | 'reliable' | 'watch' | 'suspended';
  readonly premiumPct: number;
  readonly inspectionFrequency: number;
}

/** Buyer standing from contract fulfilment and residue violations. */
export function buyerStanding(input: {
  readonly deliveredContracts: number;
  readonly missedContracts: number;
  readonly residueViolations: number;
  readonly yearsTrading?: number;
}): BuyerStanding {
  for (const [label, value] of [
    ['delivered contracts', input.deliveredContracts],
    ['missed contracts', input.missedContracts],
    ['residue violations', input.residueViolations],
  ] as const) {
    if (!Number.isFinite(value) || value < 0) {
      throw new RangeError(`${label} must be finite and non-negative`);
    }
  }
  const years = Math.max(0, input.yearsTrading ?? 1);
  const total = input.deliveredContracts + input.missedContracts;
  const fulfilment = total === 0 ? 0.8 : input.deliveredContracts / total;
  const score = Math.round(
    Math.max(
      0,
      Math.min(
        100,
        50 +
          (fulfilment - 0.8) * 100 +
          Math.min(20, years * 4) -
          input.residueViolations * 18,
      ),
    ),
  );
  const band: BuyerStanding['band'] =
    score >= 85
      ? 'preferred'
      : score >= 60
        ? 'reliable'
        : score >= 30
          ? 'watch'
          : 'suspended';
  const premiumPct =
    band === 'preferred'
      ? 6
      : band === 'reliable'
        ? 2
        : band === 'watch'
          ? 0
          : -15;
  return {
    score,
    band,
    premiumPct,
    inspectionFrequency:
      band === 'preferred'
        ? 0.25
        : band === 'watch'
          ? 2
          : band === 'suspended'
            ? 4
            : 1,
  };
}

/** Placement geography multiplier from bloom distance, water, shade, windbreak. */
export function geographyForageFactor(input: {
  readonly distanceToBloomKm: number;
  readonly waterDistanceKm: number;
  readonly shadePct?: number;
  readonly windbreak?: boolean;
}): number {
  if (
    !Number.isFinite(input.distanceToBloomKm) ||
    input.distanceToBloomKm < 0 ||
    !Number.isFinite(input.waterDistanceKm) ||
    input.waterDistanceKm < 0
  ) {
    throw new RangeError('distances must be finite and non-negative');
  }
  const bloomFactor = Math.max(0.6, 1 - input.distanceToBloomKm / 3);
  const waterFactor =
    input.waterDistanceKm <= 0.5
      ? 1
      : Math.max(0.8, 1 - input.waterDistanceKm * 0.05);
  const shade = Math.max(0, Math.min(1, (input.shadePct ?? 0) / 100));
  const shadeFactor = 1 + shade * 0.05;
  const windFactor = input.windbreak === true ? 1.05 : 1;
  return (
    Math.round(bloomFactor * waterFactor * shadeFactor * windFactor * 1000) /
    1000
  );
}

/** Cost and time to reposition colonies to a new site. */
export function repositionCost(input: {
  readonly colonies: number;
  readonly distanceKm: number;
  readonly labourRateCentsPerHour?: number;
}): { readonly hours: number; readonly costCents: number } {
  if (!Number.isSafeInteger(input.colonies) || input.colonies < 0) {
    throw new RangeError('colonies must be a non-negative integer');
  }
  if (!Number.isFinite(input.distanceKm) || input.distanceKm < 0) {
    throw new RangeError('distance must be finite and non-negative');
  }
  const hours = Math.max(0.5, input.colonies * 0.15 + input.distanceKm * 0.2);
  const rate = Math.max(0, input.labourRateCentsPerHour ?? 1_800);
  return {
    hours: Math.round(hours * 10) / 10,
    costCents: Math.round(hours * rate),
  };
}
