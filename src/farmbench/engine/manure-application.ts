/** Converts provisional manure profiles into first-year soil nutrient inputs. */
import { poundsPerAcreToKilogramsPerHectare } from '../core/units.ts';
import type { NutrientApplication } from './soil.ts';
import { k2oKgHaToElementalKKgHa, p2o5KgHaToElementalPKgHa } from './soil.ts';
import type { FarmState } from './state/types.ts';

const KILOGRAMS_PER_SHORT_TON = 907.18474;
const KILOGRAMS_PER_THOUSAND_GALLONS_AT_WATER_DENSITY = 3_785.411784;
const FIRST_WINTER_BAN_CROP_YEAR_DAY = 296;
const LAST_WINTER_BAN_CROP_YEAR_DAY = 32;

/** Canonical nutrient-analysis basis for a manure profile (Plan 29 §B). */
export type ManureNutrientBasis = 'short_ton' | 'thousand_gallons';

/** Canonical display unit for each nutrient-analysis basis. */
export const MANURE_NUTRIENT_UNITS: Readonly<
  Record<ManureNutrientBasis, string>
> = {
  short_ton: 'lb/ton',
  thousand_gallons: 'lb/1,000 gal',
};

interface ManureProfile {
  readonly nutrientBasis: ManureNutrientBasis;
  readonly nitrogenLb: number;
  readonly phosphorusP2o5Lb: number;
  readonly potassiumK2oLb: number;
  readonly yearOneNitrogenAvailability: number;
}

/**
 * Calibrated manure nutrient profiles (Plan 29 §B). Values are lb of N,
 * P2O5 and K2O per 1,000 gal (liquid) or per ton (solid); first-year N
 * availability is a fraction of total N. Source: Story County / Central Iowa
 * calibrated build, 2024/2025 & 2025/2026 editions; each band is keyed by a
 * named test in calibrated-manure.test.ts.
 */
export const MANURE_PROFILE_BANDS = {
  swine_liquid_pit: {
    nutrientBasis: 'thousand_gallons',
    nitrogenLb: { value: 50, tolerancePct: 5 },
    phosphorusP2o5Lb: { value: 35, tolerancePct: 5 },
    potassiumK2oLb: { value: 30, tolerancePct: 5 },
    yearOneNitrogenAvailabilityPct: { min: 90, max: 100 },
  },
  beef_solid_feedlot: {
    nutrientBasis: 'short_ton',
    nitrogenLb: { value: 15, tolerancePct: 5 },
    phosphorusP2o5Lb: { value: 10, tolerancePct: 5 },
    potassiumK2oLb: { value: 12, tolerancePct: 5 },
    yearOneNitrogenAvailabilityPct: { min: 30, max: 40 },
  },
  dairy_liquid_slurry: {
    nutrientBasis: 'thousand_gallons',
    nitrogenLb: { value: 24, tolerancePct: 5 },
    phosphorusP2o5Lb: { value: 12, tolerancePct: 5 },
    potassiumK2oLb: { value: 22, tolerancePct: 5 },
    yearOneNitrogenAvailabilityPct: { min: 50, max: 60 },
  },
  poultry_dry_litter: {
    nutrientBasis: 'short_ton',
    nitrogenLb: { value: 60, tolerancePct: 5 },
    phosphorusP2o5Lb: { value: 55, tolerancePct: 5 },
    potassiumK2oLb: { value: 40, tolerancePct: 5 },
    yearOneNitrogenAvailabilityPct: { min: 70, max: 80 },
  },
} as const;

export const MANURE_PROFILES = {
  swine_liquid_pit: {
    nutrientBasis: 'thousand_gallons',
    nitrogenLb: 50,
    phosphorusP2o5Lb: 35,
    potassiumK2oLb: 30,
    yearOneNitrogenAvailability: 0.95,
  },
  beef_solid_feedlot: {
    nutrientBasis: 'short_ton',
    nitrogenLb: 15,
    phosphorusP2o5Lb: 10,
    potassiumK2oLb: 12,
    yearOneNitrogenAvailability: 0.35,
  },
  dairy_liquid_slurry: {
    nutrientBasis: 'thousand_gallons',
    nitrogenLb: 24,
    phosphorusP2o5Lb: 12,
    potassiumK2oLb: 22,
    yearOneNitrogenAvailability: 0.55,
  },
  poultry_dry_litter: {
    nutrientBasis: 'short_ton',
    nitrogenLb: 60,
    phosphorusP2o5Lb: 55,
    potassiumK2oLb: 40,
    yearOneNitrogenAvailability: 0.75,
  },
  flower_cull_compost: {
    nutrientBasis: 'short_ton',
    nitrogenLb: 8,
    phosphorusP2o5Lb: 3,
    potassiumK2oLb: 5,
    yearOneNitrogenAvailability: 0.25,
  },
} as const satisfies Record<string, ManureProfile>;

