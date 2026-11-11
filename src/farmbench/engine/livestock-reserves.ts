/**
 * Feed/water reserve quality, freezing, body-condition drift and expected
 * daily mortality for livestock groups.
 *
 * The live tick stores reserves as quantities only. Quality, freeze state and
 * condition are derived from price-per-kg, weather and weight/health so no new
 * persisted field is required. Values are provisional calibration inputs and
 * are tagged in the husbandry realism catalog.
 */

/** Derived quality of the feed and water a group can actually use. */
export interface ReserveQuality {
  /** Usable feed share 0..1 after spoilage/mould discount. */
  readonly feedQuality: number;
  /** Usable water share 0..1 after nitrate/salinity discount. */
  readonly waterQuality: number;
  /** Frozen water share 0..1 (waterers need thawing/heating). */
  readonly frozenWaterFraction: number;
}

export interface ConditionDriftResult {
  readonly conditionScore: number;
  readonly healthDelta: number;
  readonly reasons: readonly string[];
}

export interface DailyMortalityInput {
  readonly head: number;
  readonly conditionScore: number;
  readonly healthPct: number;
  readonly feedSufficiency: number;
  readonly waterSufficiency: number;
  readonly thermalStress?: number;
  readonly overcrowding?: number;
  readonly diseaseSeverity?: number;
  readonly ageClass?: 'young' | 'adult' | 'old';
}

export interface DailyMortalityResult {
  readonly rate: number;
  readonly headLost: number;
  readonly causes: readonly string[];
}

/** Reference feed value (cents/kg) at which quality is considered nominal. */
export const NOMINAL_FEED_VALUE_CENTS_PER_KG = 30;

/** Productive feed value multiplier from stored value per kg. */
export function feedQualityFromValue(
  valueCentsPerKg: number,
  referenceCentsPerKg = NOMINAL_FEED_VALUE_CENTS_PER_KG,
): number {
  if (!Number.isFinite(valueCentsPerKg) || valueCentsPerKg < 0) {
    throw new RangeError('feed value must be finite and non-negative');
  }
  if (!Number.isFinite(referenceCentsPerKg) || referenceCentsPerKg <= 0) {
    throw new RangeError('reference feed value must be finite and positive');
  }
  const ratio = valueCentsPerKg / referenceCentsPerKg;
  if (ratio >= 0.9) return 1;
  // Cheap lots are assumed to contain a larger spoiled/mouldy share.
  return Math.max(0.5, Math.min(1, 0.5 + ratio * 0.5556));
}

/** Water quality from nitrate/salinity tests, expressed as a 0..1 share. */
export function waterQualityFromTest(
  nitratePpm: number,
  salinityPpt = 0,
): number {
  if (!Number.isFinite(nitratePpm) || nitratePpm < 0) {
    throw new RangeError('nitrate must be finite and non-negative');
  }
  if (!Number.isFinite(salinityPpt) || salinityPpt < 0) {
    throw new RangeError('salinity must be finite and non-negative');
  }
  const nitrateFactor = Math.max(0, 1 - nitratePpm / 200);
  const salinityFactor = Math.max(0, 1 - salinityPpt / 8);
  return Math.round(Math.min(nitrateFactor, salinityFactor) * 1000) / 1000;
}

/** Share of a water reserve frozen at a minimum temperature. */
export function waterFreezeFraction(tMinC: number, heated = false): number {
  if (!Number.isFinite(tMinC)) {
    throw new RangeError('minimum temperature must be finite');
  }
  if (heated) return 0;
  if (tMinC > 0) return 0;
  // A shallow trough freezes quickly below -5 C; shallow ice forms at 0 C.
  if (tMinC <= -15) return 1;
  if (tMinC <= -5) return 0.75;
  return Math.min(1, Math.max(0, -tMinC / 5) * 0.5 + 0.25);
}

