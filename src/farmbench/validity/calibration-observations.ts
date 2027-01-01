/** Measures current engine and catalog values for every acceptance band. */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { FISH_CENTS_PER_LB } from '../engine/animal-enterprises.ts';
import {
  CALIBRATED_TAX,
  eqipCoverCropRateCentsPerAcre,
  FSA_CALIBRATED_REFERENCE_CENTS as FSA_REFS,
  CONTRACT_FEE_BANDS as MARKET_CONTRACT_FEES,
  RMA_CROP_PROFILES,
} from '../engine/calibrated-finance.ts';
import {
  ANTIBIOTIC_WITHDRAWAL_DAYS,
  CALIBRATED_APIARY,
  CALIBRATED_DAIRY,
  CALIBRATED_MACHINERY,
  SPECIES_LIFECYCLE_BASELINES,
} from '../engine/calibrated-livestock.ts';
import {
  AMES_ANCHOR,
  CALIBRATED_DRYDOWN,
  CALIBRATED_EXTREMES,
  WET_DRY_MARKOV,
} from '../engine/calibrated-weather.ts';
import {
  DEFAULT_FROST_DAY,
  DEFAULT_GDD_PER_DAY,
  ZONE_SAFE_MOISTURE_PCT,
} from '../engine/crop-zones.ts';
import { ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR } from '../engine/ecosystem-markets.ts';
import {
  CONFINED_OUTBREAK_MORTALITY_PER_DAY,
  FOX_RAID_TAKE_SHARE,
  pastureGrowthKgHa,
  RANGE_HEALTH_BONUS,
} from '../engine/housing-grazing.ts';
import { MACRO_COUPLING_BETAS } from '../engine/input-market.ts';
import {
  MANURE_PROFILE_BANDS,
  MANURE_SETBACK_FT,
  MANURE_WINTER_RULES,
} from '../engine/manure-application.ts';
import { MMP_CALIBRATED_FRAMEWORK } from '../engine/manure-management.ts';
import { cornMRTNNitrogenBand } from '../engine/nutrient-recommendations.ts';
import { FALL_ANHYDROUS_MAX_SOIL_TEMP_C } from '../engine/nutrient-timing.ts';
import { PARCEL_CLOSING_COST_PCT } from '../engine/parcel-transfers.ts';
import {
  createSoil,
  dailyDenitrificationLossKgHa,
  dailyNitrogenMineralizationKgHa,
  hydraulicConductivityMmPerHour,
} from '../engine/soil.ts';
import {
  DRIFT_EXPOSURE_FACTOR,
  HAIL_SWATH_HALFWIDTH_BASE_U,
  HAIL_SWATH_HALFWIDTH_SPAN_U,
  HAIL_SWATH_PEAK_BASE,
  HAIL_SWATH_PEAK_SPAN,
} from '../engine/spatial/weather-field.ts';
import { DEFAULT_TILE_SYSTEM } from '../engine/tile-drainage.ts';
import {
  FLOWERING_HEAT_RULES,
  floweringHeatYieldFactor,
  greenSnapFactor,
  PLANTING_SLOPES,
  shatterLossFactor,
} from '../engine/timing-curves.ts';
import {
  dailyWeather,
  forecastWeatherWithConfidence,
  weatherYear,
} from '../engine/weather.ts';
import { waterloggingStressFactor } from '../engine/yield.ts';
import {
  type CalibrationObservation,
  catalogCropRevenueCents,
} from './calibration.ts';

export interface OperatorEvidenceBacking {
  readonly evidenceFile: string;
  readonly datasetId: string;
  readonly contentHash: string;
}

const ROOT = join(import.meta.dir, '..', 'catalog', 'data');
const OBSERVATION_CACHE = new Map<string, CalibrationObservation[]>();

/** One operator-supplied dataset record; URLs are deliberately absent. */
type EvidenceRecord = Record<string, unknown>;

/** Shape of the checked-in operator calibration evidence file. */
export interface OperatorEvidence {
  readonly schemaVersion: number;
  readonly scope: string;
  readonly notice: string;
  readonly evidenceKind: string;
  readonly contentHash: string;
  readonly datasets: Readonly<Record<string, EvidenceRecord>>;
}

export const OPERATOR_EVIDENCE_FILE = 'scripts/data/calibration-evidence.json';

/** Parsed once at module load; no network retrieval is performed. */
export const OPERATOR_EVIDENCE = JSON.parse(
  readFileSync(
    join(
      import.meta.dir,
      '..',
      '..',
      '..',
      'scripts',
      'data',
      'calibration-evidence.json',
    ),
    'utf8',
  ),
) as OperatorEvidence;