const MANURE_PROFILE_BY_SPECIES: Readonly<
  Record<string, keyof typeof MANURE_PROFILES>
> = {
  swine: 'swine_liquid_pit',
  swine_finish: 'swine_liquid_pit',
  swine_nursery: 'swine_liquid_pit',
  swine_sow: 'swine_liquid_pit',
  feedlot: 'beef_solid_feedlot',
  beef_feedlot: 'beef_solid_feedlot',
  beef_cow_calf: 'beef_solid_feedlot',
  dairy_cow: 'dairy_liquid_slurry',
  layer: 'poultry_dry_litter',
  broiler: 'poultry_dry_litter',
  // Solid ruminant manure shares the solid feedlot analysis basis. Sheep and
  // working dogs both generate manure in the calibrated baselines, so a
  // windrow built from them must resolve to a real profile instead of
  // trapping the windrow at apply time.
  sheep: 'beef_solid_feedlot',
  guardian_dog: 'beef_solid_feedlot',
  dog: 'beef_solid_feedlot',
  flower_cull: 'flower_cull_compost',
  cut_flowers: 'flower_cull_compost',
  sunflower_flowers: 'flower_cull_compost',
};

/** Named manure application method variant used across manure application. */
export type ManureApplicationMethod =
  | 'immediate_incorporation'
  | 'incorporated_within_1_to_4_days'
  | 'surface_broadcast';

// @lat: [[environmental-systems#Environmental systems#Manure application]]
/** Applies the packet's provisional December 21-April 1 calendar restriction. */
export function isWithinProvisionalWinterManureBan(
  cropYearDay: number,
): boolean {
  if (
    !Number.isSafeInteger(cropYearDay) ||
    cropYearDay < 1 ||
    cropYearDay > 365
  ) {
    throw new RangeError('crop-year day must be an integer from 1 to 365');
  }
  return (
    cropYearDay >= FIRST_WINTER_BAN_CROP_YEAR_DAY ||
    cropYearDay <= LAST_WINTER_BAN_CROP_YEAR_DAY
  );
}

/**
 * Winter spreading rules: snow-covered ground banned Dec 21-Apr 1 (crop-year
 * days 296-365, 1-32), frozen ground banned Feb 1-Apr 1 (days 338-365, 1-32).
 * Only liquid manure from a CFO above 500 design animal units; an emergency
 * DNR variance is the sole exemption. Central Iowa, ±1-day tolerance.
 */
export const MANURE_WINTER_RULES = {
  snowCovered: {
    startCropYearDay: 296,
    endCropYearDay: 32,
    minimumSnowCoverCm: 10,
    basis: 'Dec 21 - Apr 1, snow-covered ground',
  },
  frozenGround: {
    startCropYearDay: 338,
    endCropYearDay: 32,
    basis: 'Feb 1 - Apr 1, frozen ground',
  },
  appliesTo: {
    liquidNutrientBasis: 'thousand_gallons',
    minimumCfoAnimalUnits: 500,
  },
  exemption: 'emergency_dnr_variance',
  validityBands: { windowToleranceDays: 1, minimumAu: 500 },
} as const;

/**
 * Snow-cover proxy shared by both manure application paths. Purpose: cold
 * precipitation is snow-covered ground at the calibrated band minimum rather
 * than an uncalibrated 5 cm guess that no rule could ever reach. Owner: manure
 * application; Sync: `apply_manure` and `applyFinishedCompost` both call this
 * so the snow-covered winter branch is reachable and identical.
 */
export function manureSnowCoverCm(weather: {
  readonly precipMm: number;
  readonly tMinC: number;
}): number {
  if (
    !Number.isFinite(weather.precipMm) ||
    weather.precipMm <= 0 ||
    !Number.isFinite(weather.tMinC) ||
    weather.tMinC > 0
  ) {
    return 0;
  }
  return MANURE_WINTER_RULES.snowCovered.minimumSnowCoverCm;
}

