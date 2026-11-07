/** Converts provisional manure profiles into first-year soil nutrient inputs. */
import { poundsPerAcreToKilogramsPerHectare } from '../core/units.ts';
import type { NutrientApplication } from './soil.ts';
import { k2oKgHaToElementalKKgHa, p2o5KgHaToElementalPKgHa } from './soil.ts';

const KILOGRAMS_PER_SHORT_TON = 907.18474;
const KILOGRAMS_PER_THOUSAND_GALLONS_AT_WATER_DENSITY = 3_785.411784;
const FIRST_WINTER_BAN_CROP_YEAR_DAY = 296;
const LAST_WINTER_BAN_CROP_YEAR_DAY = 32;

interface ManureProfile {
  readonly nutrientBasis: 'short_ton' | 'thousand_gallons';
  readonly nitrogenLb: number;
  readonly phosphorusP2o5Lb: number;
  readonly potassiumK2oLb: number;
  readonly yearOneNitrogenAvailability: number;
}

const MANURE_PROFILES = {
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
} as const satisfies Record<string, ManureProfile>;

const MANURE_PROFILE_BY_SPECIES: Readonly<
  Record<string, keyof typeof MANURE_PROFILES>
> = {
  swine: 'swine_liquid_pit',
  feedlot: 'beef_solid_feedlot',
  dairy_cow: 'dairy_liquid_slurry',
  layer: 'poultry_dry_litter',
  broiler: 'poultry_dry_litter',
};

export type ManureApplicationMethod =
  | 'immediate_incorporation'
  | 'incorporated_within_1_to_4_days'
  | 'surface_broadcast';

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

const NITROGEN_VOLATILIZATION_FRACTION: Readonly<
  Record<ManureApplicationMethod, number>
> = {
  immediate_incorporation: 0.05,
  incorporated_within_1_to_4_days: 0.225,
  surface_broadcast: 0.4,
};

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

/** Calculates applied nutrients for a manure amount and treated field area. */
export function calculateManureNutrients(input: {
  readonly speciesId: string;
  readonly manureKg: number;
  readonly acres: number;
  readonly fieldAcres: number;
  readonly applicationMethod: ManureApplicationMethod;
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
  const volatilizedNitrogenLb =
    yearOneAvailableNitrogenLb *
    NITROGEN_VOLATILIZATION_FRACTION[input.applicationMethod];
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
