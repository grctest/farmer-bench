/** Models provisional soil sampling, class priors, reliability, nitrate credits, and grid interpolation. */

import { weekdayForRunDay } from '../core/calendar.ts';
import { logNormal, normal, uniform } from '../core/rng.ts';
import type { SimClock } from './clock.ts';
import {
  applyNutrientFlux,
  createSoil,
  type SoilState,
  type SoilTexture,
  soilTestPpmToKgHa,
} from './soil.ts';
import type {
  ManagementPrescriptionState,
  ManagementZoneState,
} from './state/field-state.ts';
import type { FarmState } from './state/types.ts';

// @lat: [[precision-agronomy#Precision agronomy#Soil testing]]
/** Shared soil test cost cents per composite constant used across soil test calculations. */
export const SOIL_TEST_COST_CENTS_PER_COMPOSITE = 1_500;
/** Shared soil test sample depth cm constant used across soil test calculations. */
export const SOIL_TEST_SAMPLE_DEPTH_CM = 15;
/** Shared soil test cores per composite constant used across soil test calculations. */
export const SOIL_TEST_CORES_PER_COMPOSITE = 15;
/** Shared soil test max acres per composite constant used across soil test calculations. */
export const SOIL_TEST_MAX_ACRES_PER_COMPOSITE = 20;
/** Shared soil test grid cores per composite constant used across soil test calculations. */
export const SOIL_TEST_GRID_CORES_PER_COMPOSITE = 7;
/** Shared soil test max acres per grid composite constant used across soil test calculations. */
export const SOIL_TEST_MAX_ACRES_PER_GRID_COMPOSITE = 2.5;
/** Shared soil test nitrate half life days constant used across soil test calculations. */
export const SOIL_TEST_NITRATE_HALF_LIFE_DAYS = 30;
/** Age in days after which a soil-test record is flagged stale for decisions. */
export const SOIL_TEST_STALE_AFTER_DAYS = 365 * 4;
/** Shared soil test condition uncertainty multiplier constant used across soil test calculations. */
export const SOIL_TEST_CONDITION_UNCERTAINTY_MULTIPLIER = 2;
/** Shared soil test idw rows constant used across soil test calculations. */
export const SOIL_TEST_IDW_ROWS = 5;
/** Shared soil test idw columns constant used across soil test calculations. */
export const SOIL_TEST_IDW_COLUMNS = 5;

/** Named soil test sampling mode variant used across soil test. */
export type SoilTestSamplingMode = 'standard' | 'precision_grid';

/** Named soil test analyte name variant used across soil test. */
export type SoilTestAnalyteName =
  | 'ph'
  | 'phosphorusPpm'
  | 'potassiumPpm'
  | 'organicMatterPct'
  | 'nitrateNitrogenPpm'
  | 'ammoniumNitrogenPpm';

const SOIL_TEST_ANALYTE_NAMES: readonly SoilTestAnalyteName[] = [
  'ph',
  'phosphorusPpm',
  'potassiumPpm',
  'organicMatterPct',
  'nitrateNitrogenPpm',
  'ammoniumNitrogenPpm',
];

/** Structured soil test condition warning exchanged between soil test callers. */
export interface SoilTestConditionWarning {
  readonly code: 'data_reliability_warning';
  readonly cause:
    | 'recent_fertilizer_or_manure'
    | 'waterlogging'
    | 'recent_heavy_rain';
  readonly severity: 'severe' | 'moderate';
  readonly invalidatedAnalytes: readonly (SoilTestAnalyteName | 'all')[];
  readonly message: string;
}

/** Structured soil test sampling conditions exchanged between soil test callers. */
export interface SoilTestSamplingConditions {
  readonly daysSinceFertilizerApplication?: number | null;
  readonly daysSinceManureApplication?: number | null;
  readonly waterContentFraction?: number;
  readonly saturationFraction?: number;
  /** Preferred, unit-consistent water-filled pore space from soil.waterMm. */
  readonly waterFilledPoreSpace?: number;
  /**
   * Pre-drain plant-available water fraction at sampling (0 at wilting point,
   * 1 at field capacity and above). State-derived sampling supplies this so
   * the waterlogging gate is reachable on the shipped loams.
   */
  readonly availableWaterFraction?: number;
  readonly precipitationPastSevenDaysMm?: number;
  readonly precipitationHistoryDays?: number;
}

/** Shared soil test methods constant used across soil test calculations. */
export const SOIL_TEST_METHODS = {
  ph: '1:1 soil-water suspension',
  phosphorus: 'Mehlich-3, reported as elemental P ppm',
  potassium: 'Mehlich-3, reported as elemental K ppm',
  nitrateNitrogen: '2M KCl, colorimetric/automated; nitrate-N ppm',
  ammoniumNitrogen: '2M KCl, colorimetric/automated; ammonium-N ppm',
  organicMatter: 'Loss-on-ignition at 360 C',
} as const;

/** Shared soil test error model constant used across soil test calculations. */
export const SOIL_TEST_ERROR_MODEL = {
  status: 'provisional',
  provenance:
    'User-provided calibration values; source URLs and repeat-sample data were not supplied',
  nutrientSamplingCvFraction: 0.2,
  nutrientLabCvFraction: 0.05,
  nitrateLabCvFraction: 0.1,
  nitrateLabCvPolicy:
    'Uses the supplied 10% low-level upper bound at all nitrate concentrations because no cutoff was specified',
  ammoniumLabCvFraction: 0.05,
  organicMatterLabCvFraction: 0.1,
  phSamplingStandardDeviation: 0.2,
  phLabStandardDeviation: 0.05,
  phCombinedStandardDeviation: Math.sqrt(0.2 ** 2 + 0.05 ** 2),
  conditionUncertaintyMultiplier: SOIL_TEST_CONDITION_UNCERTAINTY_MULTIPLIER,
  conditionMultiplierProvenance:
    'Provisional implementation placeholder; the supplied calibration did not specify a multiplier',
  distribution:
    'Independent mean-preserving lognormal nutrient errors and additive normal pH errors; field-error SDs increase for flagged samples',
} as const;

const LEGACY_SOIL_TEST_ERROR_MODEL = {
  status: 'provisional',
  provenance: 'Legacy provisional-v1 model; superseded by provisional-v2',
  nutrientSamplingCvFraction: 0.2,
  nutrientLabCvFraction: 0.05,
  nitrateLabCvFraction: 0.1,
  ammoniumLabCvFraction: 0.05,
  organicMatterLabCvFraction: 0.1,
  phSamplingStandardDeviation: 0.3,
  phLabStandardDeviation: 0.075,
  phCombinedStandardDeviation: Math.sqrt(0.3 ** 2 + 0.075 ** 2),
  conditionUncertaintyMultiplier: 1,
  distribution:
    'Independent mean-preserving lognormal nutrient errors and additive normal pH errors',
} as const;