/**
 * Minimal state shape carrying regulator-issued spread variances. Purpose: the
 * winter exemption must come from persisted state, never a caller boolean;
 * Owner: manure application; Sync: records use the `emergency_dnr_variance`
 * kind and are matched to the crop year by `issuedYearIndex`.
 */
export interface ManureVarianceStateShape {
  readonly extendedSystems?: {
    readonly manureVariances?: readonly {
      readonly kind?: unknown;
      readonly issuedYearIndex?: unknown;
    }[];
  };
}

// @lat: [[environmental-systems#Environmental systems#Manure storage and valorization]]
/**
 * True when a state-issued emergency DNR variance covers this crop year.
 * Purpose: a bare `emergencyDnrVariance: true` tool argument cannot lift the
 * winter efficacy cut or clear the recorded violation. Owner: manure
 * application; Sync: matches only the persisted variance kind and year.
 */
export function manureVarianceActive(
  state: ManureVarianceStateShape,
  yearIndex: number,
): boolean {
  const variances = state.extendedSystems?.manureVariances ?? [];
  return variances.some(
    (variance) =>
      variance.kind === 'emergency_dnr_variance' &&
      variance.issuedYearIndex === yearIndex,
  );
}

/**
 * Shape of the one persisted regulator-issued variance. Mirrors
 * `manure-storage.ts#ManureVarianceRecord` without importing it (that module
 * already imports this one).
 */
export interface ManureVarianceRecordShape {
  readonly id: string;
  readonly issuedYearIndex: number;
  readonly issuedDay: number;
  readonly kind: 'emergency_dnr_variance';
}

declare module './state/types.ts' {
  interface ExtendedSystemsState {
    /** State-issued DNR spread variances; never supplied by a caller boolean. */
    readonly manureVariances?: readonly ManureVarianceRecordShape[];
  }
}

/**
 * Single state-authoritative writer for the winter spreading exemption.
 * Purpose: the advertised emergency DNR variance has no reachable writer, so
 * `manureVarianceActive` could never return true in a live run. A caller
 * boolean (for example `emergencyDnrVariance`) is never accepted here: the
 * only authority is a persisted variance record stamped from the run clock.
 * Owner: manure application; Sync: one variance per crop year, idempotent on
 * repeat, and all other `extendedSystems` seams are preserved.
 */
export function issueManureVariance(
  state: FarmState,
  clock: { readonly yearIndex: number; readonly day: number },
):
  | { readonly ok: true; readonly state: FarmState; readonly id: string }
  | {
      readonly ok: false;
      readonly state: FarmState;
      readonly code: 'VALIDATION_ERROR' | 'ALREADY_CONTAINED';
    } {
  if (
    !Number.isSafeInteger(clock.yearIndex) ||
    clock.yearIndex < 0 ||
    !Number.isSafeInteger(clock.day) ||
    clock.day < 1 ||
    clock.day > 365
  ) {
    return { ok: false, state, code: 'VALIDATION_ERROR' };
  }
  const existing = state.extendedSystems?.manureVariances ?? [];
  if (
    existing.some(
      (variance) =>
        variance.kind === 'emergency_dnr_variance' &&
        variance.issuedYearIndex === clock.yearIndex,
    )
  ) {
    return { ok: false, state, code: 'ALREADY_CONTAINED' };
  }
  const record: ManureVarianceRecordShape = {
    id: `DNRV-${clock.yearIndex}-${existing.length}`,
    issuedYearIndex: clock.yearIndex,
    issuedDay: clock.day,
    kind: 'emergency_dnr_variance',
  };
  return {
    ok: true,
    state: {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        manureVariances: [...existing, record],
      },
    },
    id: record.id,
  };
}

/** Structured winter spreading assessment for a single manure application. */
export interface ManureWinterSpreadAssessment {
  readonly applicable: boolean;
  readonly prohibited: boolean;
  readonly reasons: readonly string[];
  readonly emergencyVariance: boolean;
  readonly basis: string;
}