/** Applies a quality share to a stored quantity. */
export function usableReserve(quantity: number, quality: number): number {
  if (!Number.isFinite(quantity) || quantity < 0) {
    throw new RangeError('reserve quantity must be finite and non-negative');
  }
  if (!Number.isFinite(quality) || quality < 0 || quality > 1) {
    throw new RangeError('reserve quality must be between 0 and 1');
  }
  return quantity * quality;
}

/** Converts a health score into a coarse 1..5 body-condition proxy. */
export function conditionScoreFromHealth(healthPct: number): number {
  if (!Number.isFinite(healthPct) || healthPct < 0 || healthPct > 100) {
    throw new RangeError('health must be between 0 and 100');
  }
  return Math.max(1, Math.min(5, 1 + (healthPct / 100) * 4));
}

/**
 * Daily body-condition drift. Adequate feed/water and good health slowly
 * repair condition; a shortfall or thermal/disease load erodes it. Returns the
 * new score and the health effect of the change.
 */
export function conditionDrift(input: {
  readonly conditionScore: number;
  readonly feedSufficiency: number;
  readonly waterSufficiency: number;
  readonly healthPct: number;
  readonly thermalStress?: number;
  readonly diseaseSeverity?: number;
}): ConditionDriftResult {
  const condition = assertCondition(input.conditionScore);
  const feed = clamp01(input.feedSufficiency);
  const water = clamp01(input.waterSufficiency);
  const health = clamp01(input.healthPct / 100);
  const thermal = Math.max(0, input.thermalStress ?? 0);
  const disease = clamp01(input.diseaseSeverity ?? 0);
  const reasons: string[] = [];
  let delta = 0.02;
  if (feed < 1) {
    delta -= (1 - feed) * 0.25;
    reasons.push('feed shortfall');
  }
  if (water < 1) {
    delta -= (1 - water) * 0.35;
    reasons.push('water shortfall');
  }
  if (thermal > 0) {
    delta -= thermal * 0.15;
    reasons.push('thermal stress');
  }
  if (disease > 0) {
    delta -= disease * 0.2;
    reasons.push('disease load');
  }
  if (health < 0.5) {
    delta -= 0.1;
    reasons.push('low health');
  } else if (health > 0.85 && feed >= 1 && water >= 1) {
    delta += 0.02;
  }
  const conditionScore = Math.max(1, Math.min(5, condition + delta));
  const healthDelta =
    delta < 0 ? Math.max(-2, delta * 8) : Math.min(0.5, delta * 4);
  return {
    conditionScore: Math.round(conditionScore * 100) / 100,
    healthDelta: Math.round(healthDelta * 100) / 100,
    reasons,
  };
}

/**
 * Expected daily mortality from starvation, thirst, condition, thermal load,
 * crowding, disease and age. Returns an expected rate plus integer head loss.
 */
export function dailyMortality(
  input: DailyMortalityInput,
): DailyMortalityResult {
  if (!Number.isSafeInteger(input.head) || input.head < 0) {
    throw new RangeError('head must be a non-negative safe integer');
  }
  const condition = assertCondition(input.conditionScore);
  const health = clamp01(input.healthPct / 100);
  const feed = clamp01(input.feedSufficiency);
  const water = clamp01(input.waterSufficiency);
  const thermal = Math.max(0, input.thermalStress ?? 0);
  const crowding = Math.max(0, input.overcrowding ?? 0);
  const disease = clamp01(input.diseaseSeverity ?? 0);
  const age = input.ageClass ?? 'adult';
  const causes: string[] = [];
  let rate = 0.0002;
  if (feed < 1) {
    rate += (1 - feed) * 0.02;
    causes.push('feed');
  }
  if (water < 1) {
    rate += (1 - water) * 0.035;
    causes.push('water');
  }
  if (condition < 3) {
    rate += (3 - condition) * 0.004;
    causes.push('condition');
  }
  if (health < 0.6) {
    rate += (0.6 - health) * 0.01;
    causes.push('health');
  }
  if (thermal > 0.5) {
    rate += (thermal - 0.5) * 0.01;
    causes.push('thermal');
  }
  if (crowding > 0.85) {
    rate += (crowding - 0.85) * 0.02;
    causes.push('crowding');
  }
  if (disease > 0) {
    rate += disease * 0.02;
    causes.push('disease');
  }
  if (age === 'young') {
    rate += 0.002;
    causes.push('young stock');
  } else if (age === 'old') {
    rate += 0.001;
    causes.push('aged stock');
  }
  const bounded = Math.min(1, rate);
  const headLost =
    bounded >= 0.5
      ? Math.ceil(input.head * bounded)
      : Math.floor(input.head * bounded);
  return {
    rate: Math.round(bounded * 100000) / 100000,
    headLost: Math.max(0, Math.min(input.head, headLost)),
    causes,
  };
}