/** Structured soil test date exchanged between soil test callers. */
export interface SoilTestDate {
  readonly yearIndex: number;
  readonly day: number;
}

/** Structured soil test analytes exchanged between soil test callers. */
export interface SoilTestAnalytes {
  readonly ph: number;
  readonly phosphorusPpm: number;
  readonly potassiumPpm: number;
  readonly organicMatterPct: number;
  readonly nitrateNitrogenPpm?: number;
  readonly ammoniumNitrogenPpm?: number;
}

/** Structured soil test composite exchanged between soil test callers. */
export interface SoilTestComposite {
  readonly compositeIndex: number;
  readonly areaAcres: number;
  readonly analytes: SoilTestAnalytes;
  readonly location?: { readonly xM: number; readonly yM: number };
}

/** Structured soil test record exchanged between soil test callers. */
export interface SoilTestRecord {
  readonly id: string;
  readonly sampledAt: SoilTestDate;
  readonly availableAt: SoilTestDate;
  readonly turnaroundBusinessDays: 1 | 2 | 3;
  readonly sampleDepthCm: number;
  readonly coresPerComposite: number;
  readonly costCents: number;
  readonly modelVersion: 'provisional-v1' | 'provisional-v2';
  readonly composites: readonly SoilTestComposite[];
  readonly samplingMode?: SoilTestSamplingMode;
  readonly bulkDensityGcm3?: number;
  readonly uncertaintyMultiplier?: number;
  readonly warnings?: readonly SoilTestConditionWarning[];
  readonly invalidatedAnalytes?: readonly (SoilTestAnalyteName | 'all')[];
  readonly samplingConditions?: SoilTestSamplingConditions;
  readonly nitrateCreditSettlement?: {
    readonly creditedKgHa: number;
    readonly appliedKgHa?: number;
    readonly poolBeforeKgHa?: number;
    readonly poolAfterKgHa?: number;
    readonly settledAt: SoilTestDate;
  };
  /** Zone scope requested when the test was ordered; absent means field-wide. */
  readonly zoneId?: string;
  /** Precision-grid zones computed at submission, published when results are available. */
  readonly pendingManagementZones?: readonly ManagementZoneState[];
  /** Precision-grid prescriptions computed at submission, published with the zones. */
  readonly pendingPrescriptions?: readonly ManagementPrescriptionState[];
  /** Stamp written once the pending zone plan is published to the field. */
  readonly zonesPublishedAt?: SoilTestDate;
}

/** Structured soil class coarse estimate exchanged between soil test callers. */
export interface SoilClassCoarseEstimate {
  readonly status: 'provisional';
  readonly basis: 'soil_texture_initial_conditions';
  readonly texture: SoilTexture;
  readonly estimatedAt: SoilTestDate;
  readonly ageDays: 0;
  readonly confidence: 'low';
  readonly analytes: Pick<
    SoilTestAnalytes,
    'ph' | 'phosphorusPpm' | 'potassiumPpm' | 'organicMatterPct'
  >;
  readonly notEstimated: readonly ['nitrateNitrogenPpm', 'ammoniumNitrogenPpm'];
  readonly limitations: string;
}

/** Builds a low-confidence texture prior without reading current field nutrient pools. */
export function createSoilClassCoarseEstimate(
  texture: SoilTexture,
  clock: SimClock,
): SoilClassCoarseEstimate {
  const prior = createSoil(texture);
  if (prior.bulkDensityGcm3 === undefined) {
    throw new Error('soil texture prior is missing its bulk density');
  }
  const kgHaPerPpm = soilTestPpmToKgHa(
    1,
    SOIL_TEST_SAMPLE_DEPTH_CM,
    prior.bulkDensityGcm3 * 1_000,
  );
  return {
    status: 'provisional',
    basis: 'soil_texture_initial_conditions',
    texture,
    estimatedAt: { yearIndex: clock.yearIndex, day: clock.day },
    ageDays: 0,
    confidence: 'low',
    analytes: {
      ph: prior.ph,
      phosphorusPpm: Math.round(prior.phosphorusKgHa / kgHaPerPpm),
      potassiumPpm: Math.round(prior.potassiumKgHa / kgHaPerPpm),
      organicMatterPct: prior.organicMatterPct,
    },
    notEstimated: ['nitrateNitrogenPpm', 'ammoniumNitrogenPpm'],
    limitations:
      'Texture-specific initial-condition values are not field measurements, do not reflect management or crop removal, and have no externally calibrated confidence interval. Dynamic nitrate and ammonium are not estimated.',
  };
}

/** Returns the standard or precision-grid composite count for a field. */
export function soilTestCompositeCount(
  acres: number,
  samplingMode: SoilTestSamplingMode = 'standard',
): number {
  if (!Number.isFinite(acres) || acres <= 0) {
    throw new RangeError('soil-test field area must be finite and positive');
  }
  const maximumAcres =
    samplingMode === 'precision_grid'
      ? SOIL_TEST_MAX_ACRES_PER_GRID_COMPOSITE
      : SOIL_TEST_MAX_ACRES_PER_COMPOSITE;
  if (samplingMode !== 'standard' && samplingMode !== 'precision_grid') {
    throw new TypeError('soil-test sampling mode is unsupported');
  }
  const count = Math.max(1, Math.ceil(acres / maximumAcres));
  if (!Number.isSafeInteger(count)) {
    throw new RangeError('soil-test composite count exceeds safe limits');
  }
  return count;
}

/** Returns the error-model metadata matching a persisted test version. */
export function soilTestErrorModelForVersion(
  version: SoilTestRecord['modelVersion'],
) {
  return version === 'provisional-v1'
    ? { ...LEGACY_SOIL_TEST_ERROR_MODEL }
    : { ...SOIL_TEST_ERROR_MODEL };
}