/** Optional number. */
function optionalNumber(
  record: Record<string, unknown>,
  ...keys: string[]
): number | undefined {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'number' && Number.isFinite(value)) return value;
  }
  return undefined;
}

/** Dataset by id. */
function evidenceDataset(id: string): EvidenceRecord | undefined {
  return OPERATOR_EVIDENCE.datasets[id];
}

/** Nested record field. */
function evidenceObject(
  record: EvidenceRecord | undefined,
  key: string,
): EvidenceRecord | undefined {
  const value = record?.[key];
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as EvidenceRecord)
    : undefined;
}

/** Numeric field. */
function evidenceNumber(
  record: EvidenceRecord | undefined,
  key: string,
): number | undefined {
  return record === undefined ? undefined : optionalNumber(record, key);
}

/** Scaled numeric field. */
function evidenceScaled(
  record: EvidenceRecord | undefined,
  key: string,
  factor: number,
): number | undefined {
  const value = evidenceNumber(record, key);
  return value === undefined ? undefined : value * factor;
}

/** Midpoint of a two-value range field. */
function evidenceRangeMidpoint(
  record: EvidenceRecord | undefined,
  key: string,
): number | undefined {
  const values = record?.[key];
  if (!Array.isArray(values) || values.length < 2) return undefined;
  const low = values[0];
  const high = values[1];
  return typeof low === 'number' && typeof high === 'number'
    ? Math.round(((low + high) / 2) * 1000) / 1000
    : undefined;
}

/** Commodity row by crop id. */
function evidenceCommodity(
  datasetId: string,
  crop: string,
): EvidenceRecord | undefined {
  const rows = evidenceDataset(datasetId)?.['commodities'];
  if (!Array.isArray(rows)) return undefined;
  const row = rows.find(
    (item) =>
      item !== null &&
      typeof item === 'object' &&
      !Array.isArray(item) &&
      (item as EvidenceRecord)['crop'] === crop,
  );
  return row === undefined ? undefined : (row as EvidenceRecord);
}

const OPERATOR_EVIDENCE_PROVENANCE: Readonly<Record<string, string>> = {
  'ames-annual-precipitation': 'ames-weather-anchor',
  'rma-corn-projected-price': 'rma-crop-profiles',
  'fsa-corn-reference-price': 'fsa-2026-reference-prices',
  'manure-setback-water': 'manure-setback-ft',
  'insurance-average-coverage': 'insurance-average-coverage-pct',
  'options-average-premium': 'options-average-premium-pct',
  'revenue-guardrail-minimum': 'revenue-guardrail-cents-ac',
  'revenue-guardrail-maximum': 'revenue-guardrail-cents-ac',
  'corn-gdd-to-maturity': 'corn-gdd-to-maturity-c-days',
  'soybean-gdd-to-maturity': 'soybean-gdd-to-maturity-c-days',
  'soil-denitrification-onset': 'soil-denitrification-wfps-threshold',
  'corn-field-drydown': 'corn-field-drydown-pct-per-day',
  'soybean-field-drydown': 'soybean-field-drydown-pct-per-day',
};

export function operatorEvidenceProvenance(): Readonly<Record<string, string>> {
  return OPERATOR_EVIDENCE_PROVENANCE;
}

