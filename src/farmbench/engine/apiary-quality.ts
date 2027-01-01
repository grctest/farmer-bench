/** Apiary quality, economics and geography: honey grading, extraction labour,
 * dry-storage keepability, forage index, buyer standing and placement geography on
 * top of colony dynamics. All helpers are pure and bounded, adding no persisted state. */

import shippedApiaryCatalog from '../catalog/data/apiary/apiary.json' with {
  type: 'json',
};
import {
  apiaryBloomActive,
  cutBlackoutUntilDate,
  FORAGE_CUT_NECTAR_WINDOW_DAYS,
  type NectarSeasonView,
  nectarSeasonView,
} from './apiary-bloom.ts';
import { FORAGE_DEARTH_GRACE_TICKS } from './apiary-gates.ts';
import type { ApiaryState } from './bees.ts';
import { loadedWageCentsPerHour } from './calibrated-livestock.ts';
import { type WorkerState, workerAvailable } from './labor.ts';
import { BLOOM_CROPS } from './pollination-crops.ts';
import type { HiveSiteKind } from './state/foundation-seams.ts';
import type { FarmState } from './state/types.ts';

// @lat: [[enterprise-economics#Enterprise economics#Apiary quality]]
/** Calibrated extraction throughput (kg honey per worker-day). */
export const HONEY_EXTRACTION_KG_PER_WORKER_DAY = 200;

/** Default per-harvest extraction capacity (kg) without booked capacity. */
export const DEFAULT_EXTRACTION_CAPACITY_KG = 200;

/** Default dry-storage capacity (kg) without extra storage booked. */
export const DEFAULT_STORAGE_CAPACITY_KG = 500;

/** Default honey buyer channel capacity (lb) per sale without a contract. */
export const DEFAULT_BUYER_CHANNEL_LB = 500;

/**
 * Temperature below which foraging is heavily discounted (the score drops to
 * 0.2); it is the bloom-band floor, not a hard flight minimum.
 */
export const FORAGE_MIN_BLOOM_TEMP_C = 12;
/**
 * Upper end of the calibrated bloom-foraging temperature band (degrees C).
 * Owner: engine/apiary-quality.ts. Sync: keep in band with
 * FORAGE_MIN_BLOOM_TEMP_C (12 C) and FORAGE_OPTIMAL_MAX_TEMP_C (32 C); the
 * bee forage path consumes all three.
 */
export const FORAGE_MAX_BLOOM_TEMP_C = 35;
/**
 * Optimal upper foraging temperature (degrees C, calibrated).
 * Owner: engine/apiary-quality.ts. Sync: must stay below FORAGE_MAX_BLOOM_TEMP_C
 * (35 C) and above FORAGE_MIN_BLOOM_TEMP_C (12 C).
 */
export const FORAGE_OPTIMAL_MAX_TEMP_C = 32;
/** Lower end of the optimal foraging band (degrees C). */
export const FORAGE_OPTIMAL_MIN_TEMP_C = 18;

/** Bounded forage floor when no bloom is available (dearth rations, not a total outage). */
export const FORAGE_DEARTH_FLOOR = 0.3;
/** Lowest desiccation gate a drought can drive forage to; never zero. */
export const DROUGHT_DESICCATION_FLOOR = 0.1;

/** Smoke index at which bee flight starts to be curtailed (AQI-style band). */
export const SMOKE_FORAGE_ONSET_INDEX = 35;

/** Smoke index above which smoke can taint extracted honey. */
export const SMOKE_TAINT_ONSET_INDEX = 55;

/** Bounded seasonal Varroa warm-brood peak (day of year) and spread. */
export const VARROA_BROOD_PEAK_DAY = 190;
export const VARROA_BROOD_SPREAD_DAYS = 70;
/** Winter carry multiplier so mite growth never fully stops in cold months. */
export const VARROA_WINTER_GROWTH_FLOOR = 0.08;
/** Floor on the health feedback in mite growth so full health cannot arrest it. */
export const MITE_GROWTH_HEALTH_FLOOR = 0.15;
/** Varroa treatment window published by the apiary catalog (days). */
export const VARROA_TREATMENT_WINDOW_DAYS = 42;
/** Share of mite growth that survives an active varroa treatment window. */
export const VARROA_TREATMENT_GROWTH_SHARE = 0;

/** Bounded smoke flight curtailment: 1 in clean air down to 0 in heavy smoke. */
export function smokeForageFactor(smokeIndex: number): number {
  if (!Number.isFinite(smokeIndex) || smokeIndex <= SMOKE_FORAGE_ONSET_INDEX) {
    return 1;
  }
  return Math.max(
    0,
    Math.min(
      1,
      1 -
        (smokeIndex - SMOKE_FORAGE_ONSET_INDEX) /
          (100 - SMOKE_FORAGE_ONSET_INDEX),
    ),
  );
}

// @lat: [[environmental-systems#Environmental systems#Waste handling#Night-bound inspection and advisory separation]]
/** Cumulative smoke-taint risk (percent) for a colony over consecutive smoky days. */
export function smokeHoneyTaintRisk(smokeIndex: number, days: number): number {
  if (
    !Number.isFinite(smokeIndex) ||
    !Number.isFinite(days) ||
    days <= 0 ||
    smokeIndex <= SMOKE_TAINT_ONSET_INDEX
  ) {
    return 0;
  }
  const intensity =
    (smokeIndex - SMOKE_TAINT_ONSET_INDEX) / (100 - SMOKE_TAINT_ONSET_INDEX);
  return Math.min(100, Math.round(intensity * days * 4 * 10) / 10);
}

// @lat: [[environmental-systems#Environmental systems#Environmental readiness integration]]
/** Warm-brood/temperature multiplier for seasonal Varroa growth (0..1). */
export function varroaSeasonFactor(day: number, tMaxC?: number): number {
  if (!Number.isFinite(day)) return VARROA_WINTER_GROWTH_FLOOR;
  const offset = (day - VARROA_BROOD_PEAK_DAY) / VARROA_BROOD_SPREAD_DAYS;
  const seasonal =
    VARROA_WINTER_GROWTH_FLOOR +
    (1 - VARROA_WINTER_GROWTH_FLOOR) * Math.exp(-offset * offset);
  const thermal =
    tMaxC === undefined
      ? 1
      : 0.5 + 0.5 * Math.max(0, Math.min(1, (tMaxC - 5) / 20));
  return Math.round(seasonal * thermal * 1000) / 1000;
}

/**
 * Share of mite growth that survives a varroa treatment: zero inside the
 * treatment window, one once it has elapsed or when none is running.
 */
export function varroaTreatmentGrowthFactor(input: {
  readonly elapsedDays: number;
  readonly treatmentDays?: number;
}): number {
  const treatmentDays = input.treatmentDays ?? VARROA_TREATMENT_WINDOW_DAYS;
  if (
    !Number.isFinite(input.elapsedDays) ||
    input.elapsedDays < 0 ||
    !(treatmentDays > 0)
  ) {
    return 1;
  }
  return input.elapsedDays < treatmentDays ? VARROA_TREATMENT_GROWTH_SHARE : 1;
}

/** Seasonal mite growth with an active treatment's suppression applied. */
export function varroaGrowthFactor(input: {
  readonly day: number;
  readonly tMaxC?: number;
  readonly treatmentElapsedDays?: number;
  readonly treatmentDays?: number;
}): number {
  const seasonal = varroaSeasonFactor(input.day, input.tMaxC);
  if (input.treatmentElapsedDays === undefined) return seasonal;
  return (
    seasonal *
    varroaTreatmentGrowthFactor({
      elapsedDays: input.treatmentElapsedDays,
      ...(input.treatmentDays === undefined
        ? {}
        : { treatmentDays: input.treatmentDays }),
    })
  );
}

/** Bounded drought desiccation factor (0..1) for nectar forage. */
export function droughtDesiccationFactor(droughtSeverity: number): number {
  if (!Number.isFinite(droughtSeverity) || droughtSeverity <= 0) return 1;
  return Math.max(
    DROUGHT_DESICCATION_FLOOR,
    1 - 1.25 * Math.min(1, droughtSeverity),
  );
}