/** Assesses supplied sample conditions and marks readings that cannot be used. */
export function assessSoilTestSamplingConditions(
  conditions: SoilTestSamplingConditions = {},
): readonly SoilTestConditionWarning[] {
  validateSamplingConditions(conditions);
  const warnings: SoilTestConditionWarning[] = [];
  const recentNutrientApplication = [
    conditions.daysSinceFertilizerApplication,
    conditions.daysSinceManureApplication,
  ].some(
    (days) => days !== undefined && days !== null && days >= 0 && days < 28,
  );
  if (recentNutrientApplication) {
    warnings.push({
      code: 'data_reliability_warning',
      cause: 'recent_fertilizer_or_manure',
      severity: 'severe',
      invalidatedAnalytes: ['all'],
      message:
        'A broadcast fertilizer or manure application occurred less than 28 days before sampling; the test is invalid for decision-making.',
    });
  }

  const poreSpaceFromFractions =
    conditions.waterContentFraction !== undefined &&
    conditions.saturationFraction !== undefined &&
    conditions.saturationFraction > 0
      ? conditions.waterContentFraction / conditions.saturationFraction
      : undefined;
  const waterFilledPoreSpace =
    conditions.waterFilledPoreSpace ?? poreSpaceFromFractions;
  const waterlogged =
    conditions.availableWaterFraction !== undefined
      ? conditions.availableWaterFraction > 0.9
      : waterFilledPoreSpace !== undefined && waterFilledPoreSpace > 0.9;
  if (waterlogged) {
    warnings.push({
      code: 'data_reliability_warning',
      cause: 'waterlogging',
      severity: 'severe',
      invalidatedAnalytes: ['nitrateNitrogenPpm'],
      message:
        'Soil water content exceeds 90% of the profile plant-available water capacity; the nitrate profile is invalid.',
    });
  }

  if (
    conditions.precipitationHistoryDays === 7 &&
    (conditions.precipitationPastSevenDaysMm ?? 0) > 50
  ) {
    warnings.push({
      code: 'data_reliability_warning',
      cause: 'recent_heavy_rain',
      severity: 'severe',
      invalidatedAnalytes: ['nitrateNitrogenPpm'],
      message:
        'More than 50 mm of precipitation fell during the seven days before sampling; the nitrate profile is invalid.',
    });
  }
  return warnings;
}

/** Maps a seeded uniform draw to the supplied 25/60/15 turnaround distribution. */
export function soilTestTurnaroundDays(draw: number): 1 | 2 | 3 {
  if (!Number.isFinite(draw) || draw < 0 || draw >= 1) {
    throw new RangeError('soil-test turnaround draw must be in [0, 1)');
  }
  return draw < 0.25 ? 1 : draw < 0.85 ? 2 : 3;
}

/** Adds business days while preserving the benchmark's no-leap weekday calendar. */
export function addSoilTestBusinessDays(
  date: SoilTestDate,
  businessDays: number,
): SoilTestDate {
  assertSoilTestDate(date);
  if (!Number.isSafeInteger(businessDays) || businessDays < 0) {
    throw new RangeError('soil-test turnaround must be a non-negative integer');
  }

  let yearIndex = date.yearIndex;
  let day = date.day;
  let remaining = businessDays;
  while (remaining > 0) {
    day += 1;
    if (day > 365) {
      yearIndex += 1;
      day = 1;
    }
    const weekday = weekdayForRunDay(day, yearIndex);
    if (weekday !== 'Saturday' && weekday !== 'Sunday') {
      remaining -= 1;
    }
  }
  return { yearIndex, day };
}

/** Creates a seeded lab record without changing the underlying soil profile. */
export function createSoilTestRecord(input: {
  readonly id: string;
  readonly fieldId: string;
  readonly acres: number;
  readonly soil: SoilState;
  readonly clock: SimClock;
  readonly seed: string;
  readonly samplingMode?: SoilTestSamplingMode;
  readonly widthM?: number;
  readonly lengthM?: number;
  readonly samplingConditions?: SoilTestSamplingConditions;
  /** Zone scope the caller asked the read to cover; persisted for observability. */
  readonly zoneId?: string;
}): SoilTestRecord {
  if (input.id.length === 0 || input.fieldId.length === 0) {
    throw new RangeError('soil-test and field identifiers must not be empty');
  }
  const samplingMode = input.samplingMode ?? 'standard';
  const compositeCount = soilTestCompositeCount(input.acres, samplingMode);
  const locations =
    samplingMode === 'precision_grid'
      ? soilTestGridLocations(
          compositeCount,
          requiredPositiveDimension(input.widthM, 'field width'),
          requiredPositiveDimension(input.lengthM, 'field length'),
        )
      : undefined;
  const warnings = assessSoilTestSamplingConditions(input.samplingConditions);
  const samplingConditions = { ...(input.samplingConditions ?? {}) };
  const invalidatedAnalytes = [
    ...new Set(warnings.flatMap((warning) => warning.invalidatedAnalytes)),
  ];
  const uncertaintyMultiplier =
    warnings.length === 0 ? 1 : SOIL_TEST_CONDITION_UNCERTAINTY_MULTIPLIER;
  const sampledAt = {
    yearIndex: input.clock.yearIndex,
    day: input.clock.day,
  };
  const absoluteDay = toAbsoluteRunDay(sampledAt);
  const phase = `soil-test:${input.fieldId}:${input.id}`;
  const turnaroundDraw = uniform(
    input.seed,
    'agronomy.soil_test',
    absoluteDay,
    phase,
    0,
  );
  const turnaroundBusinessDays = soilTestTurnaroundDays(turnaroundDraw);
  const availableAt = addSoilTestBusinessDays(
    sampledAt,
    turnaroundBusinessDays,
  );
  const compositeAreaAcres = input.acres / compositeCount;
  const composites = Array.from({ length: compositeCount }, (_, index) => ({
    compositeIndex: index + 1,
    areaAcres: compositeAreaAcres,
    ...(locations === undefined ? {} : { location: locations[index] }),
    analytes: measureComposite({
      soil: input.soil,
      seed: input.seed,
      absoluteDay,
      phase: `${phase}:composite:${index + 1}`,
      uncertaintyMultiplier,
    }),
  }));

  return {
    id: input.id,
    sampledAt,
    availableAt,
    turnaroundBusinessDays,
    sampleDepthCm: SOIL_TEST_SAMPLE_DEPTH_CM,
    coresPerComposite:
      samplingMode === 'precision_grid'
        ? SOIL_TEST_GRID_CORES_PER_COMPOSITE
        : SOIL_TEST_CORES_PER_COMPOSITE,
    costCents: compositeCount * SOIL_TEST_COST_CENTS_PER_COMPOSITE,
    modelVersion: 'provisional-v2',
    composites,
    samplingMode,
    bulkDensityGcm3: input.soil.bulkDensityGcm3,
    uncertaintyMultiplier,
    warnings,
    invalidatedAnalytes,
    samplingConditions,
    ...(input.zoneId === undefined ? {} : { zoneId: input.zoneId }),
  };
}