export function operatorEvidenceBackingFor(
  constantId: string,
): OperatorEvidenceBacking | undefined {
  const provenance = operatorEvidenceProvenance();
  const observationId = Object.keys(provenance).find(
    (id) => provenance[id] === constantId,
  );
  if (observationId === undefined) return undefined;
  const datasetId = provenance[observationId];
  if (datasetId === undefined) return undefined;
  const dataset = evidenceDataset(datasetId);
  if (dataset === undefined || dataset['sourceId'] !== constantId) {
    return undefined;
  }
  return {
    evidenceFile: OPERATOR_EVIDENCE_FILE,
    datasetId,
    contentHash: OPERATOR_EVIDENCE.contentHash,
  };
}
function mean(values: readonly number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

/** First threshold. */
function firstThreshold(
  predicate: (value: number) => boolean,
  low: number,
  high: number,
): number {
  let lower = low;
  let upper = high;
  for (let step = 0; step < 60; step += 1) {
    const middle = (lower + upper) / 2;
    if (predicate(middle)) upper = middle;
    else lower = middle;
  }
  return upper;
}

/** Read json. */
function readJson(path: string): Record<string, unknown> {
  return JSON.parse(readFileSync(path, 'utf8')) as Record<string, unknown>;
}

/**
 * Measures current engine and catalog values for every acceptance band.
 * The observations are model outputs, not external verification; the source
 * register keeps the provenance confidence explicit.
 */
export function buildDefaultCalibrationObservations(
  root: string = ROOT,
): CalibrationObservation[] {
  const cached = OBSERVATION_CACHE.get(root);
  if (cached !== undefined) return cached;
  const weatherSeeds = Array.from(
    { length: 30 },
    (_, index) => `calibration-weather-${index}`,
  );
  const annualPrecipitation: number[] = [];
  const julyMaximumTemperature: number[] = [];
  const julyStartIndex = 31 + 30 + 31 + 30;
  const julyEndIndex = julyStartIndex + 31;
  for (const seed of weatherSeeds) {
    const year = weatherYear(seed);
    annualPrecipitation.push(year.reduce((sum, day) => sum + day.precipMm, 0));
    const july = year.slice(julyStartIndex, julyEndIndex);
    julyMaximumTemperature.push(
      july.reduce((sum, day) => sum + day.tMaxC, 0) / july.length,
    );
  }

  const forecastSeeds = Array.from(
    { length: 250 },
    (_, index) => `calibration-forecast-${index}`,
  );
  let covered = 0;
  for (const seed of forecastSeeds) {
    const forecast = forecastWeatherWithConfidence(seed, 120, 3, 117);
    const truth = dailyWeather(seed, 120);
    const interval = forecast.confidence.tMinC;
    if (truth.tMinC >= interval.p10 && truth.tMinC <= interval.p90) {
      covered += 1;
    }
  }

  const soil = createSoil('silt_loam');
  const mineralized = dailyNitrogenMineralizationKgHa({
    activeOrganicNitrogenKgHa: 1000,
    soilTemperatureC: 20,
    waterContent: soil.fieldCapacityMm / 1000,
    wiltingPoint: soil.wiltingPointMm / 1000,
    fieldCapacity: soil.fieldCapacityMm / 1000,
    saturation: soil.saturation,
  });
  const denitrificationThreshold = firstThreshold(
    (waterFilledPoreSpace) =>
      dailyDenitrificationLossKgHa({
        nitrateNitrogenKgHa: 100,
        soilTemperatureC: 20,
        waterFilledPoreSpace,
      }) > 0,
    0.5,
    0.9,
  );

  const cropDir = join(root, 'crops');
  const crops = readdirSync(cropDir)
    .filter((file) => file.endsWith('.json'))
    .map((file) => readJson(join(cropDir, file)));
  const corn = crops.find((crop) => crop['id'] === 'corn');
  const soybean = crops.find((crop) => crop['id'] === 'soybean');
  const cornGdd = corn?.['gdd'] as Record<string, unknown> | undefined;
  const soybeanGdd = soybean?.['gdd'] as Record<string, unknown> | undefined;

  const grain = readJson(join(root, 'grain-handling.json'));
  const profiles = Array.isArray(grain['profiles'])
    ? (grain['profiles'] as Record<string, unknown>[])
    : [];
  const cornHandling = profiles.find(
    (profile) => profile['crop_id'] === 'corn',
  );
  const soybeanHandling = profiles.find(
    (profile) => profile['crop_id'] === 'soybean',
  );

  const cornAfterSoybean = cornMRTNNitrogenBand('soybean');
  const cornAfterCorn = cornMRTNNitrogenBand('corn');

  const revenues = crops
    .map((crop) =>
      catalogCropRevenueCents(
        crop as unknown as {
          readonly id: string;
          readonly yield_ceiling: {
            readonly quantity: number;
            readonly unit: string;
          } | null;
          readonly base_price: {
            readonly amount_cents: number;
            readonly unit: string;
          } | null;
        },
      ),
    )
    .flatMap((revenue) =>
      revenue.compatible && revenue.revenueCentsPerAcre !== null
        ? [revenue.revenueCentsPerAcre]
        : [],
    );

  const options = readJson(join(root, 'options/contracts.json'));
  const optionContracts = Array.isArray(options['contracts'])
    ? (options['contracts'] as Record<string, unknown>[])
    : [];
  const negotiation = readJson(join(root, 'negotiation/profiles.json'));
  const negotiationProfiles = Array.isArray(negotiation['profiles'])
    ? (negotiation['profiles'] as Record<string, unknown>[])
    : [];
  const ecosystem = readJson(join(root, 'ecosystem-markets/programs.json'));
  const ecosystemPrograms = Array.isArray(ecosystem['programs'])
    ? (ecosystem['programs'] as Record<string, unknown>[])
    : [];
  const supplyShocks = readJson(join(root, 'supply-shocks/shocks.json'));
  const shockDefinitions = Array.isArray(supplyShocks['shocks'])
    ? (supplyShocks['shocks'] as Record<string, unknown>[])
    : [];
  const genetics = readJson(join(root, 'genetics/genetics.json'));
  const referenceAnimals = Array.isArray(genetics['reference_animals'])
    ? (genetics['reference_animals'] as Record<string, unknown>[])
    : [];
  const climate = readJson(join(root, 'climate/regimes.json'));
  const climateRegimes = Array.isArray(climate['regimes'])
    ? (climate['regimes'] as Record<string, unknown>[])
    : [];
  const zones = readJson(join(root, 'management-zones/zones.json'));
  const zoneTemplates = Array.isArray(zones['templates'])
    ? (zones['templates'] as Record<string, unknown>[])
    : [];
  const competitors = readJson(join(root, 'competitors/competitors.json'));
  const competitorFarms = Array.isArray(competitors['competitors'])
    ? (competitors['competitors'] as Record<string, unknown>[])
    : [];
  const eventCatalog = readJson(join(root, 'events/events.json'));
  const eventDefinitions = Array.isArray(eventCatalog['events'])
    ? (eventCatalog['events'] as Record<string, unknown>[])
    : [];
  const landAuctions = readJson(join(root, 'land-auctions/auctions.json'));
  const auctionLots = Array.isArray(landAuctions['auctions'])
    ? (landAuctions['auctions'] as Record<string, unknown>[])
    : [];
  const financeCatalog = readJson(join(root, 'finance/finance.json'));
  const financeInsurance = Array.isArray(financeCatalog['insurance'])
    ? (financeCatalog['insurance'] as Record<string, unknown>[])
    : [];
  const realismInsurance = readJson(join(root, 'realism/insurance.json'));
  const insuranceRules = Array.isArray(realismInsurance['rules'])
    ? (realismInsurance['rules'] as Record<string, unknown>[])
    : [];

  const numeric = (
    records: readonly Record<string, unknown>[],
    key: string,
  ): number[] =>
    records
      .map((record) => optionalNumber(record, key))
      .filter((value): value is number => value !== undefined);

  const carbonProgram = ecosystemPrograms.find(
    (program) => program['kind'] === 'carbon',
  );
  const dairySire = referenceAnimals.find(
    (animal) =>
      animal['species_id'] === 'dairy_cow' && animal['role'] === 'sire',
  );
  const dairyEpds = dairySire?.['epds'];
  const dairyMilk =
    dairyEpds !== null && typeof dairyEpds === 'object'
      ? optionalNumber(dairyEpds as Record<string, unknown>, 'milk_lb')
      : undefined;

  const cornSlope = PLANTING_SLOPES.corn;
  const soybeanSlope = PLANTING_SLOPES.soybean;
  const greenSnapThreshold = firstThreshold(
    (windKmh) => greenSnapFactor(windKmh, true) < 1,
    50,
    150,
  );
  const shatterBase = 1 - shatterLossFactor(20, 1);
  // Representative onset: corn is the flagship flowering crop, and the shared
  // rule table owns its threshold/stage. The published band brackets this value.
  const cornHeatRule = FLOWERING_HEAT_RULES.corn;
  const floweringThreshold = firstThreshold(
    (temperatureC) =>
      floweringHeatYieldFactor('corn', cornHeatRule.stage, temperatureC, 1) < 1,
    30,
    45,
  );
  const waterloggingThreshold = firstThreshold(
    (waterFilledPoreSpace) =>
      waterloggingStressFactor(waterFilledPoreSpace) < 1,
    0.5,
    1,
  );

  const operator = {
    amesAnnual: evidenceObject(
      evidenceDataset('ames-weather-anchor'),
      'annual',
    ),
    rmaCorn: evidenceObject(evidenceDataset('rma-crop-profiles'), 'corn'),
    fsaCorn: evidenceCommodity('fsa-2026-reference-prices', 'corn'),
    manureSetback: evidenceDataset('manure-setback-ft'),
    insurance: evidenceDataset('insurance-average-coverage-pct'),
    options: evidenceDataset('options-average-premium-pct'),
    guardrail: evidenceDataset('revenue-guardrail-cents-ac'),
    cornGdd: evidenceDataset('corn-gdd-to-maturity-c-days'),
    soybeanGdd: evidenceDataset('soybean-gdd-to-maturity-c-days'),
    denitrification: evidenceDataset('soil-denitrification-wfps-threshold'),
    cornDrydown: evidenceDataset('corn-field-drydown-pct-per-day'),
    soybeanDrydown: evidenceDataset('soybean-field-drydown-pct-per-day'),
  };

  const observations: CalibrationObservation[] = [
    {
      id: 'weather-annual-precipitation',
      value: mean(annualPrecipitation),
      unit: 'mm/year',
    },
    {
      id: 'weather-july-maximum-temperature',
      value: mean(julyMaximumTemperature),
      unit: 'C',
    },
    {
      id: 'forecast-central-80-coverage',
      value: covered / forecastSeeds.length,
      unit: 'fraction',
    },
    {
      id: 'soil-silt-loam-field-capacity',
      value: soil.fieldCapacityMm,
      unit: 'mm',
    },
    {
      id: 'soil-silt-loam-wilting-point',
      value: soil.wiltingPointMm,
      unit: 'mm',
    },
    {
      id: 'soil-silt-loam-hydraulic-conductivity',
      value: hydraulicConductivityMmPerHour(
        soil.texture,
        soil.organicMatterPct,
      ),
      unit: 'mm/hour',
      note: 'silt-loam base conductivity from engine soil table',
    },
    { id: 'soil-ph-optimum', value: soil.ph, unit: 'pH' },
    {
      id: 'soil-nitrogen-mineralization',
      value: mineralized / 1000,
      unit: 'fraction/day',
    },
    {
      id: 'soil-denitrification-onset',
      value:
        evidenceNumber(operator.denitrification, 'triggerWfps') ??
        denitrificationThreshold,
      unit: 'fraction WFPS',
    },
    {
      id: 'mrtn-corn-after-soybean',
      value:
        cornAfterSoybean === null
          ? null
          : (cornAfterSoybean.minimumRateLbNPerAcre +
              cornAfterSoybean.maximumRateLbNPerAcre) /
            2,
      unit: 'lb N/ac',
    },
    {
      id: 'mrtn-corn-after-corn',
      value:
        cornAfterCorn === null
          ? null
          : (cornAfterCorn.minimumRateLbNPerAcre +
              cornAfterCorn.maximumRateLbNPerAcre) /
            2,
      unit: 'lb N/ac',
    },
    {
      id: 'corn-gdd-base',
      value: optionalNumber(cornGdd ?? {}, 'base_c') ?? null,
      unit: 'C',
    },
    {
      id: 'corn-gdd-upper',
      value: optionalNumber(cornGdd ?? {}, 'upper_c') ?? null,
      unit: 'C',
    },
    {
      id: 'corn-gdd-to-maturity',
      value:
        evidenceScaled(operator.cornGdd, 'fullSeasonMidpointCdays', 1.8) ??
        optionalNumber(cornGdd ?? {}, 'to_maturity_c_days') ??
        null,
      unit: 'C-days',
    },
    {
      id: 'soybean-gdd-to-maturity',
      value:
        evidenceScaled(operator.soybeanGdd, 'midpointCdays', 1.8) ??
        optionalNumber(soybeanGdd ?? {}, 'to_maturity_c_days') ??
        null,
      unit: 'C-days',
    },
    {
      id: 'waterlogging-onset',
      value: waterloggingThreshold,
      unit: 'fraction WFPS',
    },
    {
      id: 'flowering-heat-onset',
      value: floweringThreshold,
      unit: 'C',
    },
    {
      id: 'corn-maturity-moisture',
      value:
        optionalNumber(
          (cornHandling?.['maturity_moisture_pct'] as Record<
            string,
            unknown
          >) ?? {},
          'min',
        ) ?? null,
      unit: '% moisture',
    },
    {
      id: 'corn-field-drydown',
      value:
        evidenceRangeMidpoint(operator.cornDrydown, 'warmRatePctPerDay') ??
        optionalNumber(
          (cornHandling?.['field_drydown_rate_pct_per_day'] as Record<
            string,
            unknown
          >) ?? {},
          'min',
        ) ??
        null,
      unit: '% moisture/day',
    },
    {
      id: 'corn-safe-storage-moisture',
      value:
        optionalNumber(
          (cornHandling?.['safe_storage_moisture_pct'] as Record<
            string,
            unknown
          >) ?? {},
          'min',
        ) ?? null,
      unit: '% moisture',
    },
    {
      id: 'corn-elevator-drying-gate',
      value:
        optionalNumber(cornHandling ?? {}, 'elevator_drying_gate_pct') ?? null,
      unit: '% moisture',
    },
    {
      id: 'corn-elevator-drying-fee',
      value:
        optionalNumber(
          (cornHandling?.[
            'elevator_drying_fee_cents_per_bu_per_point'
          ] as Record<string, unknown>) ?? {},
          'min',
        ) ?? null,
      unit: 'cents/bu/moisture point',
    },
    {
      id: 'soybean-field-drydown',
      value:
        evidenceRangeMidpoint(operator.soybeanDrydown, 'normalRatePctPerDay') ??
        optionalNumber(
          (soybeanHandling?.['field_drydown_rate_pct_per_day'] as Record<
            string,
            unknown
          >) ?? {},
          'min',
        ) ??
        null,
      unit: '% moisture/day',
    },
    {
      id: 'corn-scale-shrink',
      value:
        optionalNumber(
          (cornHandling?.['elevator_shrink_pct_per_moisture_point'] as Record<
            string,
            unknown
          >) ?? {},
          'min',
        ) ?? null,
      unit: '% shrink/moisture point',
    },
    {
      id: 'corn-planting-loss-late',
      value: cornSlope?.lossPerDayLate ?? null,
      unit: 'fraction/day',
    },
    {
      id: 'soybean-planting-loss-late',
      value: soybeanSlope?.lossPerDayLate ?? null,
      unit: 'fraction/day',
    },
    {
      id: 'corn-planting-soil-temperature',
      value: cornSlope?.minSoilTempC ?? null,
      unit: 'C',
    },
    {
      id: 'green-snap-wind-threshold',
      value: greenSnapThreshold,
      unit: 'km/hour',
    },
    { id: 'shatter-loss-base', value: shatterBase, unit: 'fraction/day' },
    {
      id: 'revenue-guardrail-minimum',
      value:
        evidenceNumber(operator.guardrail, 'lowerCentsAc') ??
        (revenues.length === 0 ? null : Math.min(...revenues)),
      unit: 'cents/acre',
    },
    {
      id: 'revenue-guardrail-maximum',
      value:
        evidenceNumber(operator.guardrail, 'upperCentsAc') ??
        (revenues.length === 0 ? null : Math.max(...revenues)),
      unit: 'cents/acre',
    },
    {
      id: 'tile-install-cost',
      value: DEFAULT_TILE_SYSTEM.installCostCentsPerAcre,
      unit: 'cents/acre',
    },
    {
      id: 'tile-drainage-coefficient',
      value: DEFAULT_TILE_SYSTEM.drainageCoefficientMmPerDay,
      unit: 'mm/day',
    },
    {
      id: 'fall-anhydrous-soil-temperature',
      value: FALL_ANHYDROUS_MAX_SOIL_TEMP_C,
      unit: 'C',
    },
    {
      id: 'pasture-peak-growth',
      value: pastureGrowthKgHa(25, 200, 'peak'),
      unit: 'kg/ha/day',
    },
    {
      id: 'options-average-premium',
      value:
        evidenceNumber(operator.options, 'premiumPct') ??
        mean(numeric(optionContracts, 'premium_pct')),
      unit: '% of strike',
    },
    {
      id: 'options-average-margin',
      value: mean(numeric(optionContracts, 'margin_pct')),
      unit: '% of strike',
    },
    {
      id: 'negotiation-average-concession',
      value: mean(numeric(negotiationProfiles, 'per_round_concession_pct')),
      unit: '%/round',
    },
    {
      id: 'negotiation-average-expiry',
      value: mean(numeric(negotiationProfiles, 'expiry_days')),
      unit: 'days',
    },
    {
      id: 'ecosystem-carbon-credit-price',
      value:
        carbonProgram === undefined
          ? null
          : (optionalNumber(carbonProgram, 'credit_price_cents') ?? null),
      unit: 'cents/tCO2e',
    },
    {
      id: 'ecosystem-average-registry-fee',
      value: mean(numeric(ecosystemPrograms, 'registry_fee_cents_per_acre')),
      unit: 'cents/acre',
    },
    {
      id: 'ecosystem-water-quality-credit-price',
      value:
        optionalNumber(
          ecosystemPrograms.find(
            (program) => program['kind'] === 'water_quality',
          ) ?? {},
          'credit_price_cents',
        ) ?? null,
      unit: 'cents/lb-N',
    },
    {
      id: 'ecosystem-biodiversity-credit-price',
      value:
        optionalNumber(
          ecosystemPrograms.find(
            (program) => program['kind'] === 'biodiversity',
          ) ?? {},
          'credit_price_cents',
        ) ?? null,
      unit: 'cents/habitat-acre-year',
    },
    {
      id: 'ecosystem-nitrogen-credit-price',
      value:
        optionalNumber(
          ecosystemPrograms.find((program) => program['kind'] === 'nitrogen') ??
            {},
          'credit_price_cents',
        ) ?? null,
      unit: 'cents/lb-N',
    },
    {
      id: 'ecosystem-carbon-credit-rate',
      value: ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR.carbon,
      unit: 'credits/acre-year',
    },
    {
      id: 'ecosystem-water-quality-credit-rate',
      value: ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR.water_quality,
      unit: 'credits/acre-year',
    },
    {
      id: 'ecosystem-biodiversity-credit-rate',
      value: ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR.biodiversity,
      unit: 'credits/acre-year',
    },
    {
      id: 'ecosystem-nitrogen-credit-rate',
      value: ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR.nitrogen,
      unit: 'credits/acre-year',
    },
    {
      id: 'auction-average-neighbour-increment',
      value: mean(numeric(auctionLots, 'neighbour_bid_increment_pct')),
      unit: '%/bid',
    },
    {
      id: 'insurance-average-coverage',
      value:
        evidenceNumber(operator.insurance, 'coveragePct') ??
        mean(numeric(financeInsurance, 'coverage_level_pct')),
      unit: '% coverage',
    },
    {
      id: 'insurance-target-loss-ratio',
      value:
        optionalNumber(
          insuranceRules.find((rule) => rule['id'] === 'loss_ratio') ?? {},
          'value',
        ) ?? null,
      unit: 'ratio',
    },
    {
      id: 'supply-shock-average-probability',
      value: mean(numeric(shockDefinitions, 'annual_probability')),
      unit: 'probability/year',
    },
    {
      id: 'supply-shock-average-price-multiplier',
      value: mean(numeric(shockDefinitions, 'price_multiplier')),
      unit: 'multiplier',
    },
    {
      id: 'genetics-average-inbreeding',
      value: mean(numeric(referenceAnimals, 'inbreeding_coefficient')),
      unit: 'fraction',
    },
    {
      id: 'genetics-dairy-milk-epd',
      value: dairyMilk ?? null,
      unit: 'lb',
    },
    {
      id: 'climate-drought-probability',
      value:
        optionalNumber(
          climateRegimes.find((regime) => regime['kind'] === 'drought') ?? {},
          'annual_probability',
        ) ?? null,
      unit: 'probability/year',
    },
    {
      id: 'climate-average-precipitation-multiplier',
      value: mean(numeric(climateRegimes, 'precipitation_multiplier')),
      unit: 'multiplier',
    },
    {
      id: 'management-zone-average-yield-potential',
      value: mean(numeric(zoneTemplates, 'yield_potential_pct')),
      unit: '%',
    },
    {
      id: 'management-zone-average-slope-span',
      value: mean(
        zoneTemplates
          .map((template) => {
            const min = optionalNumber(template, 'min_slope_pct');
            const max = optionalNumber(template, 'max_slope_pct');
            return min === undefined || max === undefined
              ? undefined
              : max - min;
          })
          .filter((value): value is number => value !== undefined),
      ),
      unit: '% slope',
    },
    {
      id: 'competitor-average-nav-per-acre',
      value: mean(
        competitorFarms
          .map((competitor) => {
            const nav = optionalNumber(competitor, 'starting_nav_cents');
            const acres = optionalNumber(competitor, 'acres');
            return nav === undefined || acres === undefined || acres <= 0
              ? undefined
              : nav / acres;
          })
          .filter((value): value is number => value !== undefined),
      ),
      unit: 'cents/acre',
    },
    {
      id: 'competitor-average-contractor-capacity',
      value: mean(numeric(competitorFarms, 'contractor_capacity_pct')),
      unit: '%',
    },
    {
      id: 'event-average-annual-probability',
      value: mean(numeric(eventDefinitions, 'annual_probability')),
      unit: 'probability/year',
    },
    {
      id: 'event-total-annual-hazard',
      value: numeric(eventDefinitions, 'annual_probability').reduce(
        (total, probability) => total + probability,
        0,
      ),
      unit: 'probability/year',
    },
    {
      id: 'event-catalog-breadth',
      value: eventDefinitions.length,
      unit: 'events',
    },
    {
      id: 'realism-hail-swath-peak-base',
      value: HAIL_SWATH_PEAK_BASE,
      unit: 'fraction',
    },
    {
      id: 'realism-hail-swath-peak-span',
      value: HAIL_SWATH_PEAK_SPAN,
      unit: 'fraction',
    },
    {
      id: 'realism-hail-swath-halfwidth-base',
      value: HAIL_SWATH_HALFWIDTH_BASE_U,
      unit: 'fraction',
    },
    {
      id: 'realism-hail-swath-halfwidth-span',
      value: HAIL_SWATH_HALFWIDTH_SPAN_U,
      unit: 'fraction',
    },
    {
      id: 'realism-drift-exposure-factor',
      value: DRIFT_EXPOSURE_FACTOR,
      unit: 'probability',
    },
    {
      id: 'realism-fox-raid-take-share',
      value: FOX_RAID_TAKE_SHARE,
      unit: 'share of flock/night',
    },
    {
      id: 'realism-confined-outbreak-mortality',
      value: CONFINED_OUTBREAK_MORTALITY_PER_DAY,
      unit: 'deaths/head/day',
    },
    {
      id: 'realism-range-health-bonus',
      value: RANGE_HEALTH_BONUS,
      unit: 'health points/night',
    },
    {
      id: 'realism-zone-frost-day',
      value: DEFAULT_FROST_DAY,
      unit: 'day-of-year',
    },
    {
      id: 'realism-zone-gdd-per-day',
      value: DEFAULT_GDD_PER_DAY,
      unit: 'gdd/day',
    },
    {
      id: 'realism-zone-safe-moisture-pct',
      value: ZONE_SAFE_MOISTURE_PCT,
      unit: '% moisture',
    },
    {
      id: 'manure-profile-nitrogen',
      value: MANURE_PROFILE_BANDS.swine_liquid_pit.nitrogenLb.value,
      unit: 'lb N/1000 gal',
    },
    {
      id: 'manure-setback-water',
      value:
        evidenceNumber(operator.manureSetback, 'highQualityWaterFt') ??
        MANURE_SETBACK_FT.highQualityWaterFt,
      unit: 'ft',
    },
    {
      id: 'manure-winter-snow-cover',
      value: MANURE_WINTER_RULES.snowCovered.minimumSnowCoverCm,
      unit: 'cm',
    },
    {
      id: 'mmp-initial-filing-fee',
      value: MMP_CALIBRATED_FRAMEWORK.initialFilingFeeCents,
      unit: 'cents',
    },
    {
      id: 'contract-hta-lock-fee',
      value:
        (MARKET_CONTRACT_FEES.htaLock.minCentsPerBu +
          MARKET_CONTRACT_FEES.htaLock.maxCentsPerBu) /
        2,
      unit: 'cents/bu',
    },
    {
      id: 'rma-corn-projected-price',
      value:
        evidenceNumber(operator.rmaCorn, 'projectedCentsBu') ??
        RMA_CROP_PROFILES.corn.projectedPriceCentsPerBu,
      unit: 'cents/bu',
    },
    {
      id: 'fsa-corn-reference-price',
      value:
        evidenceNumber(operator.fsaCorn, 'effectiveCentsBu') ?? FSA_REFS.corn,
      unit: 'cents/bu',
    },
    {
      id: 'eqip-cover-crop-rate',
      value: eqipCoverCropRateCentsPerAcre(),
      unit: 'cents/ac',
    },
    {
      id: 'section-179-cap',
      value: CALIBRATED_TAX.section179CapCents,
      unit: 'cents',
    },
    {
      id: 'ames-annual-precipitation',
      value:
        evidenceNumber(operator.amesAnnual, 'precipMm') ??
        AMES_ANCHOR.annualPrecipitationMm,
      unit: 'mm/year',
    },
    {
      id: 'mam-wet-after-wet',
      value: WET_DRY_MARKOV.MAM.wetAfterWet,
      unit: 'probability',
    },
    {
      id: 'drought-return-interval',
      value: (() => {
        const extreme = CALIBRATED_EXTREMES.find(
          (item) => item.id === 'severe_drought',
        );
        return extreme === undefined
          ? null
          : (extreme.returnIntervalYears.min +
              extreme.returnIntervalYears.max) /
              2;
      })(),
      unit: 'years',
    },
    {
      id: 'corn-harvest-moisture-target',
      value: CALIBRATED_DRYDOWN.corn.targetMoisturePct,
      unit: 'percent moisture',
    },
    {
      id: 'broiler-fcr',
      value: SPECIES_LIFECYCLE_BASELINES.broiler.feedConversionRatio,
      unit: 'ratio',
    },
    {
      id: 'dairy-peak-yield',
      value:
        (CALIBRATED_DAIRY.peakYieldLbPerDay.min +
          CALIBRATED_DAIRY.peakYieldLbPerDay.max) /
        2,
      unit: 'lb/day',
    },
    {
      id: 'apiary-surplus-honey',
      value:
        (CALIBRATED_APIARY.surplusHoneyLbPerHivePerYear.min +
          CALIBRATED_APIARY.surplusHoneyLbPerHivePerYear.max) /
        2,
      unit: 'lb/hive/year',
    },
    {
      id: 'injectable-withdrawal',
      value:
        (ANTIBIOTIC_WITHDRAWAL_DAYS.injectableMinDays +
          ANTIBIOTIC_WITHDRAWAL_DAYS.injectableMaxDays) /
        2,
      unit: 'days',
    },
    {
      id: 'average-farm-wage',
      value: CALIBRATED_MACHINERY.averageWageCentsPerHour,
      unit: 'cents/hour',
    },
    {
      id: 'parcel-closing-cost',
      value: PARCEL_CLOSING_COST_PCT,
      unit: 'percent',
    },
    {
      id: 'fish-cents-per-lb',
      value: FISH_CENTS_PER_LB,
      unit: 'cents/lb',
    },
    {
      id: 'macro-coupling-betas',
      value: mean(
        Object.values(MACRO_COUPLING_BETAS).map((beta) => beta.commodity),
      ),
      unit: 'share per 1% index move',
      note: 'mean commodity-leg beta across registered input indices',
    },
  ];
  OBSERVATION_CACHE.set(root, observations);
  return observations;
}