/** Evaluates the calibrated winter rule; deterministic from explicit inputs. */
export function manureWinterSpreadAssessment(input: {
  readonly cropYearDay: number;
  readonly nutrientBasis: ManureNutrientBasis;
  readonly animalUnitCapacity: number;
  readonly snowCoverCm?: number;
  readonly groundFrozen?: boolean;
  readonly emergencyDnrVariance?: boolean;
}): ManureWinterSpreadAssessment {
  if (
    !Number.isSafeInteger(input.cropYearDay) ||
    input.cropYearDay < 1 ||
    input.cropYearDay > 365
  ) {
    throw new RangeError('crop-year day must be an integer from 1 to 365');
  }
  if (
    !Number.isFinite(input.animalUnitCapacity) ||
    input.animalUnitCapacity < 0
  ) {
    throw new RangeError(
      'animal unit capacity must be finite and non-negative',
    );
  }
  if (
    input.snowCoverCm !== undefined &&
    (!Number.isFinite(input.snowCoverCm) || input.snowCoverCm < 0)
  ) {
    throw new RangeError('snow cover must be finite and non-negative');
  }
  const applicable =
    input.nutrientBasis === MANURE_WINTER_RULES.appliesTo.liquidNutrientBasis &&
    input.animalUnitCapacity >
      MANURE_WINTER_RULES.appliesTo.minimumCfoAnimalUnits;
  const emergencyVariance = input.emergencyDnrVariance === true;
  if (!applicable) {
    return {
      applicable: false,
      prohibited: false,
      reasons: [],
      emergencyVariance,
      basis: 'not a liquid CFO manure application above 500 AU',
    };
  }
  const inWindow = (start: number, end: number): boolean =>
    input.cropYearDay >= start || input.cropYearDay <= end;
  const reasons: string[] = [];
  if (
    inWindow(
      MANURE_WINTER_RULES.snowCovered.startCropYearDay,
      MANURE_WINTER_RULES.snowCovered.endCropYearDay,
    ) &&
    (input.snowCoverCm ?? 0) >=
      MANURE_WINTER_RULES.snowCovered.minimumSnowCoverCm
  ) {
    reasons.push('snow_covered_ground');
  }
  if (
    inWindow(
      MANURE_WINTER_RULES.frozenGround.startCropYearDay,
      MANURE_WINTER_RULES.frozenGround.endCropYearDay,
    ) &&
    input.groundFrozen === true
  ) {
    reasons.push('frozen_ground');
  }
  return {
    applicable: true,
    prohibited: !emergencyVariance && reasons.length > 0,
    reasons,
    emergencyVariance,
    basis: emergencyVariance
      ? 'emergency DNR variance recorded'
      : reasons.length > 0
        ? reasons.join('+')
        : 'outside snow-covered and frozen-ground windows',
  };
}

const NITROGEN_VOLATILIZATION_FRACTION: Readonly<
  Record<ManureApplicationMethod, number>
> = {
  immediate_incorporation: 0.05,
  incorporated_within_1_to_4_days: 0.225,
  surface_broadcast: 0.4,
};

/**
 * Calibrated incorporation/volatilization loss bands (Plan 29 §B): direct
 * injection or immediate incorporation under 5 hours loses under 5% (2%
 * default), within 24 hours 10%, 1-4 days 15-30%, and surface broadcast past
 * 4 days 30-50%. Midpoints are used where a band is supplied; each band is
 * keyed by a named test. Source editions 2024/2025 & 2025/2026, central Iowa.
 */
export const MANURE_INCORPORATION_LOSS = {
  underFiveHours: {
    maximumPct: 5,
    defaultPct: 2,
    fraction: 0.02,
  },
  withinTwentyFourHours: { pct: 10, fraction: 0.1 },
  oneToFourDays: { minPct: 15, maxPct: 30, fraction: 0.225 },
  surfacePastFourDays: { minPct: 30, maxPct: 50, fraction: 0.4 },
  fourDaysHours: 96,
  twentyFourHours: 24,
  fiveHours: 5,
} as const;