// @lat: [[information-programs#Information, programs, and insurance#Information dating]]
/** Reports whether the scheduled lab result is available on the current run date. */
export function soilTestResultAvailable(
  record: SoilTestRecord,
  clock: SimClock,
): boolean {
  return (
    toAbsoluteRunDay({ yearIndex: clock.yearIndex, day: clock.day }) >=
    toAbsoluteRunDay(record.availableAt)
  );
}

/**
 * Latest result-available soil test by availability date. One shared selector
 * so `get_soil_report`, harvest settlement and observation agree on which
 * retest clears a stale-lime stamp (a test sampled before lime but available
 * after it counts as a retest everywhere).
 */
export function latestAvailableSoilTest(
  tests: readonly SoilTestRecord[] | undefined,
  clock: SimClock,
): SoilTestRecord | undefined {
  let latest: SoilTestRecord | undefined;
  let latestOrdinal = Number.NEGATIVE_INFINITY;
  for (const test of tests ?? []) {
    if (!soilTestResultAvailable(test, clock)) continue;
    const ordinal = toAbsoluteRunDay(test.availableAt);
    if (ordinal >= latestOrdinal) {
      latest = test;
      latestOrdinal = ordinal;
    }
  }
  return latest;
}

/** Finds a filed, result-available soil test sampled in the requested year. */
export function filedSoilTestForYear(
  tests: readonly SoilTestRecord[] | undefined,
  yearIndex: number,
  clock: SimClock,
): SoilTestRecord | undefined {
  return (tests ?? []).find(
    (test) =>
      test.sampledAt.yearIndex === yearIndex &&
      soilTestResultAvailable(test, clock),
  );
}

/** Returns calendar-day age for a soil test record. */
export function soilTestAgeDays(
  record: SoilTestRecord,
  clock: SimClock,
): number {
  return (
    toAbsoluteRunDay({ yearIndex: clock.yearIndex, day: clock.day }) -
    toAbsoluteRunDay(record.sampledAt)
  );
}

/** Structured soil test nitrate credit exchanged between soil test callers. */
export interface SoilTestNitrateCredit {
  readonly measuredKgHa: number;
  readonly freshnessFactor: number;
  readonly creditedKgHa: number;
  readonly ageDays: number;
  readonly halfLifeDays: number;
}

/** Returns the valid nitrate-N credit, attenuated during active crop growth. */
export function soilTestNitrateCredit(
  record: SoilTestRecord,
  clock: SimClock,
  activeGrowingConditions: boolean,
): SoilTestNitrateCredit | null {
  if (
    record.bulkDensityGcm3 === undefined ||
    record.invalidatedAnalytes?.includes('all') ||
    record.invalidatedAnalytes?.includes('nitrateNitrogenPpm') ||
    record.composites.length === 0
  ) {
    return null;
  }
  const nitrateValues = record.composites.map(
    (composite) => composite.analytes.nitrateNitrogenPpm,
  );
  const measuredNitrateValues = nitrateValues.filter(
    (value): value is number => value !== undefined,
  );
  if (measuredNitrateValues.length !== nitrateValues.length) {
    return null;
  }
  const meanNitratePpm =
    measuredNitrateValues.reduce((sum, value) => sum + value, 0) /
    measuredNitrateValues.length;
  const measuredKgHa = soilTestPpmToKgHa(
    meanNitratePpm,
    record.sampleDepthCm,
    record.bulkDensityGcm3 * 1_000,
  );
  const ageDays = soilTestAgeDays(record, clock);
  const freshnessFactor = activeGrowingConditions
    ? 0.5 ** (ageDays / SOIL_TEST_NITRATE_HALF_LIFE_DAYS)
    : 1;
  return {
    measuredKgHa,
    freshnessFactor,
    creditedKgHa: measuredKgHa * freshnessFactor,
    ageDays,
    halfLifeDays: SOIL_TEST_NITRATE_HALF_LIFE_DAYS,
  };
}

/**
 * Share of the field's acres a soil-test record covers. A whole-field test
 * returns 1; a `zoneId`-scoped test returns the sampled zone's share so its
 * measurement is credited only over the area it actually measured.
 */
export function soilTestScopeShare(
  record: SoilTestRecord,
  fieldAcres: number,
): number {
  if (record.zoneId === undefined) return 1;
  if (!Number.isFinite(fieldAcres) || fieldAcres <= 0) return 1;
  const sampledAcres = record.composites.reduce(
    (total, composite) => total + composite.areaAcres,
    0,
  );
  return Math.max(0, Math.min(1, sampledAcres / fieldAcres));
}

/**
 * Decision-facing nitrate credit. The same recorded test always decays on the
 * 30-day half-life, whether or not a crop stand is present, so the MRTN band,
 * fertilizer work order, soil report and night settlement all consume one
 * value instead of disagreeing about bare-ground staleness. A zone-scoped
 * record is bounded to the share of the field it sampled.
 */
export function soilTestNitrateCreditForDecision(
  record: SoilTestRecord,
  clock: SimClock,
  fieldAcres?: number,
): SoilTestNitrateCredit | null {
  const credit = soilTestNitrateCredit(record, clock, true);
  if (credit === null) return null;
  const share =
    fieldAcres === undefined ? 1 : soilTestScopeShare(record, fieldAcres);
  return share === 1
    ? credit
    : { ...credit, creditedKgHa: credit.creditedKgHa * share };
}

/**
 * Recommendation-facing nitrate credit. One measurement has one accounting
 * authority: the night settlement tops the soil pool up toward the measured
 * stock by `appliedKgHa`, so any later recommendation credit is only the
 * measured stock the settlement has not already booked into the pool. The
 * settled credit and the recommendation credit therefore never exceed the
 * single measurement together.
 */
export function soilTestNitrateCreditForRecommendation(
  record: SoilTestRecord,
  clock: SimClock,
  fieldAcres?: number,
): SoilTestNitrateCredit | null {
  const credit = soilTestNitrateCreditForDecision(record, clock, fieldAcres);
  if (credit === null || record.nitrateCreditSettlement === undefined) {
    return credit;
  }
  const share =
    fieldAcres === undefined ? 1 : soilTestScopeShare(record, fieldAcres);
  const appliedKgHa = record.nitrateCreditSettlement.appliedKgHa ?? 0;
  const accountedKgHa = Math.max(0, credit.measuredKgHa * share - appliedKgHa);
  return {
    ...credit,
    creditedKgHa: accountedKgHa * credit.freshnessFactor,
  };
}