/** Named honey grade variant used across apiary quality. */
export type HoneyGrade = 'A' | 'B' | 'C' | 'processing';

/** Structured honey quality exchanged between apiary quality callers. */
export interface HoneyQuality {
  readonly grade: HoneyGrade;
  readonly moisturePct: number;
  readonly floralPurityPct: number;
  readonly crystallized: boolean;
  readonly residueViolation: boolean;
  readonly smokeTaintPct: number;
  readonly priceMultiplier: number;
  readonly issues: readonly string[];
}

// @lat: [[enterprise-economics#Enterprise economics]]
/** Grades raw extracted honey from moisture, purity, crystallization, residue and smoke taint. */
export function honeyGrade(input: {
  readonly moisturePct: number;
  readonly floralPurityPct?: number;
  readonly crystallized?: boolean;
  readonly residueViolation?: boolean;
  readonly smokeTaintPct?: number;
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
  const smokeTaintPct = Math.max(0, Math.min(100, input.smokeTaintPct ?? 0));
  const issues: string[] = [];
  if (input.residueViolation === true) issues.push('treatment residue');
  if (input.crystallized === true) issues.push('crystallized');
  if (smokeTaintPct > 0) issues.push('smoke taint');
  if (input.moisturePct > 18.6) issues.push('moisture above grade A');
  if (purity < 80) issues.push('low floral purity');
  let grade: HoneyGrade;
  if (input.residueViolation === true) grade = 'processing';
  else if (input.moisturePct <= 18.6 && purity >= 90 && !input.crystallized)
    grade = 'A';
  else if (input.moisturePct <= 20 && purity >= 80) grade = 'B';
  else if (input.moisturePct <= 22) grade = 'C';
  else grade = 'processing';
  if (grade !== 'processing' && smokeTaintPct >= 25) grade = 'processing';
  else if (grade === 'A' && smokeTaintPct > 8) grade = 'C';
  else if (grade === 'A' && smokeTaintPct > 0) grade = 'B';
  else if (grade === 'B' && smokeTaintPct > 8) grade = 'C';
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
    smokeTaintPct,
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
  const rawHours =
    (input.honeyKg / HONEY_EXTRACTION_KG_PER_WORKER_DAY) * 8 + 0.25;
  // Bill extraction in half-hour steps so a one-pound lot does not pay a
  // full unrounded hour of setup labour.
  const workerHours = Math.ceil(rawHours * 2) / 2;
  return {
    workerHours,
    workerDays: Math.round((workerHours / 8) * 10) / 10,
    costCents: Math.round(workerHours * wage * crew),
  };
}

// @lat: [[livestock#Livestock and apiary#Apiary]]
/** Prices apiary extraction from an employed worker or the loaded owner rate. */
export function apiaryExtractionLabour(input: {
  readonly honeyKg: number;
  readonly workers?: readonly WorkerState[] | undefined;
  readonly requiredHours?: number;
}): {
  readonly workerHours: number;
  readonly workerDays: number;
  readonly costCents: number;
  readonly crewSize: number;
  readonly hourlyWageCents: number;
} {
  const availableWages = (input.workers ?? [])
    .filter((worker) => workerAvailable(worker, input.requiredHours ?? 1))
    .map((worker) => worker.hourlyWageCents)
    .filter((wage) => Number.isSafeInteger(wage) && wage > 0);
  const hourlyWageCents =
    availableWages.length === 0
      ? loadedWageCentsPerHour()
      : Math.round(
          availableWages.reduce((total, wage) => total + wage, 0) /
            availableWages.length,
        );
  const crewSize = 1;
  return {
    ...extractionLabour({
      honeyKg: input.honeyKg,
      crewSize,
      hourlyWageCents,
    }),
    crewSize,
    hourlyWageCents,
  };
}

/** Store temperature (C) above which honey suffers warm-storage grade loss. */
export const HONEY_STORAGE_WARM_ONSET_C = 25;
/** Store temperature (C) and holding days at which honey crystallizes. */
export const HONEY_STORAGE_CRYSTALLIZE_C = 10;
export const HONEY_STORAGE_CRYSTALLIZE_DAYS = 90;
/** Ambient-to-store temperature transfer for a shaded, insulated honey store. */
export const HONEY_STORAGE_TEMP_TRANSFER = 0.85;
/** Per-day share of the store climate that tracks the current ambient day. */
export const HONEY_STORAGE_EMA_ALPHA = 0.35;

/** Storage climate control an agent can buy for the honey store. */
export type HoneyStorageClimateMode = 'ambient' | 'shaded' | 'cool_dry';

/**
 * Bounded storage-control modes: shaded and powered cool-dry stores cost
 * money and pull the store's temperature and humidity away from the weather.
 */
export const HONEY_STORAGE_CLIMATE_MODES: Readonly<
  Record<
    HoneyStorageClimateMode,
    {
      readonly label: string;
      readonly tempOffsetC: number;
      readonly humidityOffsetPct: number;
      readonly weeklyCostCents: number;
    }
  >
> = {
  ambient: {
    label: 'ambient store',
    tempOffsetC: 0,
    humidityOffsetPct: 0,
    weeklyCostCents: 0,
  },
  shaded: {
    label: 'shaded ventilated store',
    tempOffsetC: -3,
    humidityOffsetPct: -8,
    weeklyCostCents: 250,
  },
  cool_dry: {
    label: 'powered cool-dry store',
    tempOffsetC: -8,
    humidityOffsetPct: -18,
    weeklyCostCents: 900,
  },
};

/** True when a value names a supported honey storage climate mode. */
export function isHoneyStorageClimateMode(
  value: unknown,
): value is HoneyStorageClimateMode {
  return value === 'ambient' || value === 'shaded' || value === 'cool_dry';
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
  if (input.tempC > HONEY_STORAGE_WARM_ONSET_C) {
    lossPct += Math.min(10, (input.tempC - HONEY_STORAGE_WARM_ONSET_C) * 0.5);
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
    crystallized:
      input.tempC < HONEY_STORAGE_CRYSTALLIZE_C &&
      input.days > HONEY_STORAGE_CRYSTALLIZE_DAYS,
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

/** Ambient-to-store temperature transfer for a shaded, insulated honey store. */
export function honeyStorageTempC(ambientC: number): number {
  if (!Number.isFinite(ambientC)) return 15;
  return (
    Math.round((15 + (ambientC - 15) * HONEY_STORAGE_TEMP_TRANSFER) * 10) / 10
  );
}

/**
 * One default table for a colony with no measured storage climate. Purpose:
 * settlement, harvest, the storage action and every readout must price the
 * same unmeasured lot identically. Owner: apiary quality; sync with the
 * `ApiaryState` storage fields.
 */
export const HONEY_STORAGE_DEFAULTS = {
  tempC: 15,
  humidityPct: 55,
  moisturePct: 17.5,
  floralPurityPct: 92,
} as const;

// @lat: [[livestock#Livestock and apiary#Apiary#Winter ration and honey storage]]
/**
 * Rolls the bounded per-season storage climate forward by one weather day.
 * The store tracks ambient weather through a short exponential moving average
 * (first storage day snaps to the day's store target) so hot spells and cold
 * snaps actually reach the warm-storage and crystallization rules, and buying
 * a shaded or cool-dry store offsets the ambient weather that drives them.
 */
export function advanceHoneyStorage(input: {
  readonly storageTempC: number;
  readonly storageHumidityPct: number;
  readonly storageDays: number;
  readonly ambientHumidityPct: number;
  readonly ambientTempC: number;
  readonly day: number;
  readonly advanceDay?: boolean;
  readonly climateMode?: HoneyStorageClimateMode;
}): {
  readonly tempC: number;
  readonly humidityPct: number;
  readonly days: number;
} {
  if (input.advanceDay === false) {
    return {
      days: input.storageDays,
      humidityPct: input.storageHumidityPct,
      tempC: input.storageTempC,
    };
  }
  const mode =
    HONEY_STORAGE_CLIMATE_MODES[input.climateMode ?? 'ambient'] ??
    HONEY_STORAGE_CLIMATE_MODES.ambient;
  const firstStorageDay = input.storageDays <= 0;
  const days = firstStorageDay ? 1 : Math.min(365, input.storageDays + 1);
  const alpha = firstStorageDay ? 1 : HONEY_STORAGE_EMA_ALPHA;
  const ambientHumidity = Math.max(
    0,
    Math.min(100, input.ambientHumidityPct + mode.humidityOffsetPct),
  );
  const targetTempC = honeyStorageTempC(input.ambientTempC + mode.tempOffsetC);
  return {
    days,
    humidityPct: Math.round(
      input.storageHumidityPct +
        (ambientHumidity - input.storageHumidityPct) * alpha,
    ),
    tempC:
      Math.round(
        (input.storageTempC + (targetTempC - input.storageTempC) * alpha) * 10,
      ) / 10,
  };
}

/** Stored-honey grade, keepability and price from persisted storage conditions. */
export function apiaryStorageQuality(input: {
  readonly moisturePct: number;
  readonly floralPurityPct?: number;
  readonly smokeTaintPct?: number;
  readonly tempC: number;
  readonly humidityPct: number;
  readonly days: number;
}): {
  readonly grade: HoneyGrade;
  readonly lossPct: number;
  readonly priceMultiplier: number;
  readonly crystallized: boolean;
  readonly issues: readonly string[];
} {
  const suitability = dryStorageSuitability({
    moisturePct: input.moisturePct,
    tempC: input.tempC,
    humidityPct: input.humidityPct,
    days: input.days,
  });
  const graded = honeyGrade({
    moisturePct: input.moisturePct,
    ...(input.floralPurityPct === undefined
      ? {}
      : { floralPurityPct: input.floralPurityPct }),
    ...(input.smokeTaintPct === undefined
      ? {}
      : { smokeTaintPct: input.smokeTaintPct }),
    crystallized:
      input.tempC < HONEY_STORAGE_CRYSTALLIZE_C &&
      input.days > HONEY_STORAGE_CRYSTALLIZE_DAYS,
  });
  const rank: Record<HoneyGrade, number> = {
    A: 0,
    B: 1,
    C: 2,
    processing: 3,
  };
  const grade: HoneyGrade =
    rank[suitability.gradeAfterDays] > rank[graded.grade]
      ? suitability.gradeAfterDays
      : graded.grade;
  const multipliers: Record<HoneyGrade, number> = {
    A: 1,
    B: 0.9,
    C: 0.72,
    processing: 0.4,
  };
  return {
    grade,
    lossPct: suitability.lossPct,
    priceMultiplier: multipliers[grade],
    crystallized: input.tempC < 10 && input.days > 90,
    issues: [...suitability.issues, ...graded.issues],
  };
}

/**
 * Forage index 0..1 from bloom temperature, wind, rain and bloom presence.
 * Replaces the provisional rain-only proxy for reporting and contract checks.
 */
export interface ForageGateFactors {
  readonly temperature: number;
  readonly wind: number;
  readonly rain: number;
  readonly frost: number;
  readonly bloom: number;
  readonly smoke: number;
  readonly drought: number;
  /** Driving rain stops foragers outright; the index is zero when true. */
  readonly grounded: boolean;
}

/** Per-gate terms of the forage index, published so a readout can explain it. */
export function forageGateFactors(input: {
  readonly tMaxC: number;
  readonly tMinC: number;
  readonly windMs: number;
  readonly precipMm: number;
  readonly blooming: boolean;
  /** Operational smoke index from the work-window seam; absent means clean air. */
  readonly smokeIndex?: number;
  /** 0..1 drought desiccation severity; absent means no drought. */
  readonly droughtSeverity?: number;
}): ForageGateFactors {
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
  // Driving rain grounds foragers outright; light rain only discounts flight.
  // Grounding is physical, so it does not depend on a bloom being present.
  const grounded = input.precipMm > 5;
  const temperature =
    input.tMaxC < FORAGE_MIN_BLOOM_TEMP_C ||
    input.tMaxC > FORAGE_MAX_BLOOM_TEMP_C
      ? 0.2
      : input.tMaxC >= FORAGE_OPTIMAL_MIN_TEMP_C &&
          input.tMaxC <= FORAGE_OPTIMAL_MAX_TEMP_C
        ? 1
        : 0.65;
  const wind =
    input.windMs <= 4 ? 1 : Math.max(0.2, 1 - (input.windMs - 4) * 0.12);
  const rain = input.precipMm === 0 ? 1 : Math.max(0, 1 - input.precipMm / 5);
  const frost = input.tMinC < 2 ? 0.7 : 1;
  const bloom = input.blooming ? 1 : FORAGE_DEARTH_FLOOR;
  const smoke = smokeForageFactor(input.smokeIndex ?? 0);
  const drought = droughtDesiccationFactor(input.droughtSeverity ?? 0);
  return {
    temperature,
    wind,
    rain,
    frost,
    bloom,
    smoke,
    drought,
    grounded,
  };
}

export function forageIndex(
  input: Parameters<typeof forageGateFactors>[0],
): number {
  const gates = forageGateFactors(input);
  if (gates.grounded) return 0;
  return (
    Math.round(
      gates.temperature *
        gates.wind *
        gates.rain *
        gates.frost *
        gates.bloom *
        gates.smoke *
        gates.drought *
        1000,
    ) / 1000
  );
}

/**
 * Weather-limited flight factor shared by apiary settlement and every forage
 * readout (BEE-01). Bloom and dearth are applied by the caller as a separate
 * multiplier, so the published index is the same number settlement uses for
 * the same weather, smoke and drought.
 */
export function settlementForageIndex(input: {
  readonly weather: ApiaryProjectionWeather | undefined;
  readonly smokeIndex?: number | undefined;
  readonly droughtActive?: boolean | undefined;
  readonly droughtSeverity?: number | undefined;
}): number {
  const weather = input.weather;
  const droughtSeverity =
    input.droughtActive === true || (input.droughtSeverity ?? 0) > 0
      ? (input.droughtSeverity ?? 0)
      : undefined;
  return forageIndex({
    tMaxC: weather?.tMaxC ?? 10,
    tMinC: weather?.tMinC ?? 0,
    windMs: weather?.windMs ?? 0,
    precipMm: weather?.precipMm ?? 0,
    blooming: true,
    ...(input.smokeIndex === undefined ? {} : { smokeIndex: input.smokeIndex }),
    ...(droughtSeverity === undefined ? {} : { droughtSeverity }),
  });
}

// @lat: [[scoring#Scoring and benchmark#Settlement trust boundaries]]
/** Structured buyer standing exchanged between apiary quality callers. */
export interface BuyerStanding {
  readonly score: number;
  readonly band: 'preferred' | 'reliable' | 'watch' | 'suspended';
  readonly premiumPct: number;
  readonly inspectionFrequency: number;
}

/**
 * Canonical premium percent per buyer band. Every standing price (including
 * the legacy 1.06 preferred quote, which is 1 + 6/100) derives from this one
 * table so the honey sale and the buyer gate cannot disagree.
 */
export const BUYER_BAND_PREMIUM_PCT: Readonly<
  Record<BuyerStanding['band'], number>
> = {
  preferred: 6,
  reliable: 2,
  watch: 0,
  suspended: -15,
};

/** Premium percent for a band label (unrecognised labels earn no premium). */
export function buyerStandingPremiumPct(band: unknown): number {
  return typeof band === 'string' && band in BUYER_BAND_PREMIUM_PCT
    ? BUYER_BAND_PREMIUM_PCT[band as BuyerStanding['band']]
    : 0;
}

/**
 * Maximum honey quantity (lb) one buyer band clears in a single sale. Every
 * surface (sale gate, observation, quality readout, docs) reads this one
 * ladder so a published cap cannot disagree with the cap the sale enforces.
 */
export const BUYER_BAND_CHANNEL_LB: Readonly<
  Record<BuyerStanding['band'], number>
> = {
  preferred: 2000,
  reliable: 500,
  watch: 100,
  suspended: 0,
};

/** Channel capacity (lb) for a buyer band; unknown labels fall back to the default cap. */
export function buyerChannelCapacityLb(band: unknown): number {
  return typeof band === 'string' && band in BUYER_BAND_CHANNEL_LB
    ? BUYER_BAND_CHANNEL_LB[band as BuyerStanding['band']]
    : DEFAULT_BUYER_CHANNEL_LB;
}

/**
 * Canonical honey price multiplier for a buyer band. The 6% preferred band
 * yields the historical 1.06 fallback without a second hard-coded rate.
 */
export function buyerStandingPriceMultiplier(
  band: unknown,
  premiumPct?: number,
): number {
  const pct = Number.isFinite(premiumPct)
    ? (premiumPct as number)
    : buyerStandingPremiumPct(band);
  return Math.max(
    0.5,
    Math.min(1.5, Math.round((1 + pct / 100) * 1000) / 1000),
  );
}

/** Buyer standing from contract fulfilment and residue violations. */
export function buyerStanding(input: {
  readonly deliveredContracts: number;
  readonly missedContracts: number;
  readonly residueViolations: number;
  readonly yearsTrading?: number;
  /** Accumulated standing hit (e.g. forced treatments), subtracted from the score. */
  readonly standingPenalty?: number;
}): BuyerStanding {
  for (const [label, value] of [
    ['delivered contracts', input.deliveredContracts],
    ['missed contracts', input.missedContracts],
    ['residue violations', input.residueViolations],
    ['standing penalty', input.standingPenalty ?? 0],
  ] as const) {
    if (!Number.isFinite(value) || value < 0) {
      throw new RangeError(`${label} must be finite and non-negative`);
    }
  }
  const years = Math.max(0, input.yearsTrading ?? 1);
  const total = input.deliveredContracts + input.missedContracts;
  const fulfilment = total === 0 ? 0.8 : input.deliveredContracts / total;
  // Tenure combines calendar years with delivered contracts: a first-year
  // beekeeper who delivers a book of pollination contracts can reach the
  // preferred band inside a 365-day season, while a fresh farm with no
  // contracts still starts at watch.
  const tenure =
    Math.min(20, years * 4) + Math.min(16, input.deliveredContracts * 2);
  const score = Math.round(
    Math.max(
      0,
      Math.min(
        100,
        50 +
          (fulfilment - 0.8) * 100 +
          tenure -
          input.residueViolations * 18 -
          (input.standingPenalty ?? 0),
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
  const premiumPct = BUYER_BAND_PREMIUM_PCT[band];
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

/** Landscape-derived siting basis; caller-supplied labels are never a source. */
export interface ApiaryGeographyBasis {
  readonly distanceToBloomKm: number;
  readonly waterDistanceKm: number;
  readonly shadePct: number;
  readonly windbreak: boolean;
  readonly source: 'landscape_seam' | 'catalog_default';
}

/**
 * Documented neutral geography used when no linked seam provides landscape
 * truth. Purpose: an unsited colony keeps the legacy neutral multiplier instead
 * of being penalised for a missing field link. Sync with geographyForageFactor.
 */
export const DEFAULT_APIARY_GEOGRAPHY: ApiaryGeographyBasis = {
  distanceToBloomKm: 0,
  waterDistanceKm: 0,
  shadePct: 0,
  windbreak: false,
  source: 'catalog_default',
};

/**
 * Derives siting geography from persisted landscape seams. Purpose: placement
 * must reflect a linked field, on-farm water and a sheltered stand rather than
 * caller labels. Owner: engine/apiary-quality.ts; sync with apiary seam fields
 * and geographyForageFactor.
 */
export function apiaryGeographyFromLandscape(input: {
  readonly seam?:
    | {
        readonly fieldId?: string;
        readonly siteKind?: string;
        readonly waterCheckPassed?: boolean;
        readonly standId?: string;
        readonly standPlanId?: string;
      }
    | undefined;
  readonly bloomField?: boolean | undefined;
}): ApiaryGeographyBasis {
  const seam = input.seam;
  if (seam === undefined) return DEFAULT_APIARY_GEOGRAPHY;
  const sheltered =
    seam.standId !== undefined || seam.standPlanId !== undefined;
  return {
    distanceToBloomKm: input.bloomField === true ? 0 : 3,
    waterDistanceKm:
      seam.waterCheckPassed === true || seam.siteKind === 'water_point' ? 0 : 1,
    shadePct: sheltered ? 20 : 0,
    windbreak: sheltered,
    source: 'landscape_seam',
  };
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

/**
 * Calibrated hive-siting hazard constants. A stock route or water point is a
 * structural siting error, so its magnitude is driven by the hazard feature
 * (traffic / water buffer) rather than by the distance to a neighbour; only
 * sprayer drift keeps a neighbour-proximity ramp because drift transports.
 */
export const CALIBRATED_HIVE_SITING = {
  provenance:
    'apiary siting calibration: heavy-machinery stock lanes cost 25% honey/value and 1.5 colony health/day; water points 20% and 1.5/day plus 0.6 herd/day; sprayer turns 15% plus 0.375/day with proximity drift exposure',
  proximityFloor: 0.2,
  proximityRampKm: 5,
  stockRouteBaseHazard: 0.25,
  waterPointBaseHazard: 0.2,
  sprayerRouteBaseHazard: 0.15,
  stockRouteColonyHealthPerDay: 1.5,
  waterPointColonyHealthPerDay: 1.5,
  sprayerRouteColonyHealthPerDay: 0.375,
  stockRouteHerdHealthPerDay: 1,
  waterPointHerdHealthPerDay: 0.6,
  apiaryWaterBufferM: 100,
  waterBufferFactorFloor: 0.2,
  stockTrafficFactorFloor: 0.2,
} as const;

/** Structured hive siting assessment exchanged between apiary quality callers. */
export interface HiveSitingAssessment {
  readonly allowed: boolean;
  readonly code:
    | 'SITING_OK'
    | 'SITING_STOCK_HAZARD'
    | 'SITING_WATER_HAZARD'
    | 'SITING_SPRAYER_ROUTE';
  /** Per-day colony health cost while sited here; the tick settles a quarter. */
  readonly colonyHealthPerDay: number;
  /** Per-day livestock health cost while hives sit on the route; the tick settles a quarter. */
  readonly herdHealthPerDay: number;
  /** Bounded 0..1 share of honey/value lost to this siting while occupied. */
  readonly hazardFactor: number;
  /** Proximity-weighted drift exposure used by the apiary drift roll. */
  readonly driftExposureFactor: number;
  readonly neighbourDistanceKm: number;
  readonly note: string;
}

/** Purity points a fully flight-suppressed nectar season subtracts at grading. */
export const HONEY_FORAGE_STRESS_PURITY_PCT = 8;

/**
 * Honey grade derived from persisted hive-health/care state rather than a
 * caller-declared moisture/purity label. Sick or smoke-tainted colonies yield
 * a lower floral purity, and a flight-suppressed nectar season lowers it
 * further, so careful hive care and good foraging weather earn a better grade.
 */
export function honeyGradeFromHiveState(input: {
  readonly honeyMoisturePct?: number | undefined;
  readonly honeyFloralPurityPct?: number | undefined;
  readonly chemicalResidueViolation?: boolean | undefined;
  readonly smokeTaintPct?: number | undefined;
  readonly healthPct?: number | undefined;
  readonly forageWeatherStress?: number | undefined;
}): HoneyQuality {
  const purityBase = input.honeyFloralPurityPct ?? 92;
  const health = Number.isFinite(input.healthPct)
    ? (input.healthPct as number)
    : 100;
  const healthPenalty = Math.max(0, 70 - health) * 0.2;
  const stress = Number.isFinite(input.forageWeatherStress)
    ? Math.max(0, Math.min(1, input.forageWeatherStress as number))
    : 0;
  const stressPenalty = stress * HONEY_FORAGE_STRESS_PURITY_PCT;
  return honeyGrade({
    moisturePct: input.honeyMoisturePct ?? 17.5,
    floralPurityPct: Math.max(0, purityBase - healthPenalty - stressPenalty),
    residueViolation: input.chemicalResidueViolation === true,
    smokeTaintPct: input.smokeTaintPct ?? 0,
  });
}

/**
 * Colony cull grade from persisted colony state, for dispose/sell settlement.
 * A live colony grades like its honey (health penalty via
 * `honeyGradeFromHiveState`); a dead colony (no population) is distressed.
 * Consumes health/population only, never caller labels.
 */
export function colonyDisposalGrade(colony: {
  readonly healthPct: number;
  readonly population: number;
  readonly honeyMoisturePct?: number | undefined;
  readonly honeyFloralPurityPct?: number | undefined;
  readonly chemicalResidueViolation?: boolean | undefined;
  readonly smokeTaintPct?: number | undefined;
  readonly forageWeatherStress?: number | undefined;
}): { readonly grade: HoneyGrade; readonly distressed: boolean } {
  if (colony.population <= 0) return { grade: 'processing', distressed: true };
  const honey = honeyGradeFromHiveState({
    healthPct: colony.healthPct,
    ...(colony.honeyMoisturePct === undefined
      ? {}
      : { honeyMoisturePct: colony.honeyMoisturePct }),
    ...(colony.honeyFloralPurityPct === undefined
      ? {}
      : { honeyFloralPurityPct: colony.honeyFloralPurityPct }),
    chemicalResidueViolation: colony.chemicalResidueViolation === true,
    ...(colony.smokeTaintPct === undefined
      ? {}
      : { smokeTaintPct: colony.smokeTaintPct }),
    ...(colony.forageWeatherStress === undefined
      ? {}
      : { forageWeatherStress: colony.forageWeatherStress }),
  });
  return {
    grade: honey.grade,
    distressed: colony.healthPct < 50,
  };
}

/**
 * Livestock-hive interaction: hives dumped on stock routes or water points
 * get knocked over and sting stock; every chore route becomes a handling
 * hazard. Stock-proof siting (yard / near_bloom with a stand plan) avoids it.
 */
export function assessHiveSiting(
  siteKind: string,
  input: {
    readonly neighbourDistanceKm?: number;
    /** Landscape-derived hazard magnitude factor (stock traffic / water buffer). */
    readonly featureFactor?: number;
  } = {},
): HiveSitingAssessment {
  const neighbourDistanceKm = input.neighbourDistanceKm ?? 0;
  const proximity = neighbourProximity(neighbourDistanceKm);
  const featureFactor = boundedFeatureFactor(input.featureFactor);
  if (siteKind === 'stock_route') {
    return {
      allowed: false,
      code: 'SITING_STOCK_HAZARD',
      colonyHealthPerDay: CALIBRATED_HIVE_SITING.stockRouteColonyHealthPerDay,
      herdHealthPerDay: CALIBRATED_HIVE_SITING.stockRouteHerdHealthPerDay,
      hazardFactor: CALIBRATED_HIVE_SITING.stockRouteBaseHazard * featureFactor,
      driftExposureFactor: 0,
      neighbourDistanceKm,
      note: 'hives on the stock route: knocked boxes, stung stock, handling hazard',
    };
  }
  if (siteKind === 'water_point') {
    return {
      allowed: false,
      code: 'SITING_WATER_HAZARD',
      colonyHealthPerDay: CALIBRATED_HIVE_SITING.waterPointColonyHealthPerDay,
      herdHealthPerDay: CALIBRATED_HIVE_SITING.waterPointHerdHealthPerDay,
      hazardFactor: CALIBRATED_HIVE_SITING.waterPointBaseHazard * featureFactor,
      driftExposureFactor: 0,
      neighbourDistanceKm,
      note: 'hives at the water point: damp boxes and competing livestock traffic',
    };
  }
  if (siteKind === 'spray_adjacent') {
    return {
      allowed: false,
      code: 'SITING_SPRAYER_ROUTE',
      colonyHealthPerDay: CALIBRATED_HIVE_SITING.sprayerRouteColonyHealthPerDay,
      herdHealthPerDay: 0,
      hazardFactor: CALIBRATED_HIVE_SITING.sprayerRouteBaseHazard * proximity,
      driftExposureFactor: proximity,
      neighbourDistanceKm,
      note: 'hives where the sprayer turns: drift exposure priced per pass',
    };
  }
  return {
    allowed: true,
    code: 'SITING_OK',
    colonyHealthPerDay: 0,
    herdHealthPerDay: 0,
    hazardFactor: 0,
    driftExposureFactor: 0,
    neighbourDistanceKm,
    note: 'stock-proof siting: stands level, sheltered and off the lanes',
  };
}

function boundedFeatureFactor(value: number | undefined): number {
  if (!Number.isFinite(value) || value === undefined || value < 0) return 1;
  return Math.max(0, Math.min(1, value as number));
}

/** Landscape evidence that decides how hazardous a candidate hive site is. */
export interface HiveSitingLandscape {
  readonly siteKind: HiveSiteKind;
  readonly derived: boolean;
  readonly basis: string;
  readonly waterDistanceM: number | null;
  readonly activeSpray: boolean;
  readonly featureFactor: number;
}

/**
 * Derives the siting hazard from persisted landscape state rather than trusting
 * a caller label alone: an active spray order on the seamed field makes the site
 * spray-adjacent, a field inside the published apiary water buffer is a water
 * point, and stock traffic is read from the field's pasture acreage. A caller's
 * explicit `siteKind` still declares the site where the landscape is silent.
 */
export function hiveSitingLandscape(
  state: FarmState,
  seam:
    | {
        readonly fieldId?: string | undefined;
        readonly siteKind?: HiveSiteKind | undefined;
      }
    | undefined,
  placement?: string | undefined,
): HiveSitingLandscape {
  const field =
    seam?.fieldId === undefined
      ? undefined
      : state.fields.find((candidate) => candidate.id === seam.fieldId);
  const waterNeighbour = (state.neighbours ?? []).find(
    (neighbour) =>
      neighbour.kind === 'water_body' || neighbour.waterBody === true,
  );
  const waterDistanceM =
    field?.distanceToWaterM ??
    (waterNeighbour === undefined ? null : waterNeighbour.distanceKm * 1000);
  const activeSpray = state.workOrders.some(
    (order) =>
      order.operation === 'spray' &&
      order.status === 'active' &&
      (seam?.fieldId === undefined || order.fieldId === seam.fieldId),
  );
  const pastureAcres = field?.pastureAcres ?? 0;
  const stockTraffic = pastureAcres > 0 || seam?.siteKind === 'stock_route';
  const featureFactor = stockTraffic
    ? Math.max(
        CALIBRATED_HIVE_SITING.stockTrafficFactorFloor,
        Math.min(1, pastureAcres > 0 ? pastureAcres / 40 : 1),
      )
    : 1;
  const insideWaterBuffer =
    waterDistanceM !== null &&
    waterDistanceM <= CALIBRATED_HIVE_SITING.apiaryWaterBufferM;
  if (activeSpray) {
    return {
      siteKind: 'spray_adjacent',
      derived: true,
      basis: `active spray order on ${seam?.fieldId ?? 'the farm'}`,
      waterDistanceM,
      activeSpray,
      featureFactor: 1,
    };
  }
  if (insideWaterBuffer || seam?.siteKind === 'water_point') {
    const waterFactor =
      waterDistanceM === null
        ? 1
        : Math.max(
            CALIBRATED_HIVE_SITING.waterBufferFactorFloor,
            1 - waterDistanceM / CALIBRATED_HIVE_SITING.apiaryWaterBufferM,
          );
    return {
      siteKind: 'water_point',
      derived: seam?.siteKind !== 'water_point',
      basis:
        waterDistanceM === null
          ? 'declared water point'
          : `water at ${Math.round(waterDistanceM)} m (apiary buffer ${CALIBRATED_HIVE_SITING.apiaryWaterBufferM} m)`,
      waterDistanceM,
      activeSpray,
      featureFactor: waterFactor,
    };
  }
  if (seam?.siteKind !== undefined) {
    return {
      siteKind: seam.siteKind,
      derived: false,
      basis: 'declared site kind',
      waterDistanceM,
      activeSpray,
      featureFactor: seam.siteKind === 'stock_route' ? featureFactor : 1,
    };
  }
  if (placement === 'spray_adjacent') {
    return {
      siteKind: 'spray_adjacent',
      derived: true,
      basis: 'spray-adjacent placement',
      waterDistanceM,
      activeSpray,
      featureFactor: 1,
    };
  }
  return {
    siteKind: pastureAcres > 0 ? 'stock_route' : 'yard',
    derived: pastureAcres > 0,
    basis:
      pastureAcres > 0
        ? `pasture ${pastureAcres} ac on the seamed field`
        : 'stock-proof default',
    waterDistanceM,
    activeSpray,
    featureFactor: pastureAcres > 0 ? featureFactor : 1,
  };
}

function neighbourProximity(neighbourDistanceKm?: number): number {
  if (
    !Number.isFinite(neighbourDistanceKm) ||
    (neighbourDistanceKm as number) < 0
  ) {
    return 1;
  }
  return Math.max(
    CALIBRATED_HIVE_SITING.proximityFloor,
    Math.min(
      1,
      1 -
        (neighbourDistanceKm as number) /
          CALIBRATED_HIVE_SITING.proximityRampKm,
    ),
  );
}

export function driftExposureForPlacement(
  placement: string | undefined,
  neighbourDistanceKm?: number,
): number {
  return placement === 'spray_adjacent'
    ? neighbourProximity(neighbourDistanceKm)
    : 0;
}

/** Bloom crops whose acreage pays hive placement, from the shared authority. */
export { BLOOM_CROPS } from './pollination-crops.ts';

/** Structured bloom bonus exchanged between apiary quality callers. */
export interface BloomBonus {
  /** Nectar-flow multiplier for colonies linked to this field. */
  readonly nectarMultiplier: number;
  readonly blooming: boolean;
  readonly note: string;
}

export { FORAGE_CUT_NECTAR_WINDOW_DAYS };

/**
 * Forage linkage: colonies on a blooming field draw a nectar bonus; a cut
 * or bare field leaves them on dearth rations. Mowing margins/flower strips
 * between blooms is what starves them: a forage cut inside the regrowth
 * window overrides the bloom bonus through this same factor.
 */
export function bloomBonusForField(input: {
  readonly cropId?: string;
  readonly hasStand?: boolean;
  /** Live phenological stage; when present a bloom bonus requires anthesis. */
  readonly stage?: string;
  /** Ordinal of the field's last forage cut, if any. */
  readonly cutOrdinal?: number;
  /** Current clock ordinal for the cut-regrowth comparison. */
  readonly clockOrdinal?: number;
}): BloomBonus {
  if (
    input.cutOrdinal !== undefined &&
    input.clockOrdinal !== undefined &&
    input.clockOrdinal - input.cutOrdinal >= 0 &&
    input.clockOrdinal - input.cutOrdinal <= FORAGE_CUT_NECTAR_WINDOW_DAYS
  ) {
    return {
      nectarMultiplier: FORAGE_DEARTH_FLOOR,
      blooming: false,
      note: 'flower strip mown with the forage: dearth rations until regrowth',
    };
  }
  if (
    input.cropId !== undefined &&
    (BLOOM_CROPS as readonly string[]).includes(input.cropId) &&
    input.hasStand === true &&
    (input.stage === undefined ||
      input.stage === 'flowering' ||
      input.stage === 'grain_fill')
  ) {
    return {
      nectarMultiplier: 1.25,
      blooming: true,
      note: `${input.cropId} in bloom: nectar flow up`,
    };
  }
  return {
    nectarMultiplier: input.hasStand === true ? 1 : 0.7,
    blooming: false,
    note:
      input.hasStand === true
        ? 'field between blooms: dearth rations'
        : 'field cut or bare: colonies starve between crop blooms',
  };
}

/** Structured harvest capacity exchanged between apiary quality callers. */
export interface HarvestCapacity {
  /** Honey (kg) the booked extraction line can clear this harvest. */
  readonly extractionCapacityKg: number;
  /** Honey (kg) dry storage can hold past this harvest. */
  readonly storageCapacityKg: number;
  readonly extractionBinding: boolean;
  readonly storageBinding: boolean;
  readonly harvestableKg: number;
  readonly note: string;
  /** True when available apiary labour, not the booked line, binds extraction. */
  readonly labourBound?: boolean;
  /** Extraction throughput the available crew can work this harvest (kg). */
  readonly labourCapacityKg?: number;
  /** Available apiary hands behind the labour ceiling. */
  readonly availableCrew?: number;
}

/**
 * Extraction/storage capacity gate: honey in the supers is not honey sold
 * until the line and the store can take it. Colonies without booked
 * capacity share the farm defaults; upkeep raises the ceiling.
 */
export function harvestCapacity(input: {
  readonly honeyKg: number;
  readonly bookedExtractionKg?: number;
  readonly bookedStorageKg?: number;
  readonly labourCapacityKg?: number;
  readonly availableCrew?: number;
}): HarvestCapacity {
  if (!Number.isFinite(input.honeyKg) || input.honeyKg < 0) {
    throw new RangeError('honey kg must be finite and non-negative');
  }
  const lineExtractionKg = Math.max(
    0,
    input.bookedExtractionKg ?? DEFAULT_EXTRACTION_CAPACITY_KG,
  );
  const labourCapacityKg =
    input.labourCapacityKg === undefined
      ? lineExtractionKg
      : Math.max(0, input.labourCapacityKg);
  const extractionCapacityKg = Math.min(lineExtractionKg, labourCapacityKg);
  const storageCapacityKg = Math.max(
    0,
    input.bookedStorageKg ?? DEFAULT_STORAGE_CAPACITY_KG,
  );
  const harvestableKg = Math.min(
    input.honeyKg,
    extractionCapacityKg,
    storageCapacityKg,
  );
  const labourBound =
    input.labourCapacityKg !== undefined && labourCapacityKg < lineExtractionKg;
  return {
    extractionCapacityKg,
    storageCapacityKg,
    extractionBinding: input.honeyKg > extractionCapacityKg,
    storageBinding: input.honeyKg > storageCapacityKg,
    harvestableKg: Math.round(harvestableKg * 100) / 100,
    note:
      harvestableKg >= input.honeyKg
        ? 'line and store clear the crop'
        : labourBound
          ? 'honey piled with nowhere to go: available apiary labour binds extraction first'
          : 'honey piled with nowhere to go: extraction/storage binds first',
    ...(input.availableCrew === undefined
      ? {}
      : { availableCrew: input.availableCrew }),
    labourBound,
    labourCapacityKg,
  };
}

/** Structured buyer channel gate exchanged between apiary quality callers. */
export interface BuyerChannelGate {
  readonly allowed: boolean;
  readonly code: 'BUYER_OK' | 'BUYER_SUSPENDED' | 'BUYER_CHANNEL_CAP';
  /** Saleable quantity (lb) under the channel cap. */
  readonly saleableLb: number;
  /** Price multiplier from the buyer band (suspended stock dumps at 0.5). */
  readonly priceMultiplier: number;
  readonly note: string;
}

/**
 * Buyer/channel capacity gate: suspended standing blocks the sale outright;
 * every other band clears up to the channel cap. Residue violations are what
 * suspend a seller.
 */
export function buyerChannelGate(input: {
  readonly band?: string;
  readonly quantityLb: number;
  readonly channelCapacityLb?: number;
  readonly premiumPct?: number;
}): BuyerChannelGate {
  if (!Number.isSafeInteger(input.quantityLb) || input.quantityLb < 0) {
    throw new RangeError('honey quantity must be a non-negative integer');
  }
  if (input.band === 'suspended') {
    return {
      allowed: false,
      code: 'BUYER_SUSPENDED',
      saleableLb: 0,
      priceMultiplier: 0.5,
      note: 'buyer suspended after residues: no channel clears the honey',
    };
  }
  const cap = Math.max(1, input.channelCapacityLb ?? DEFAULT_BUYER_CHANNEL_LB);
  const saleableLb = Math.min(input.quantityLb, cap);
  return {
    allowed: saleableLb > 0,
    code: saleableLb < input.quantityLb ? 'BUYER_CHANNEL_CAP' : 'BUYER_OK',
    saleableLb,
    priceMultiplier: buyerStandingPriceMultiplier(input.band, input.premiumPct),
    note:
      saleableLb < input.quantityLb
        ? 'channel clears part of the crop: the rest waits for a buyer plan'
        : 'buyer channel clears the lot',
  };
}

/** Structured beekeeper fallout exchanged between apiary quality callers. */
export interface BeekeeperFallout {
  /** Beekeeper standing hit (points) from one bloom-time spray pass. */
  readonly standingHit: number;
  /** Contract fee dock share when coordination was skipped. */
  readonly feeDockShare: number;
  readonly note: string;
}

/**
 * Beekeeper/spray coordination fallout: an insecticide pass at full bloom
 * with hives adjacent kills foragers and poisons the beekeeper relationship,
 * docked off the pollination fee that follows.
 */
export function beekeeperFallout(input: {
  readonly hivesAdjacent: boolean;
  readonly bloomSpray: boolean;
  readonly coordinated: boolean;
}): BeekeeperFallout {
  if (input.hivesAdjacent && input.bloomSpray && !input.coordinated) {
    return {
      standingHit: 12,
      feeDockShare: 0.25,
      note: 'bloom spray with no beekeeper warning: foragers killed, relationship docked',
    };
  }
  return {
    standingHit: 0,
    feeDockShare: 0,
    note: 'spray and bees coordinated: dawn timing, least-toxic choice, warning given',
  };
}

export const APIARY_PROJECTION_WATER_DEFAULT_L = 4;
export const APIARY_PROJECTION_WATER_STRESS_L = 1;
export const APIARY_PROJECTION_DEARTH_GRACE_TICKS = FORAGE_DEARTH_GRACE_TICKS;

export const CHORE_CAP_EXCEEDED_CODE = 'CHORE_CAP_EXCEEDED';

export function apiaryChoreOvertimeOnceKey(
  colonyId: string,
  chorePhaseKey: string,
): string {
  return `apiary-chore-overtime:${colonyId}:${chorePhaseKey}`;
}

export function apiaryChoreOvertimeCost(): {
  readonly hours: number;
  readonly costCents: number;
} {
  return repositionCost({ colonies: 1, distanceKm: 0 });
}

export interface ApiaryProjectionField {
  readonly id?: string;
  readonly lastForageCutDay?: number;
  readonly lastForageCutYearIndex?: number;
  readonly cropStand?: {
    readonly cropId?: string;
    readonly stage?: string;
  };
}

export interface ApiaryProjectionClock {
  readonly yearIndex: number;
  readonly day: number;
  readonly ticks?: number;
}

export interface ApiaryProjectionWeather {
  readonly tMaxC: number;
  readonly tMinC: number;
  readonly windMs: number;
  readonly precipMm: number;
  readonly smokeIndex?: number | undefined;
}

export interface ApiaryProjectionSource {
  readonly clock?: ApiaryProjectionClock | undefined;
  readonly fields?: readonly ApiaryProjectionField[] | undefined;
  readonly apiarySeams?:
    | readonly {
        readonly colonyId?: string;
        readonly fieldId?: string;
      }[]
    | undefined;
  /** Apiary catalog nectar-season rules; defaults to the shipped catalog. */
  readonly nectarSeasonRules?:
    | {
        readonly nectar_season_start_day: number;
        readonly nectar_season_end_day: number;
        readonly daily_nectar_flow_kg: number;
      }
    | undefined;
}

export interface ApiaryProjectionContext extends ApiaryProjectionSource {
  readonly entry: ApiaryState;
  readonly field?: ApiaryProjectionField | undefined;
  readonly weather?: ApiaryProjectionWeather | undefined;
  readonly bloomActive?: boolean | undefined;
  readonly droughtActive?: boolean | undefined;
  readonly droughtSeverity?: number | undefined;
  readonly clockOrdinal?: number | undefined;
}

export interface ApiaryNectarWindowProjection {
  readonly bloomActive: boolean;
  readonly cutBlackoutUntilDay: number | null;
  readonly cutBlackoutUntilYearIndex: number | null;
  readonly basis: string;
  readonly enablingTool: string;
}

export interface ApiaryObservationProjection {
  readonly colonyId: string;
  readonly bloomActive: boolean;
  readonly inBloom: boolean;
  readonly nectarBlackout: boolean;
  readonly cutBlackoutUntilDay: number | null;
  readonly cutBlackoutUntilYearIndex: number | null;
  readonly nectarWindow: ApiaryNectarWindowProjection;
  /** Published calibrated nectar-season window for this run day. */
  readonly nectarSeason: NectarSeasonView;
  readonly waterL: number;
  readonly waterStressed: boolean;
  readonly forageDearthTicks: number;
  readonly forageDearth: boolean;
  readonly forageIndex: number;
  /** Weather permits foraging; false when driving rain grounds the bees. */
  readonly flyable: boolean;
  readonly groundedReason: 'driving_rain' | null;
  /** Per-gate terms behind `forageIndex`, so a readout can explain it. */
  readonly forageGates: {
    readonly temperature: number;
    readonly wind: number;
    readonly rain: number;
    readonly frost: number;
    readonly bloom: number;
    readonly smoke: number;
    readonly drought: number;
  };
  readonly honeyGrade: HoneyQuality;
  readonly grade: HoneyGrade;
  readonly settledGrade: HoneyGrade | null;
}

function apiaryProjectionContext(
  first: ApiaryState | ApiaryProjectionContext | ApiaryProjectionSource,
  second:
    | ApiaryProjectionSource
    | ApiaryProjectionWeather
    | ApiaryState
    | undefined,
): ApiaryProjectionContext {
  if ('entry' in first) return first;
  if ('apiary' in first) {
    const state = first as ApiaryProjectionSource & {
      readonly apiary: readonly ApiaryState[];
    };
    const entry =
      second !== undefined && 'colony' in second
        ? second
        : (state.apiary[0] as ApiaryState);
    return { ...state, entry };
  }
  const weather =
    second !== undefined && 'tMaxC' in second ? second : undefined;
  const source = second !== undefined && 'tMaxC' in second ? undefined : second;
  return {
    entry: first as ApiaryState,
    ...(source ?? {}),
    ...(weather === undefined ? {} : { weather }),
  };
}

export function apiaryObservationProjection(
  entry: ApiaryState,
  source?: ApiaryProjectionSource | ApiaryProjectionWeather,
): ApiaryObservationProjection;
export function apiaryObservationProjection(
  source: ApiaryProjectionSource,
  entry: ApiaryState,
): ApiaryObservationProjection;
export function apiaryObservationProjection(
  context: ApiaryProjectionContext,
): ApiaryObservationProjection;
export function apiaryObservationProjection(
  first: ApiaryState | ApiaryProjectionContext | ApiaryProjectionSource,
  second?: ApiaryProjectionSource | ApiaryProjectionWeather | ApiaryState,
): ApiaryObservationProjection {
  const input = apiaryProjectionContext(first, second);
  const { entry } = input;
  const sourceFields = input.fields ?? [];
  const seamsProvided = input.apiarySeams !== undefined;
  const seamFieldId = input.apiarySeams?.find(
    (seam) => seam.colonyId === entry.colony.id,
  )?.fieldId;
  const mostRecentlyCut = [...sourceFields]
    .filter((candidate) => candidate.lastForageCutDay !== undefined)
    .sort((left, right) => {
      const leftOrdinal =
        (left.lastForageCutYearIndex ?? input.clock?.yearIndex ?? 0) * 365 +
        (left.lastForageCutDay ?? 0);
      const rightOrdinal =
        (right.lastForageCutYearIndex ?? input.clock?.yearIndex ?? 0) * 365 +
        (right.lastForageCutDay ?? 0);
      return rightOrdinal - leftOrdinal;
    })[0];
  const seamField =
    seamFieldId === undefined
      ? undefined
      : sourceFields.find((candidate) => candidate.id === seamFieldId);
  // A seamed colony follows its seam field; an unseamed colony follows the
  // wildflower calendar. A direct caller that supplies no seam table keeps the
  // legacy first-field fallback for field-level projections.
  const field =
    input.field ??
    seamField ??
    (seamsProvided ? undefined : (mostRecentlyCut ?? sourceFields[0]));
  const cutDay = field?.lastForageCutDay;
  const cutYearIndex =
    field?.lastForageCutYearIndex ?? input.clock?.yearIndex ?? 0;
  const cutOrdinal =
    cutDay === undefined ? undefined : cutYearIndex * 365 + cutDay;
  const clockOrdinal =
    input.clockOrdinal ??
    (input.clock === undefined
      ? 0
      : input.clock.yearIndex * 365 + input.clock.day);
  const nectarBlackout =
    cutOrdinal !== undefined &&
    clockOrdinal - cutOrdinal >= 0 &&
    clockOrdinal - cutOrdinal <= FORAGE_CUT_NECTAR_WINDOW_DAYS;
  const bonus = bloomBonusForField({
    ...(field?.cropStand?.cropId === undefined
      ? {}
      : { cropId: field.cropStand.cropId }),
    hasStand: field?.cropStand !== undefined,
    ...(field?.cropStand?.stage === undefined
      ? {}
      : { stage: field.cropStand.stage }),
    ...(cutOrdinal === undefined ? {} : { cutOrdinal, clockOrdinal }),
  });
  const rules = input.nectarSeasonRules ?? {
    nectar_season_start_day:
      shippedApiaryCatalog.colony.nectar_season_start_day,
    nectar_season_end_day: shippedApiaryCatalog.colony.nectar_season_end_day,
    daily_nectar_flow_kg: shippedApiaryCatalog.colony.daily_nectar_flow_kg,
  };
  const nectarSeason = nectarSeasonView({
    day: input.clock?.day ?? 0,
    startDay: rules.nectar_season_start_day,
    endDay: rules.nectar_season_end_day,
    dailyNectarFlowKg: rules.daily_nectar_flow_kg,
  });
  const unseamed =
    seamsProvided && seamFieldId === undefined && input.field === undefined;
  const computedBloom = unseamed
    ? nectarSeason.active && apiaryBloomActive(input.clock?.day ?? 0)
    : bonus.blooming;
  const bloomActive =
    input.bloomActive !== undefined
      ? input.bloomActive
      : !nectarBlackout && computedBloom;
  const cutUntil =
    cutDay === undefined
      ? undefined
      : cutBlackoutUntilDate({ cutYearIndex, cutDay });
  const nectarWindow: ApiaryNectarWindowProjection = {
    bloomActive,
    cutBlackoutUntilDay: cutUntil?.untilDay ?? null,
    cutBlackoutUntilYearIndex: cutUntil?.untilYearIndex ?? null,
    basis: nectarBlackout
      ? bonus.note
      : unseamed
        ? bloomActive
          ? 'wildflower bloom calendar'
          : nectarSeason.active
            ? 'outside calibrated wildflower bloom windows'
            : 'outside the nectar season'
        : bloomActive
          ? bonus.note
          : 'no active nectar bloom on this field',
    enablingTool: nectarBlackout ? 'manage_forage' : 'manage_bees',
  };
  const waterL = Math.max(
    0,
    entry.colony.waterL ?? APIARY_PROJECTION_WATER_DEFAULT_L,
  );
  const forageDearthTicks = Math.max(0, entry.forageDearthTicks ?? 0);
  const weather = input.weather;
  const forage = settlementForageIndex({
    weather,
    ...(weather?.smokeIndex === undefined
      ? {}
      : { smokeIndex: weather.smokeIndex }),
    ...(input.droughtActive === true
      ? { droughtSeverity: input.droughtSeverity ?? 0 }
      : {}),
  });
  const forageGates = forageGateFactors({
    tMaxC: weather?.tMaxC ?? 10,
    tMinC: weather?.tMinC ?? 0,
    windMs: weather?.windMs ?? 0,
    precipMm: weather?.precipMm ?? 0,
    blooming: bloomActive,
    ...(weather?.smokeIndex === undefined
      ? {}
      : { smokeIndex: weather.smokeIndex }),
    ...(input.droughtActive === true
      ? { droughtSeverity: input.droughtSeverity ?? 0 }
      : {}),
  });
  const honey = honeyGradeFromHiveState({
    honeyMoisturePct: entry.honeyMoisturePct,
    honeyFloralPurityPct: entry.honeyFloralPurityPct,
    chemicalResidueViolation: entry.colony.chemicalResidueViolation === true,
    smokeTaintPct: entry.smokeTaintPct,
    healthPct: entry.colony.healthPct,
    forageWeatherStress: entry.forageWeatherStress,
  });
  // Storage sits alongside hive condition in the sale grade: a humid store
  // downgrades the same honey settlement and harvest price, so the readout
  // must fold the stored grade in rather than publishing the hive-only grade.
  const storageHoney = apiaryStorageQuality({
    moisturePct: entry.honeyMoisturePct ?? HONEY_STORAGE_DEFAULTS.moisturePct,
    floralPurityPct:
      entry.honeyFloralPurityPct ?? HONEY_STORAGE_DEFAULTS.floralPurityPct,
    smokeTaintPct: entry.smokeTaintPct ?? 0,
    tempC: entry.storageTempC ?? HONEY_STORAGE_DEFAULTS.tempC,
    humidityPct: entry.storageHumidityPct ?? HONEY_STORAGE_DEFAULTS.humidityPct,
    days: entry.storageDays ?? 0,
  });
  const gradeRank: Record<HoneyGrade, number> = {
    A: 0,
    B: 1,
    C: 2,
    processing: 3,
  };
  const storageWorse = gradeRank[storageHoney.grade] > gradeRank[honey.grade];
  const effectiveGrade = storageWorse ? storageHoney.grade : honey.grade;
  const effectiveHoneyGrade: HoneyQuality = storageWorse
    ? {
        ...honey,
        grade: effectiveGrade,
        priceMultiplier: Math.min(
          honey.priceMultiplier,
          storageHoney.priceMultiplier,
        ),
        crystallized: honey.crystallized || storageHoney.crystallized,
        issues: [...new Set([...honey.issues, ...storageHoney.issues])],
      }
    : honey;
  return {
    colonyId: entry.colony.id,
    bloomActive,
    inBloom: bloomActive,
    nectarBlackout,
    cutBlackoutUntilDay: nectarWindow.cutBlackoutUntilDay,
    cutBlackoutUntilYearIndex: nectarWindow.cutBlackoutUntilYearIndex,
    nectarWindow,
    nectarSeason,
    waterL,
    waterStressed: waterL < APIARY_PROJECTION_WATER_STRESS_L,
    forageDearthTicks,
    forageDearth: forageDearthTicks > APIARY_PROJECTION_DEARTH_GRACE_TICKS,
    forageIndex: forage,
    flyable: !forageGates.grounded,
    groundedReason: forageGates.grounded ? 'driving_rain' : null,
    forageGates: {
      temperature: forageGates.temperature,
      wind: forageGates.wind,
      rain: forageGates.rain,
      frost: forageGates.frost,
      bloom: forageGates.bloom,
      smoke: forageGates.smoke,
      drought: forageGates.drought,
    },
    honeyGrade: effectiveHoneyGrade,
    grade: effectiveGrade,
    settledGrade: entry.honeyGrade ?? null,
  };
}