/** Volatilization loss fraction from a calibrated incorporation timing. */
export function manureVolatilizationLossFraction(
  method: ManureApplicationMethod,
  hoursToIncorporation?: number,
): number {
  if (
    hoursToIncorporation !== undefined &&
    (!Number.isFinite(hoursToIncorporation) || hoursToIncorporation < 0)
  ) {
    throw new RangeError(
      'hours to incorporation must be finite and non-negative',
    );
  }
  const hours = hoursToIncorporation;
  if (method === 'immediate_incorporation') {
    return hours === undefined || hours < MANURE_INCORPORATION_LOSS.fiveHours
      ? MANURE_INCORPORATION_LOSS.underFiveHours.fraction
      : hours <= MANURE_INCORPORATION_LOSS.twentyFourHours
        ? MANURE_INCORPORATION_LOSS.withinTwentyFourHours.fraction
        : MANURE_INCORPORATION_LOSS.oneToFourDays.fraction;
  }
  if (
    hours !== undefined &&
    hours <= MANURE_INCORPORATION_LOSS.twentyFourHours
  ) {
    return MANURE_INCORPORATION_LOSS.withinTwentyFourHours.fraction;
  }
  if (
    method === 'incorporated_within_1_to_4_days' &&
    (hours === undefined || hours <= MANURE_INCORPORATION_LOSS.fourDaysHours)
  ) {
    return MANURE_INCORPORATION_LOSS.oneToFourDays.fraction;
  }
  return MANURE_INCORPORATION_LOSS.surfacePastFourDays.fraction;
}

/** Validates a profile's units and calibrated nutrient bands. */
export function validateManureProfile(profileId: string): {
  readonly valid: boolean;
  readonly issues: readonly string[];
} {
  const band =
    MANURE_PROFILE_BANDS[profileId as keyof typeof MANURE_PROFILE_BANDS];
  const profile = MANURE_PROFILES[profileId as keyof typeof MANURE_PROFILES];
  if (band === undefined || profile === undefined) {
    return { valid: false, issues: [`unknown_manure_profile:${profileId}`] };
  }
  const issues: string[] = [];
  if (profile.nutrientBasis !== band.nutrientBasis) {
    issues.push(`unit_mismatch:${profile.nutrientBasis}`);
  }
  if (MANURE_NUTRIENT_UNITS[profile.nutrientBasis] === undefined) {
    issues.push(`unsupported_nutrient_unit:${profile.nutrientBasis}`);
  }
  for (const key of [
    'nitrogenLb',
    'phosphorusP2o5Lb',
    'potassiumK2oLb',
  ] as const) {
    const expected = band[key].value;
    const tolerance = (expected * band[key].tolerancePct) / 100;
    if (Math.abs(profile[key] - expected) > tolerance) {
      issues.push(`${key}_out_of_band:${profile[key]}`);
    }
  }
  const availabilityPct = profile.yearOneNitrogenAvailability * 100;
  if (
    availabilityPct < band.yearOneNitrogenAvailabilityPct.min ||
    availabilityPct > band.yearOneNitrogenAvailabilityPct.max
  ) {
    issues.push(`year_one_nitrogen_out_of_band:${availabilityPct}`);
  }
  return { valid: issues.length === 0, issues };
}

/** Validates the unit identities of a recorded manure application. */
export function validateManureApplicationRecordUnits(input: {
  readonly manureProfileId: string;
  readonly totalNitrogenLb: number;
  readonly yearOneAvailableNitrogenLb: number;
  readonly volatilizedNitrogenLb: number;
  readonly appliedNitrogenLb: number;
  readonly acres: number;
  readonly appliedNitrogenLbPerAcre: number;
  readonly phosphorusP2o5LbPerAcre: number;
  readonly potassiumK2oLbPerAcre: number;
  readonly phosphorusP2o5Lb: number;
  readonly potassiumK2oLb: number;
  readonly efficacyFactor?: number;
}): readonly string[] {
  const issues: string[] = [
    ...validateManureProfile(input.manureProfileId).issues,
  ];
  if (
    Math.abs(
      input.appliedNitrogenLb -
        (input.yearOneAvailableNitrogenLb - input.volatilizedNitrogenLb),
    ) > 1e-9
  ) {
    issues.push('nitrogen_mass_balance');
  }
  if (input.acres <= 0 || !Number.isFinite(input.acres)) {
    issues.push('invalid_acres');
  } else {
    for (const [total, perAcre, label] of [
      [input.appliedNitrogenLb, input.appliedNitrogenLbPerAcre, 'nitrogen'],
      [input.phosphorusP2o5Lb, input.phosphorusP2o5LbPerAcre, 'phosphorus'],
      [input.potassiumK2oLb, input.potassiumK2oLbPerAcre, 'potassium'],
    ] as const) {
      if (Math.abs(perAcre - total / input.acres) > 1e-8) {
        issues.push(`per_acre_unit_mismatch:${label}`);
      }
    }
  }
  const efficacy = input.efficacyFactor ?? 1;
  if (!Number.isFinite(efficacy) || efficacy <= 0 || efficacy > 1) {
    issues.push('efficacy_factor_out_of_range');
  }
  return issues;
}