/** Reports whether a soil-test record is older than its decision validity window. */
export function soilTestStaleness(
  record: SoilTestRecord,
  clock: SimClock,
): { readonly stale: boolean; readonly staleAfterDays: number } {
  return {
    stale: soilTestAgeDays(record, clock) > SOIL_TEST_STALE_AFTER_DAYS,
    staleAfterDays: SOIL_TEST_STALE_AFTER_DAYS,
  };
}

export function publishPendingSoilTestZones(state: FarmState): FarmState {
  let changed = false;
  const fields = state.fields.map((field) => {
    const tests = field.soilTests ?? [];
    if (tests.length === 0) return field;
    let managementZones = field.managementZones;
    let prescriptions = field.prescriptions;
    let fieldChanged = false;
    const soilTests = tests.map((test) => {
      if (
        test.zonesPublishedAt !== undefined ||
        test.pendingManagementZones === undefined ||
        !soilTestResultAvailable(test, state.clock)
      ) {
        return test;
      }
      managementZones = test.pendingManagementZones;
      prescriptions = test.pendingPrescriptions ?? [];
      fieldChanged = true;
      return {
        ...test,
        zonesPublishedAt: {
          yearIndex: state.clock.yearIndex,
          day: state.clock.day,
        },
      };
    });
    if (!fieldChanged) return field;
    changed = true;
    return { ...field, managementZones, prescriptions, soilTests };
  });
  return changed ? { ...state, fields } : state;
}

export function settleSoilTestNitrateCredits(state: FarmState): FarmState {
  const withZones = publishPendingSoilTestZones(state);
  let changed = false;
  const fields = withZones.fields.map((field) => {
    const tests = field.soilTests ?? [];
    if (tests.length === 0) return field;
    let soil = field.soil;
    let credited = false;
    const settledAt = {
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
    };
    const soilTests = tests.map((test) => {
      if (
        test.nitrateCreditSettlement !== undefined ||
        !soilTestResultAvailable(test, state.clock)
      ) {
        return test;
      }
      const credit = soilTestNitrateCreditForDecision(
        test,
        state.clock,
        field.acres,
      );
      if (credit === null || credit.creditedKgHa <= 0) return test;
      const poolBeforeKgHa = soil.nitrateNitrogenKgHa;
      // A zone-scoped test only observed part of the field: shift the
      // field-average pool by the measured gap scaled to the sampled share.
      const share = soilTestScopeShare(test, field.acres);
      const nitrateGapKgHa =
        Math.max(0, credit.measuredKgHa - poolBeforeKgHa) * share;
      const appliedKgHa = Math.min(credit.creditedKgHa, nitrateGapKgHa);
      if (appliedKgHa > 0) {
        soil = applyNutrientFlux(soil, {
          applied: { nitrogenKgHa: appliedKgHa },
          cropUptake: {},
          losses: {},
        });
      }
      const poolAfterKgHa = soil.nitrateNitrogenKgHa;
      credited = true;
      return {
        ...test,
        nitrateCreditSettlement: {
          creditedKgHa: credit.creditedKgHa,
          appliedKgHa,
          poolBeforeKgHa,
          poolAfterKgHa,
          settledAt,
        },
      };
    });
    if (!credited) return field;
    changed = true;
    return { ...field, soil, soilTests };
  });
  return changed ? { ...withZones, fields } : withZones;
}

/** Structured soil test idw surface point exchanged between soil test callers. */
export interface SoilTestIdwSurfacePoint {
  readonly xM: number;
  readonly yM: number;
  readonly analytes: Partial<SoilTestAnalytes>;
}

/** Interpolates a provisional rectangular-field raster with inverse-distance weighting. */
export function interpolateSoilTestIdw(
  composites: readonly SoilTestComposite[],
  widthM: number,
  lengthM: number,
  rows = SOIL_TEST_IDW_ROWS,
  columns = SOIL_TEST_IDW_COLUMNS,
  excludedAnalytes: readonly (SoilTestAnalyteName | 'all')[] = [],
): SoilTestIdwSurfacePoint[] {
  if (
    composites.length === 0 ||
    composites.some((composite) => {
      const location = composite.location;
      return (
        location === undefined ||
        !Number.isFinite(location.xM) ||
        location.xM < 0 ||
        location.xM > widthM ||
        !Number.isFinite(location.yM) ||
        location.yM < 0 ||
        location.yM > lengthM ||
        !isValidSoilTestAnalytes(composite.analytes)
      );
    }) ||
    !Number.isFinite(widthM) ||
    widthM <= 0 ||
    !Number.isFinite(lengthM) ||
    lengthM <= 0 ||
    !Number.isSafeInteger(rows) ||
    rows < 1 ||
    !Number.isSafeInteger(columns) ||
    columns < 1 ||
    rows * columns > 10_000
  ) {
    throw new RangeError('soil-test IDW inputs are invalid');
  }

  const analyteKeys: readonly SoilTestAnalyteName[] = [
    'ph',
    'phosphorusPpm',
    'potassiumPpm',
    'organicMatterPct',
    'nitrateNitrogenPpm',
    'ammoniumNitrogenPpm',
  ];
  return Array.from({ length: rows * columns }, (_, index) => {
    const row = Math.floor(index / columns);
    const column = index % columns;
    const xM = columns === 1 ? widthM / 2 : (column / (columns - 1)) * widthM;
    const yM = rows === 1 ? lengthM / 2 : (row / (rows - 1)) * lengthM;
    const analytes: {
      -readonly [Key in keyof SoilTestAnalytes]?: SoilTestAnalytes[Key];
    } = {};
    for (const key of analyteKeys) {
      if (excludedAnalytes.includes('all') || excludedAnalytes.includes(key)) {
        continue;
      }
      const value = interpolateSoilTestAnalyte(composites, key, xM, yM);
      if (value !== undefined) {
        analytes[key] = value;
      }
    }
    return { xM, yM, analytes };
  });
}