/** Daily requirement coverage from stored reserves. */
export function reserveCoverageDays(
  reserve: number,
  dailyNeed: number,
): number {
  if (!Number.isFinite(reserve) || reserve < 0) {
    throw new RangeError('reserve must be finite and non-negative');
  }
  if (!Number.isFinite(dailyNeed) || dailyNeed < 0) {
    throw new RangeError('daily need must be finite and non-negative');
  }
  if (dailyNeed === 0) return Number.POSITIVE_INFINITY;
  return reserve / dailyNeed;
}

/** Builds the agent-facing reserve quality/coverage report for one herd. */
export function reserveQualityReport(input: {
  readonly feedReserveKg: number;
  readonly feedReserveValueCents: number;
  readonly waterReserveL: number;
  readonly tMinC: number;
  readonly heatedWater?: boolean;
  readonly dailyFeedKg: number;
  readonly dailyWaterL: number;
}): {
  readonly feedQuality: number;
  readonly waterQuality: number;
  readonly frozenWaterFraction: number;
  readonly usableFeedKg: number;
  readonly usableWaterL: number;
  readonly feedDaysRemaining: number;
  readonly waterDaysRemaining: number;
  readonly alerts: readonly string[];
} {
  const valuePerKg =
    input.feedReserveKg > 0
      ? input.feedReserveValueCents / input.feedReserveKg
      : NOMINAL_FEED_VALUE_CENTS_PER_KG;
  const feedQuality = feedQualityFromValue(valuePerKg);
  const frozenWaterFraction = waterFreezeFraction(
    input.tMinC,
    input.heatedWater,
  );
  const waterQuality = 1 - frozenWaterFraction * 0.9;
  const usableFeedKg = usableReserve(input.feedReserveKg, feedQuality);
  const usableWaterL = usableReserve(input.waterReserveL, waterQuality);
  const alerts: string[] = [];
  if (feedQuality < 0.8) alerts.push('low feed quality');
  if (frozenWaterFraction > 0) alerts.push('water frozen');
  if (reserveCoverageDays(usableFeedKg, input.dailyFeedKg) < 1) {
    alerts.push('feed under one day');
  }
  if (reserveCoverageDays(usableWaterL, input.dailyWaterL) < 1) {
    alerts.push('water under one day');
  }
  return {
    feedQuality,
    waterQuality,
    frozenWaterFraction,
    usableFeedKg: Math.round(usableFeedKg * 100) / 100,
    usableWaterL: Math.round(usableWaterL * 100) / 100,
    feedDaysRemaining: roundDays(
      reserveCoverageDays(usableFeedKg, input.dailyFeedKg),
    ),
    waterDaysRemaining: roundDays(
      reserveCoverageDays(usableWaterL, input.dailyWaterL),
    ),
    alerts,
  };
}

/** Round days. */
function roundDays(value: number): number {
  return Number.isFinite(value) ? Math.round(value * 10) / 10 : 999;
}

function assertCondition(value: number): number {
  if (!Number.isFinite(value) || value < 1 || value > 5) {
    throw new RangeError('condition score must be between 1 and 5');
  }
  return value;
}

/** Clamp01. */
function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}