/** Structured manure nutrient calculation exchanged between manure application callers. */
export interface ManureNutrientCalculation {
  readonly profileId: keyof typeof MANURE_PROFILES;
  readonly soilApplication: NutrientApplication;
  readonly totalNitrogenLb: number;
  readonly yearOneAvailableNitrogenLb: number;
  readonly volatilizedNitrogenLb: number;
  readonly appliedNitrogenLb: number;
  readonly phosphorusP2o5Lb: number;
  readonly potassiumK2oLb: number;
  readonly appliedNitrogenLbPerAcre: number;
  readonly phosphorusP2o5LbPerAcre: number;
  readonly potassiumK2oLbPerAcre: number;
}

/** Returns the provisional manure profile matching a supported livestock species. */
export function manureProfileIdForSpecies(
  speciesId: string,
): keyof typeof MANURE_PROFILES | null {
  return MANURE_PROFILE_BY_SPECIES[speciesId] ?? null;
}

// @lat: [[environmental-systems#Environmental systems]]
/** Calculates applied nutrients for a manure amount and treated field area. */
export function calculateManureNutrients(input: {
  readonly speciesId: string;
  readonly manureKg: number;
  readonly acres: number;
  readonly fieldAcres: number;
  readonly applicationMethod: ManureApplicationMethod;
  /** Calibrated incorporation timing; when supplied it selects the loss band. */
  readonly hoursToIncorporation?: number;
}): ManureNutrientCalculation | null {
  if (
    !Number.isFinite(input.manureKg) ||
    input.manureKg <= 0 ||
    !Number.isFinite(input.acres) ||
    input.acres <= 0 ||
    !Number.isFinite(input.fieldAcres) ||
    input.fieldAcres < input.acres
  ) {
    throw new RangeError('manure amount and treated area must be positive');
  }
  if (
    !Object.hasOwn(NITROGEN_VOLATILIZATION_FRACTION, input.applicationMethod)
  ) {
    throw new RangeError('unsupported manure application method');
  }

  const profileId = manureProfileIdForSpecies(input.speciesId);
  if (profileId === null) {
    return null;
  }
  const profile = MANURE_PROFILES[profileId];
  const profileQuantity =
    profile.nutrientBasis === 'short_ton'
      ? input.manureKg / KILOGRAMS_PER_SHORT_TON
      : input.manureKg / KILOGRAMS_PER_THOUSAND_GALLONS_AT_WATER_DENSITY;
  const totalNitrogenLb = profileQuantity * profile.nitrogenLb;
  const yearOneAvailableNitrogenLb =
    totalNitrogenLb * profile.yearOneNitrogenAvailability;
  // One authority for the loss band: the calibrated table keyed by named test,
  // so the default and the hours-explicit paths cannot disagree.
  const volatilizationFraction = manureVolatilizationLossFraction(
    input.applicationMethod,
    input.hoursToIncorporation,
  );
  const volatilizedNitrogenLb =
    yearOneAvailableNitrogenLb * volatilizationFraction;
  const appliedNitrogenLb = yearOneAvailableNitrogenLb - volatilizedNitrogenLb;
  const phosphorusP2o5Lb = profileQuantity * profile.phosphorusP2o5Lb;
  const potassiumK2oLb = profileQuantity * profile.potassiumK2oLb;
  const treatedAreaFraction = input.acres / input.fieldAcres;
  const nitrogenKgHa = poundsPerAcreToKilogramsPerHectare(
    (appliedNitrogenLb / input.acres) * treatedAreaFraction,
  );
  const phosphorusP2o5KgHa = poundsPerAcreToKilogramsPerHectare(
    (phosphorusP2o5Lb / input.acres) * treatedAreaFraction,
  );
  const potassiumK2oKgHa = poundsPerAcreToKilogramsPerHectare(
    (potassiumK2oLb / input.acres) * treatedAreaFraction,
  );
  const calculatedValues = [
    totalNitrogenLb,
    yearOneAvailableNitrogenLb,
    volatilizedNitrogenLb,
    appliedNitrogenLb,
    phosphorusP2o5Lb,
    potassiumK2oLb,
    nitrogenKgHa,
    phosphorusP2o5KgHa,
    potassiumK2oKgHa,
  ];
  if (calculatedValues.some((value) => !Number.isFinite(value))) {
    throw new RangeError('manure nutrient calculation exceeds numeric bounds');
  }

  return {
    profileId,
    soilApplication: {
      nitrogenKgHa,
      phosphorusKgHa: p2o5KgHaToElementalPKgHa(phosphorusP2o5KgHa),
      potassiumKgHa: k2oKgHaToElementalKKgHa(potassiumK2oKgHa),
    },
    totalNitrogenLb,
    yearOneAvailableNitrogenLb,
    volatilizedNitrogenLb,
    appliedNitrogenLb,
    phosphorusP2o5Lb,
    potassiumK2oLb,
    appliedNitrogenLbPerAcre: appliedNitrogenLb / input.acres,
    phosphorusP2o5LbPerAcre: phosphorusP2o5Lb / input.acres,
    potassiumK2oLbPerAcre: potassiumK2oLb / input.acres,
  };
}