/** Validates the persisted soil-test history against its field and run clock. */
export function assertSoilTestRecord(
  record: SoilTestRecord,
  fieldAcres: number,
  clock: SimClock,
): void {
  assertSoilTestDate(record.sampledAt);
  assertSoilTestDate(record.availableAt);
  const settlement = record.nitrateCreditSettlement;
  if (
    settlement !== undefined &&
    (!Number.isFinite(settlement.creditedKgHa) ||
      settlement.creditedKgHa < 0 ||
      (settlement.appliedKgHa !== undefined &&
        (!Number.isFinite(settlement.appliedKgHa) ||
          settlement.appliedKgHa < 0)) ||
      (settlement.poolBeforeKgHa !== undefined &&
        (!Number.isFinite(settlement.poolBeforeKgHa) ||
          settlement.poolBeforeKgHa < 0)) ||
      (settlement.poolAfterKgHa !== undefined &&
        (!Number.isFinite(settlement.poolAfterKgHa) ||
          settlement.poolAfterKgHa < 0)) ||
      toAbsoluteRunDay(settlement.settledAt) <
        toAbsoluteRunDay(record.availableAt))
  ) {
    throw new TypeError(
      `soil-test record ${record.id} has an invalid nitrate credit settlement`,
    );
  }
  const samplingMode = record.samplingMode ?? 'standard';
  const expectedCores =
    samplingMode === 'precision_grid'
      ? SOIL_TEST_GRID_CORES_PER_COMPOSITE
      : SOIL_TEST_CORES_PER_COMPOSITE;
  if (
    record.id.length === 0 ||
    record.sampledAt.yearIndex > clock.yearIndex ||
    (record.sampledAt.yearIndex === clock.yearIndex &&
      record.sampledAt.day > clock.day) ||
    ![1, 2, 3].includes(record.turnaroundBusinessDays) ||
    !Number.isFinite(record.sampleDepthCm) ||
    record.sampleDepthCm <= 0 ||
    (record.modelVersion !== 'provisional-v1' &&
      record.modelVersion !== 'provisional-v2') ||
    (record.modelVersion === 'provisional-v1' &&
      (record.coresPerComposite < 15 || record.coresPerComposite > 20)) ||
    (record.modelVersion === 'provisional-v2' &&
      (record.samplingMode === undefined ||
        record.coresPerComposite !== expectedCores ||
        !Number.isFinite(record.bulkDensityGcm3) ||
        (record.bulkDensityGcm3 ?? 0) <= 0 ||
        !Array.isArray(record.warnings) ||
        !Array.isArray(record.invalidatedAnalytes) ||
        ![1, SOIL_TEST_CONDITION_UNCERTAINTY_MULTIPLIER].includes(
          record.uncertaintyMultiplier ?? 0,
        ) ||
        record.uncertaintyMultiplier !==
          (record.warnings.length
            ? SOIL_TEST_CONDITION_UNCERTAINTY_MULTIPLIER
            : 1) ||
        record.samplingConditions === undefined ||
        record.warnings.some((warning) => !isValidSoilTestWarning(warning)) ||
        record.invalidatedAnalytes.some(
          (analyte) =>
            analyte !== 'all' && !SOIL_TEST_ANALYTE_NAMES.includes(analyte),
        ))) ||
    (samplingMode !== 'standard' && samplingMode !== 'precision_grid')
  ) {
    throw new TypeError(`soil-test record ${record.id} has invalid metadata`);
  }
  if (record.samplingConditions !== undefined) {
    validateSamplingConditions(record.samplingConditions);
  }
  if (record.modelVersion === 'provisional-v2') {
    const conditions = record.samplingConditions;
    const warnings = record.warnings;
    const invalidatedAnalytes = record.invalidatedAnalytes;
    if (
      conditions === undefined ||
      warnings === undefined ||
      invalidatedAnalytes === undefined ||
      !soilTestWarningsMatchConditions(
        conditions,
        warnings,
        invalidatedAnalytes,
      )
    ) {
      throw new TypeError(
        `soil-test record ${record.id} has inconsistent sampling warnings`,
      );
    }
  }
  const expectedAvailableAt = addSoilTestBusinessDays(
    record.sampledAt,
    record.turnaroundBusinessDays,
  );
  if (
    toAbsoluteRunDay(record.availableAt) !==
    toAbsoluteRunDay(expectedAvailableAt)
  ) {
    throw new TypeError(
      `soil-test record ${record.id} has an invalid turnaround date`,
    );
  }

  // A zone-scoped record only samples the zone's acres; a whole-field record
  // is validated against the field's acres. Zone composites carry their own
  // sampled acreage, which may not exceed the parent field.
  const compositeAcres = record.composites.reduce(
    (total, composite) =>
      Number.isFinite(composite.areaAcres)
        ? total + composite.areaAcres
        : total,
    0,
  );
  const scopedAcres = record.zoneId === undefined ? fieldAcres : compositeAcres;
  if (
    record.zoneId !== undefined &&
    (compositeAcres <= 0 || compositeAcres > fieldAcres + 1e-8)
  ) {
    throw new TypeError(
      `soil-test record ${record.id} has invalid composite results`,
    );
  }
  const expectedCount = soilTestCompositeCount(scopedAcres, samplingMode);
  const expectedArea = scopedAcres / expectedCount;
  if (
    record.composites.length !== expectedCount ||
    record.costCents !== expectedCount * SOIL_TEST_COST_CENTS_PER_COMPOSITE ||
    record.composites.some(
      (composite, index) =>
        composite.compositeIndex !== index + 1 ||
        !Number.isFinite(composite.areaAcres) ||
        Math.abs(composite.areaAcres - expectedArea) > 1e-8 ||
        (record.modelVersion === 'provisional-v2' &&
          (composite.analytes.nitrateNitrogenPpm === undefined ||
            composite.analytes.ammoniumNitrogenPpm === undefined)) ||
        (samplingMode === 'precision_grid' &&
          (composite.location === undefined ||
            !Number.isFinite(composite.location.xM) ||
            composite.location.xM < 0 ||
            !Number.isFinite(composite.location.yM) ||
            composite.location.yM < 0)) ||
        !isValidSoilTestAnalytes(composite.analytes),
    )
  ) {
    throw new TypeError(
      `soil-test record ${record.id} has invalid composite results`,
    );
  }
}

/** Measure composite. */
function measureComposite(input: {
  readonly soil: SoilState;
  readonly seed: string;
  readonly absoluteDay: number;
  readonly phase: string;
  readonly uncertaintyMultiplier: number;
}): SoilTestAnalytes {
  const bulkDensityKgM3 = input.soil.bulkDensityGcm3 * 1_000;
  const phosphorusPpm = poolKgHaToPpm(
    input.soil.phosphorusKgHa,
    bulkDensityKgM3,
  );
  const potassiumPpm = poolKgHaToPpm(input.soil.potassiumKgHa, bulkDensityKgM3);
  const nitrateNitrogenPpm = poolKgHaToPpm(
    input.soil.nitrateNitrogenKgHa,
    bulkDensityKgM3,
  );
  const ammoniumNitrogenPpm = poolKgHaToPpm(
    input.soil.ammoniumNitrogenKgHa,
    bulkDensityKgM3,
  );
  const analyteIndices = {
    phosphorus: 0,
    potassium: 2,
    organicMatter: 4,
    nitrateNitrogen: 6,
    ammoniumNitrogen: 8,
  };
  const ph =
    input.soil.ph +
    normal(
      input.seed,
      'agronomy.soil_test',
      input.absoluteDay,
      input.phase,
      6,
      0,
      SOIL_TEST_ERROR_MODEL.phSamplingStandardDeviation *
        input.uncertaintyMultiplier,
    ) +
    normal(
      input.seed,
      'agronomy.soil_test',
      input.absoluteDay,
      input.phase,
      7,
      0,
      SOIL_TEST_ERROR_MODEL.phLabStandardDeviation,
    );

  return {
    ph: roundTo(Math.max(0, Math.min(14, ph)), 1),
    phosphorusPpm: roundTo(
      applyNutrientError({
        value: phosphorusPpm,
        seed: input.seed,
        absoluteDay: input.absoluteDay,
        phase: input.phase,
        index: analyteIndices.phosphorus,
        labCv: SOIL_TEST_ERROR_MODEL.nutrientLabCvFraction,
        samplingMultiplier: input.uncertaintyMultiplier,
      }),
      0,
    ),
    potassiumPpm: roundTo(
      applyNutrientError({
        value: potassiumPpm,
        seed: input.seed,
        absoluteDay: input.absoluteDay,
        phase: input.phase,
        index: analyteIndices.potassium,
        labCv: SOIL_TEST_ERROR_MODEL.nutrientLabCvFraction,
        samplingMultiplier: input.uncertaintyMultiplier,
      }),
      0,
    ),
    nitrateNitrogenPpm: roundTo(
      applyNutrientError({
        value: nitrateNitrogenPpm,
        seed: input.seed,
        absoluteDay: input.absoluteDay,
        phase: input.phase,
        index: analyteIndices.nitrateNitrogen,
        labCv: SOIL_TEST_ERROR_MODEL.nitrateLabCvFraction,
        samplingMultiplier: input.uncertaintyMultiplier,
      }),
      0,
    ),
    ammoniumNitrogenPpm: roundTo(
      applyNutrientError({
        value: ammoniumNitrogenPpm,
        seed: input.seed,
        absoluteDay: input.absoluteDay,
        phase: input.phase,
        index: analyteIndices.ammoniumNitrogen,
        labCv: SOIL_TEST_ERROR_MODEL.ammoniumLabCvFraction,
        samplingMultiplier: input.uncertaintyMultiplier,
      }),
      0,
    ),
    organicMatterPct: roundTo(
      applyNutrientError({
        value: input.soil.organicMatterPct,
        seed: input.seed,
        absoluteDay: input.absoluteDay,
        phase: input.phase,
        index: analyteIndices.organicMatter,
        labCv: SOIL_TEST_ERROR_MODEL.organicMatterLabCvFraction,
        samplingMultiplier: input.uncertaintyMultiplier,
      }),
      1,
    ),
  };
}

/** Apply nutrient error. */
function applyNutrientError(input: {
  readonly value: number;
  readonly seed: string;
  readonly absoluteDay: number;
  readonly phase: string;
  readonly index: number;
  readonly labCv: number;
  readonly samplingMultiplier: number;
}): number {
  const samplingFactor = meanPreservingLogNormal(
    input.seed,
    input.absoluteDay,
    input.phase,
    input.index,
    SOIL_TEST_ERROR_MODEL.nutrientSamplingCvFraction * input.samplingMultiplier,
  );
  const labFactor = meanPreservingLogNormal(
    input.seed,
    input.absoluteDay,
    input.phase,
    input.index + 1,
    input.labCv,
  );
  return input.value * samplingFactor * labFactor;
}

function meanPreservingLogNormal(
  seed: string,
  day: number,
  phase: string,
  index: number,
  cv: number,
): number {
  const sigma = Math.sqrt(Math.log(1 + cv * cv));
  return logNormal(
    seed,
    'agronomy.soil_test',
    day,
    phase,
    index,
    -(sigma * sigma) / 2,
    sigma,
  );
}

/** Pool kg ha to ppm. */
function poolKgHaToPpm(poolKgHa: number, bulkDensityKgM3: number): number {
  return (poolKgHa * 10_000) / (SOIL_TEST_SAMPLE_DEPTH_CM * bulkDensityKgM3);
}

function validateSamplingConditions(
  conditions: SoilTestSamplingConditions,
): void {
  for (const days of [
    conditions.daysSinceFertilizerApplication,
    conditions.daysSinceManureApplication,
  ]) {
    if (
      days !== undefined &&
      days !== null &&
      (!Number.isFinite(days) || days < 0)
    ) {
      throw new RangeError('soil-test application age must be non-negative');
    }
  }
  if (
    conditions.waterContentFraction !== undefined &&
    (!Number.isFinite(conditions.waterContentFraction) ||
      conditions.waterContentFraction < 0 ||
      conditions.waterContentFraction > 1)
  ) {
    throw new RangeError('soil-test water content must be between 0 and 1');
  }
  if (
    conditions.saturationFraction !== undefined &&
    (!Number.isFinite(conditions.saturationFraction) ||
      conditions.saturationFraction <= 0 ||
      conditions.saturationFraction > 1)
  ) {
    throw new RangeError(
      'soil-test saturation must be greater than 0 and at most 1',
    );
  }
  if (
    conditions.waterFilledPoreSpace === undefined &&
    (conditions.waterContentFraction === undefined) !==
      (conditions.saturationFraction === undefined)
  ) {
    throw new TypeError(
      'soil-test water content and saturation must be supplied together',
    );
  }
  if (
    conditions.waterFilledPoreSpace !== undefined &&
    (!Number.isFinite(conditions.waterFilledPoreSpace) ||
      conditions.waterFilledPoreSpace < 0 ||
      conditions.waterFilledPoreSpace > 1)
  ) {
    throw new RangeError(
      'soil-test water-filled pore space must be between 0 and 1',
    );
  }
  if (
    conditions.availableWaterFraction !== undefined &&
    (!Number.isFinite(conditions.availableWaterFraction) ||
      conditions.availableWaterFraction < 0 ||
      conditions.availableWaterFraction > 1)
  ) {
    throw new RangeError(
      'soil-test available water fraction must be between 0 and 1',
    );
  }
  if (
    conditions.precipitationPastSevenDaysMm !== undefined &&
    (!Number.isFinite(conditions.precipitationPastSevenDaysMm) ||
      conditions.precipitationPastSevenDaysMm < 0)
  ) {
    throw new RangeError(
      'soil-test precipitation must be finite and non-negative',
    );
  }
  if (
    conditions.precipitationHistoryDays !== undefined &&
    (!Number.isSafeInteger(conditions.precipitationHistoryDays) ||
      conditions.precipitationHistoryDays < 0 ||
      conditions.precipitationHistoryDays > 7)
  ) {
    throw new RangeError('soil-test precipitation history must be 0 to 7 days');
  }
  if (
    conditions.precipitationPastSevenDaysMm !== undefined &&
    conditions.precipitationHistoryDays === undefined
  ) {
    throw new TypeError(
      'soil-test precipitation requires its available history length',
    );
  }
}