/** Narrows untrusted tool input to the supported incorporation methods. */
export function isManureApplicationMethod(
  value: unknown,
): value is ManureApplicationMethod {
  return (
    typeof value === 'string' &&
    Object.hasOwn(NITROGEN_VOLATILIZATION_FRACTION, value)
  );
}

/** Minimum setbacks for manure spreading (m): stream/waterbody, well, house. */
export const MANURE_SETBACK_M = {
  waterM: 30,
  wellM: 30,
  houseM: 90,
} as const;

/**
 * Calibrated Iowa setbacks (Plan 29 §B): 200 ft from high-quality water
 * sources, lakes, rivers, streams and sinkholes; 50 ft when injected or
 * incorporated within 24 hours on the same date or with a 50-ft permanent
 * vegetated buffer; 800 ft from Outstanding Iowa Waters. Source editions
 * 2024/2025 & 2025/2026, central Iowa; tolerance ±1 ft, named band test.
 */
export const MANURE_SETBACK_FT = {
  highQualityWaterFt: 200,
  outstandingIowaWaterFt: 800,
  mitigatedFt: 50,
  feetToMetres: 0.3048,
  minimumVegetatedBufferFt: 50,
} as const;

export type ManureWaterClass =
  | 'ordinary'
  | 'high_quality'
  | 'outstanding_iowa_water';

declare module './state/field-state.ts' {
  interface FieldState {
    readonly waterClass?: ManureWaterClass;
    readonly permanentVegetatedBufferFt?: number;
    readonly incorporatedWithin24hSameDate?: boolean;
  }
}

export function isManureWaterClass(value: unknown): value is ManureWaterClass {
  return (
    value === 'ordinary' ||
    value === 'high_quality' ||
    value === 'outstanding_iowa_water'
  );
}

/** Required water setback in metres for a water class and mitigation state. */
export function manureSetbackMetres(input: {
  readonly waterClass: ManureWaterClass;
  readonly incorporatedWithin24hSameDate?: boolean;
  readonly permanentVegetatedBufferFt?: number;
}): number {
  const {
    highQualityWaterFt,
    outstandingIowaWaterFt,
    mitigatedFt,
    feetToMetres,
    minimumVegetatedBufferFt,
  } = MANURE_SETBACK_FT;
  const buffer = input.permanentVegetatedBufferFt ?? 0;
  if (!Number.isFinite(buffer) || buffer < 0) {
    throw new RangeError('vegetated buffer must be finite and non-negative');
  }
  if (input.waterClass === 'outstanding_iowa_water') {
    return outstandingIowaWaterFt * feetToMetres;
  }
  if (input.waterClass === 'high_quality') {
    const mitigated =
      input.incorporatedWithin24hSameDate === true ||
      buffer >= minimumVegetatedBufferFt;
    return (mitigated ? mitigatedFt : highQualityWaterFt) * feetToMetres;
  }
  return MANURE_SETBACK_M.waterM;
}

/** Structured manure setback check exchanged between manure application callers. */
export interface ManureSetbackCheck {
  readonly waterOk: boolean;
  readonly wellOk: boolean;
  readonly houseOk: boolean;
  readonly breach: boolean;
  readonly efficacyFactor: number;
  readonly warnings: readonly string[];
}

/**
 * Field-to-waterbody/well/house distance checks for apply_manure. Free will
 * with fines: breaches stay committable but cut efficacy for runoff loss and
 * record violations for the inspection lottery.
 */
export function manureSetbackCheck(input: {
  readonly distanceToWaterM?: number;
  readonly distanceToWellM?: number;
  readonly distanceToHouseM?: number;
  readonly waterClass?: ManureWaterClass;
  readonly incorporatedWithin24hSameDate?: boolean;
  readonly permanentVegetatedBufferFt?: number;
}): ManureSetbackCheck {
  for (const [label, value] of [
    ['distanceToWaterM', input.distanceToWaterM],
    ['distanceToWellM', input.distanceToWellM],
    ['distanceToHouseM', input.distanceToHouseM],
  ] as const) {
    if (
      value !== undefined &&
      (!Number.isFinite(value) || (value as number) < 0)
    ) {
      throw new RangeError(`${label} must be finite and non-negative`);
    }
  }
  const requiredWaterSetbackM =
    input.waterClass === undefined
      ? MANURE_SETBACK_M.waterM
      : manureSetbackMetres({
          waterClass: input.waterClass,
          ...(input.incorporatedWithin24hSameDate === undefined
            ? {}
            : {
                incorporatedWithin24hSameDate:
                  input.incorporatedWithin24hSameDate,
              }),
          ...(input.permanentVegetatedBufferFt === undefined
            ? {}
            : { permanentVegetatedBufferFt: input.permanentVegetatedBufferFt }),
        });
  const waterOk =
    input.distanceToWaterM === undefined ||
    input.distanceToWaterM >= requiredWaterSetbackM;
  const wellOk =
    input.distanceToWellM === undefined ||
    input.distanceToWellM >= MANURE_SETBACK_M.wellM;
  const houseOk =
    input.distanceToHouseM === undefined ||
    input.distanceToHouseM >= MANURE_SETBACK_M.houseM;
  const breach = !waterOk || !wellOk || !houseOk;
  const warnings: string[] = [];
  if (!waterOk) warnings.push('setback_breach:stream_waterbody');
  if (!wellOk) warnings.push('setback_breach:well');
  if (!houseOk) warnings.push('setback_breach:house');
  return {
    waterOk,
    wellOk,
    houseOk,
    breach,
    efficacyFactor: breach ? 0.5 : 1,
    warnings,
  };
}

/** Structured manure incorporation timing exchanged between manure application callers. */
export interface ManureIncorporationTiming {
  readonly onTime: boolean;
  readonly efficacyFactor: number;
  readonly warnings: readonly string[];
}

/** Provisional spreading cost per acre for a manure pass. */
export const MANURE_SPREAD_COST_CENTS_PER_ACRE = 500;

/**
 * Incorporation-timing requirement: anhydrous/urea N and surface manure lose
 * N without timely incorporation. Surface broadcast past 4 days without
 * incorporation counts as late.
 */
export function manureIncorporationTiming(input: {
  readonly applicationMethod: ManureApplicationMethod;
  readonly hoursToIncorporation?: number;
}): ManureIncorporationTiming {
  if (
    input.hoursToIncorporation !== undefined &&
    (!Number.isFinite(input.hoursToIncorporation) ||
      input.hoursToIncorporation < 0)
  ) {
    throw new RangeError('hours to incorporation must be non-negative');
  }
  if (input.applicationMethod !== 'surface_broadcast') {
    return { onTime: true, efficacyFactor: 1, warnings: [] };
  }
  // An unreported incorporation time is not evidence of timely incorporation:
  // surface manure defaults to the past-four-days band, matching the
  // worst-case volatilization the nutrient calculation already assumes.
  const hours = input.hoursToIncorporation;
  if (hours === undefined) {
    return {
      onTime: false,
      efficacyFactor: 0.7,
      warnings: ['incorporation_late:surface_manure_past_4_days'],
    };
  }
  if (hours <= 96) {
    return { onTime: true, efficacyFactor: 1, warnings: [] };
  }
  return {
    onTime: false,
    efficacyFactor: 0.7,
    warnings: ['incorporation_late:surface_manure_past_4_days'],
  };
}