/** Soil test warnings match conditions. */
function soilTestWarningsMatchConditions(
  conditions: SoilTestSamplingConditions,
  warnings: readonly SoilTestConditionWarning[],
  invalidatedAnalytes: readonly (SoilTestAnalyteName | 'all')[],
): boolean {
  const expectedWarnings = assessSoilTestSamplingConditions(conditions);
  if (
    expectedWarnings.length !== warnings.length ||
    expectedWarnings.some((expected, index) => {
      const actual = warnings[index];
      return (
        actual === undefined ||
        actual.code !== expected.code ||
        actual.cause !== expected.cause ||
        actual.severity !== expected.severity ||
        actual.message !== expected.message ||
        !sameAnalyteNames(
          actual.invalidatedAnalytes,
          expected.invalidatedAnalytes,
        )
      );
    })
  ) {
    return false;
  }
  const expectedInvalidated = [
    ...new Set(
      expectedWarnings.flatMap((warning) => warning.invalidatedAnalytes),
    ),
  ];
  return sameAnalyteNames(invalidatedAnalytes, expectedInvalidated);
}

/** Same analyte names. */
function sameAnalyteNames(
  left: readonly (SoilTestAnalyteName | 'all')[],
  right: readonly (SoilTestAnalyteName | 'all')[],
): boolean {
  return (
    left.length === right.length &&
    left.every((analyte) => right.includes(analyte))
  );
}

/** Soil test grid locations. */
function soilTestGridLocations(
  count: number,
  widthM: number,
  lengthM: number,
): { readonly xM: number; readonly yM: number }[] {
  const columns = Math.max(
    1,
    Math.min(count, Math.round(Math.sqrt(count * (widthM / lengthM)))),
  );
  const rows = Math.ceil(count / columns);
  return Array.from({ length: count }, (_, index) => {
    const row = Math.floor(index / columns);
    const column = index % columns;
    const samplesInRow = Math.min(columns, count - row * columns);
    return {
      xM: (widthM * (column + 0.5)) / samplesInRow,
      yM: (lengthM * (row + 0.5)) / rows,
    };
  });
}

/** Required positive dimension. */
function requiredPositiveDimension(
  value: number | undefined,
  name: string,
): number {
  if (value === undefined || !Number.isFinite(value) || value <= 0) {
    throw new RangeError(
      `${name} must be finite and positive for grid sampling`,
    );
  }
  return value;
}

/** Interpolate soil test analyte. */
function interpolateSoilTestAnalyte(
  composites: readonly SoilTestComposite[],
  analyte: SoilTestAnalyteName,
  xM: number,
  yM: number,
): number | undefined {
  const samples = composites.flatMap((composite) => {
    const location = composite.location;
    const value = composite.analytes[analyte];
    return location === undefined || value === undefined
      ? []
      : [{ xM: location.xM, yM: location.yM, value }];
  });
  if (samples.length === 0) return undefined;

  let weightedTotal = 0;
  let weightTotal = 0;
  for (const sample of samples) {
    const distanceSquared = (sample.xM - xM) ** 2 + (sample.yM - yM) ** 2;
    if (distanceSquared < 1e-12) return sample.value;
    const weight = 1 / distanceSquared;
    weightedTotal += sample.value * weight;
    weightTotal += weight;
  }
  return weightedTotal / weightTotal;
}

/** Is valid soil test warning. */
function isValidSoilTestWarning(
  value: unknown,
): value is SoilTestConditionWarning {
  if (value === null || typeof value !== 'object') return false;
  const warning = value as SoilTestConditionWarning;
  return (
    warning.code === 'data_reliability_warning' &&
    [
      'recent_fertilizer_or_manure',
      'waterlogging',
      'recent_heavy_rain',
    ].includes(warning.cause) &&
    (warning.severity === 'severe' || warning.severity === 'moderate') &&
    typeof warning.message === 'string' &&
    warning.message.length > 0 &&
    Array.isArray(warning.invalidatedAnalytes) &&
    warning.invalidatedAnalytes.every(
      (analyte) => analyte === 'all' || isSoilTestAnalyteName(analyte),
    )
  );
}

/** Is soil test analyte name. */
function isSoilTestAnalyteName(value: unknown): value is SoilTestAnalyteName {
  return (
    typeof value === 'string' &&
    SOIL_TEST_ANALYTE_NAMES.some((name) => name === value)
  );
}

/** Is valid soil test analytes. */
function isValidSoilTestAnalytes(value: SoilTestAnalytes): boolean {
  return (
    Number.isFinite(value.ph) &&
    value.ph >= 0 &&
    value.ph <= 14 &&
    Number.isFinite(value.phosphorusPpm) &&
    value.phosphorusPpm >= 0 &&
    Number.isFinite(value.potassiumPpm) &&
    value.potassiumPpm >= 0 &&
    Number.isFinite(value.organicMatterPct) &&
    value.organicMatterPct >= 0 &&
    value.organicMatterPct <= 100 &&
    (value.nitrateNitrogenPpm === undefined ||
      (Number.isFinite(value.nitrateNitrogenPpm) &&
        value.nitrateNitrogenPpm >= 0)) &&
    (value.ammoniumNitrogenPpm === undefined ||
      (Number.isFinite(value.ammoniumNitrogenPpm) &&
        value.ammoniumNitrogenPpm >= 0))
  );
}

/** Assert soil test date. */
function assertSoilTestDate(date: SoilTestDate): void {
  if (
    !Number.isSafeInteger(date.yearIndex) ||
    date.yearIndex < 0 ||
    !Number.isSafeInteger(date.day) ||
    date.day < 1 ||
    date.day > 365
  ) {
    throw new RangeError('soil-test date is outside the simulation calendar');
  }
}

/** To absolute run day. */
function toAbsoluteRunDay(date: SoilTestDate): number {
  assertSoilTestDate(date);
  return date.yearIndex * 365 + date.day;
}

function roundTo(value: number, places: number): number {
  const factor = 10 ** places;
  return Math.round(value * factor) / factor;
}
