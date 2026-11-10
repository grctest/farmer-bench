/** Checks catalog-implied crop revenue against interim guardrail bands. */

import type { CropCatalog } from '../catalog/schemas.ts';
import {
  findSource,
  SOURCE_REGISTER,
  type SourceConfidence,
  type SourceRecord,
} from '../catalog/source-register.ts';

export type {
  CalibrationSourceCoverage,
  CalibrationSourceExclusion,
} from './calibration-coverage.ts';
export {
  assertCalibrationSourceCoverage,
  CALIBRATION_SOURCE_EXCLUSIONS,
  summarizeCalibrationSourceCoverage,
} from './calibration-coverage.ts';

export interface CropRevenue {
  readonly cropId: string;
  readonly revenueCentsPerAcre: number | null;
  readonly compatible: boolean;
  readonly note: string;
}

export interface CalibrationRecord extends CropRevenue {
  readonly withinBand: boolean;
  readonly disposition: 'pass' | 'documented' | 'incompatible-units';
}

/**
 * Interim revenue guardrails in cents per acre. These are broad sanity
 * bounds, explicitly not USDA calibration: any crop outside them is
 * documented for review rather than silently accepted.
 */
export const REVENUE_GUARDRAIL = {
  minCentsPerAcre: 2_500,
  maxCentsPerAcre: 1_000_000,
  basis: 'provisional-interim',
} as const;

/** Catalog-implied gross revenue per acre from ceiling times base price. */
export function catalogCropRevenueCents(crop: {
  readonly id: string;
  readonly yield_ceiling: {
    readonly quantity: number;
    readonly unit: string;
  } | null;
  readonly base_price: {
    readonly amount_cents: number;
    readonly unit: string;
  } | null;
}): CropRevenue {
  if (crop.yield_ceiling === null || crop.base_price === null) {
    return {
      cropId: crop.id,
      revenueCentsPerAcre: null,
      compatible: false,
      note: 'crop is missing a yield ceiling or base price',
    };
  }
  const ceilingPerUnit = crop.yield_ceiling.unit.endsWith('/ac')
    ? crop.yield_ceiling.unit.slice(0, -3)
    : null;
  if (ceilingPerUnit === null || ceilingPerUnit !== crop.base_price.unit) {
    return {
      cropId: crop.id,
      revenueCentsPerAcre: null,
      compatible: false,
      note: `incompatible ceiling ${crop.yield_ceiling.unit} and price ${crop.base_price.unit}`,
    };
  }
  return {
    cropId: crop.id,
    revenueCentsPerAcre: Math.round(
      crop.yield_ceiling.quantity * crop.base_price.amount_cents,
    ),
    compatible: true,
    note: 'ceiling quantity times base price',
  };
}

/** Calibrates every catalog crop, documenting out-of-band crops for review. */
export function calibrateCatalogRevenue(
  catalog: CropCatalog,
): readonly CalibrationRecord[] {
  return catalog.crops.map((crop) => {
    const revenue = catalogCropRevenueCents(crop);
    if (!revenue.compatible || revenue.revenueCentsPerAcre === null) {
      return {
        ...revenue,
        withinBand: false,
        disposition: 'incompatible-units' as const,
      };
    }
    const withinBand =
      revenue.revenueCentsPerAcre >= REVENUE_GUARDRAIL.minCentsPerAcre &&
      revenue.revenueCentsPerAcre <= REVENUE_GUARDRAIL.maxCentsPerAcre;
    return {
      ...revenue,
      withinBand,
      disposition: withinBand ? ('pass' as const) : ('documented' as const),
    };
  });
}

/** Summarizes calibration with pass/documented counts for sign-off. */
export function summarizeCalibration(records: readonly CalibrationRecord[]): {
  readonly pass: number;
  readonly documented: number;
  readonly incompatible: number;
  readonly deviations: readonly string[];
} {
  return {
    pass: records.filter((record) => record.disposition === 'pass').length,
    documented: records.filter((record) => record.disposition === 'documented')
      .length,
    incompatible: records.filter(
      (record) => record.disposition === 'incompatible-units',
    ).length,
    deviations: records
      .filter((record) => record.disposition !== 'pass')
      .map((record) => `${record.cropId}: ${record.note}`),
  };
}

/** Domains that need explicit acceptance bands before publication. */
export type CalibrationDomain =
  | 'weather'
  | 'soil_nutrients'
  | 'phenology'
  | 'stress'
  | 'harvest_drydown'
  | 'timing_curves'
  | 'recommendations'
  | 'options'
  | 'negotiation'
  | 'ecosystem_markets'
  | 'supply_shocks'
  | 'genetics'
  | 'climate'
  | 'management_zones'
  | 'competitors'
  | 'events'
  | 'finance';

/** B2 pass-2 domains added after the options/markets/events wave landed. */
export const B2_CALIBRATION_DOMAINS: readonly CalibrationDomain[] = [
  'options',
  'negotiation',
  'ecosystem_markets',
  'supply_shocks',
  'genetics',
  'climate',
  'management_zones',
  'competitors',
  'events',
];

/** D2 finance calibration domains added after the markets/land wiring landed. */
export const D2_CALIBRATION_DOMAINS: readonly CalibrationDomain[] = ['finance'];

/** A published or packet-derived numeric band for one source-bound value. */
export interface CalibrationBand {
  /** Stable band identifier used by evidence files and reports. */
  readonly id: string;
  /** Source-register constant this band validates. */
  readonly sourceId: string;
  readonly domain: CalibrationDomain;
  readonly unit: string;
  readonly min: number;
  readonly max: number;
  readonly tolerancePct: number;
  readonly testId: string;
  readonly confidence: SourceConfidence;
  readonly basis: string;
}

/** One observed value checked against a calibration band. */
export interface CalibrationObservation {
  readonly id: string;
  readonly value: number | null;
  readonly unit: string;
  readonly note?: string;
}

export type CalibrationBandDisposition =
  | 'pass'
  | 'documented'
  | 'incompatible-units'
  | 'missing-observation';

export interface CalibrationBandResult {
  readonly id: string;
  readonly sourceId: string;
  readonly domain: CalibrationDomain;
  readonly testId: string;
  readonly observed: number | null;
  readonly unit: string;
  readonly min: number;
  readonly max: number;
  readonly tolerancePct: number;
  readonly withinBand: boolean;
  readonly deviationPct: number | null;
  readonly disposition: CalibrationBandDisposition;
  readonly basis: string;
}

export interface CalibrationAcceptanceSummary {
  readonly total: number;
  readonly pass: number;
  readonly documented: number;
  readonly incompatible: number;
  readonly missing: number;
  readonly byDomain: Readonly<Record<CalibrationDomain, number>>;
}

export interface CalibrationAcceptanceGate {
  readonly ok: boolean;
  readonly status: 'pass' | 'documented' | 'blocked';
  readonly reason: string;
  readonly blockers: readonly string[];
}

/** Acceptance bands for every calibration domain named by the release plan. */
export const CALIBRATION_BANDS: readonly CalibrationBand[] = [
  {
    id: 'weather-annual-precipitation',
    sourceId: 'weather-annual-precipitation-mm',
    domain: 'weather',
    unit: 'mm/year',
    min: 700,
    max: 900,
    tolerancePct: 15,
    testId: 'weather-annual-precipitation-band',
    confidence: 'low',
    basis: 'Central Iowa normal annual precipitation around 805 mm.',
  },
  {
    id: 'weather-july-maximum-temperature',
    sourceId: 'weather-july-max-temp-c',
    domain: 'weather',
    unit: 'C',
    min: 28,
    max: 32,
    tolerancePct: 10,
    testId: 'weather-monthly-means-band',
    confidence: 'low',
    basis: 'July normal maximum temperature near 30 C.',
  },
  {
    id: 'forecast-central-80-coverage',
    sourceId: 'forecast-central-80-coverage',
    domain: 'weather',
    unit: 'fraction',
    min: 0.77,
    max: 0.85,
    tolerancePct: 10,
    testId: 'weather-forecast-calibration-band',
    confidence: 'low',
    basis: 'Stated central 80% interval should cover about 80% of outcomes.',
  },
  {
    id: 'soil-silt-loam-field-capacity',
    sourceId: 'soil-silt-loam-field-capacity-mm',
    domain: 'soil_nutrients',
    unit: 'mm',
    min: 180,
    max: 220,
    tolerancePct: 15,
    testId: 'soil-hydraulic-band',
    confidence: 'low',
    basis: 'Silt-loam topsoil field capacity.',
  },
  {
    id: 'soil-silt-loam-wilting-point',
    sourceId: 'soil-silt-loam-wilting-point-mm',
    domain: 'soil_nutrients',
    unit: 'mm',
    min: 70,
    max: 90,
    tolerancePct: 15,
    testId: 'soil-hydraulic-band',
    confidence: 'low',
    basis: 'Silt-loam topsoil wilting point.',
  },
  {
    id: 'soil-silt-loam-hydraulic-conductivity',
    sourceId: 'soil-silt-loam-hydraulic-conductivity-mm-hr',
    domain: 'soil_nutrients',
    unit: 'mm/hour',
    min: 10,
    max: 20,
    tolerancePct: 20,
    testId: 'soil-hydraulic-band',
    confidence: 'low',
    basis: 'Saturated hydraulic conductivity for silt loam.',
  },
  {
    id: 'soil-ph-optimum',
    sourceId: 'soil-ph-optimum',
    domain: 'soil_nutrients',
    unit: 'pH',
    min: 6,
    max: 7,
    tolerancePct: 10,
    testId: 'soil-ph-band',
    confidence: 'low',
    basis: 'Corn and soybean pH sufficiency band.',
  },
  {
    id: 'soil-nitrogen-mineralization',
    sourceId: 'soil-n-mineralization-per-day',
    domain: 'soil_nutrients',
    unit: 'fraction/day',
    min: 0.004,
    max: 0.006,
    tolerancePct: 25,
    testId: 'soil-nitrogen-process-band',
    confidence: 'low',
    basis: 'Daily active organic-N mineralization at 20 C.',
  },
  {
    id: 'soil-denitrification-onset',
    sourceId: 'soil-denitrification-wfps-threshold',
    domain: 'soil_nutrients',
    unit: 'fraction WFPS',
    min: 0.8,
    max: 0.9,
    tolerancePct: 15,
    testId: 'soil-nitrogen-process-band',
    confidence: 'low',
    basis: 'Packet near-saturation denitrification trigger.',
  },
  {
    id: 'mrtn-corn-after-soybean',
    sourceId: 'corn-mrtn-band-soybean-previous',
    domain: 'recommendations',
    unit: 'lb N/ac',
    min: 140,
    max: 155,
    tolerancePct: 15,
    testId: 'nutrient-recommendation-band',
    confidence: 'low',
    basis: 'Corn-after-soybean maximum-return-to-N band.',
  },
  {
    id: 'mrtn-corn-after-corn',
    sourceId: 'corn-mrtn-band-corn-previous',
    domain: 'recommendations',
    unit: 'lb N/ac',
    min: 190,
    max: 210,
    tolerancePct: 15,
    testId: 'nutrient-recommendation-band',
    confidence: 'low',
    basis: 'Corn-after-corn maximum-return-to-N band.',
  },
  {
    id: 'corn-gdd-base',
    sourceId: 'corn-gdd-base-c',
    domain: 'phenology',
    unit: 'C',
    min: 9.5,
    max: 10.5,
    tolerancePct: 5,
    testId: 'phenology-gdd-band',
    confidence: 'low',
    basis: 'Corn base temperature for degree-day accumulation.',
  },
  {
    id: 'corn-gdd-upper',
    sourceId: 'corn-gdd-upper-c',
    domain: 'phenology',
    unit: 'C',
    min: 29.5,
    max: 30.5,
    tolerancePct: 5,
    testId: 'phenology-gdd-band',
    confidence: 'low',
    basis: 'Corn upper temperature cap for degree-day accumulation.',
  },
  {
    id: 'corn-gdd-to-maturity',
    sourceId: 'corn-gdd-to-maturity-c-days',
    domain: 'phenology',
    unit: 'C-days',
    min: 2450,
    max: 2700,
    tolerancePct: 15,
    testId: 'phenology-maturity-band',
    confidence: 'low',
    basis: 'Packet full-season corn maturity range.',
  },
  {
    id: 'soybean-gdd-to-maturity',
    sourceId: 'soybean-gdd-to-maturity-c-days',
    domain: 'phenology',
    unit: 'C-days',
    min: 2200,
    max: 2500,
    tolerancePct: 15,
    testId: 'phenology-maturity-band',
    confidence: 'low',
    basis: 'Packet soybean maturity group range.',
  },
  {
    id: 'waterlogging-onset',
    sourceId: 'waterlogging-wfps-threshold',
    domain: 'stress',
    unit: 'fraction WFPS',
    min: 0.8,
    max: 0.9,
    tolerancePct: 10,
    testId: 'stress-threshold-band',
    confidence: 'low',
    basis: 'Crop waterlogging stress onset.',
  },
  {
    id: 'flowering-heat-onset',
    sourceId: 'flowering-heat-threshold-c',
    domain: 'stress',
    unit: 'C',
    min: 33,
    max: 37,
    tolerancePct: 10,
    testId: 'stress-threshold-band',
    confidence: 'low',
    basis: 'Flowering heat-blast onset temperature.',
  },
  {
    id: 'corn-maturity-moisture',
    sourceId: 'corn-maturity-moisture-pct',
    domain: 'harvest_drydown',
    unit: '% moisture',
    min: 30,
    max: 35,
    tolerancePct: 15,
    testId: 'harvest-drydown-band',
    confidence: 'low',
    basis: 'Corn moisture at physiological maturity.',
  },
  {
    id: 'corn-field-drydown',
    sourceId: 'corn-field-drydown-pct-per-day',
    domain: 'harvest_drydown',
    unit: '% moisture/day',
    min: 0.5,
    max: 0.8,
    tolerancePct: 20,
    testId: 'harvest-drydown-band',
    confidence: 'low',
    basis: 'Corn field drydown in early October.',
  },
  {
    id: 'corn-safe-storage-moisture',
    sourceId: 'corn-safe-storage-moisture-pct',
    domain: 'harvest_drydown',
    unit: '% moisture',
    min: 13,
    max: 15,
    tolerancePct: 10,
    testId: 'harvest-drydown-band',
    confidence: 'low',
    basis: 'Corn safe-storage moisture range.',
  },
  {
    id: 'corn-elevator-drying-gate',
    sourceId: 'corn-elevator-drying-gate-pct',
    domain: 'harvest_drydown',
    unit: '% moisture',
    min: 14,
    max: 16,
    tolerancePct: 10,
    testId: 'harvest-drydown-band',
    confidence: 'low',
    basis: 'Central Iowa elevator drying gate.',
  },
  {
    id: 'corn-elevator-drying-fee',
    sourceId: 'corn-elevator-drying-fee-cents-bu-point',
    domain: 'harvest_drydown',
    unit: 'cents/bu/moisture point',
    min: 4,
    max: 8,
    tolerancePct: 25,
    testId: 'harvest-drydown-band',
    confidence: 'low',
    basis: 'Central Iowa elevator drying fee per moisture point.',
  },
  {
    id: 'soybean-field-drydown',
    sourceId: 'soybean-field-drydown-pct-per-day',
    domain: 'harvest_drydown',
    unit: '% moisture/day',
    min: 1,
    max: 1.5,
    tolerancePct: 20,
    testId: 'harvest-drydown-band',
    confidence: 'low',
    basis: 'Soybean field drydown in dry weather.',
  },
  {
    id: 'corn-scale-shrink',
    sourceId: 'corn-scale-shrink-pct-per-point',
    domain: 'harvest_drydown',
    unit: '% shrink/moisture point',
    min: 1.2,
    max: 1.5,
    tolerancePct: 15,
    testId: 'harvest-drydown-band',
    confidence: 'low',
    basis: 'Central Iowa elevator moisture shrink.',
  },
  {
    id: 'corn-planting-loss-late',
    sourceId: 'corn-planting-loss-late-pct-per-day',
    domain: 'timing_curves',
    unit: 'fraction/day',
    min: 0.003,
    max: 0.01,
    tolerancePct: 25,
    testId: 'timing-curve-band',
    confidence: 'low',
    basis: 'Corn yield loss per day after the optimal planting window.',
  },
  {
    id: 'soybean-planting-loss-late',
    sourceId: 'soybean-planting-loss-late-pct-per-day',
    domain: 'timing_curves',
    unit: 'fraction/day',
    min: 0.003,
    max: 0.005,
    tolerancePct: 25,
    testId: 'timing-curve-band',
    confidence: 'low',
    basis: 'Soybean yield loss per day after mid-May.',
  },
  {
    id: 'corn-planting-soil-temperature',
    sourceId: 'corn-planting-soil-temp-c',
    domain: 'timing_curves',
    unit: 'C',
    min: 9,
    max: 11,
    tolerancePct: 10,
    testId: 'timing-curve-band',
    confidence: 'low',
    basis: 'Minimum 2-inch soil temperature for corn planting.',
  },
  {
    id: 'green-snap-wind-threshold',
    sourceId: 'green-snap-wind-threshold-kmh',
    domain: 'timing_curves',
    unit: 'km/hour',
    min: 80,
    max: 100,
    tolerancePct: 15,
    testId: 'timing-curve-band',
    confidence: 'low',
    basis: 'Wind onset for vegetative corn green snap.',
  },
  {
    id: 'shatter-loss-base',
    sourceId: 'shatter-loss-base-per-day',
    domain: 'timing_curves',
    unit: 'fraction/day',
    min: 0.003,
    max: 0.006,
    tolerancePct: 30,
    testId: 'timing-curve-band',
    confidence: 'low',
    basis: 'Delayed-harvest shatter loss at safe moisture.',
  },
  {
    id: 'revenue-guardrail-minimum',
    sourceId: 'revenue-guardrail-cents-ac',
    domain: 'recommendations',
    unit: 'cents/acre',
    min: REVENUE_GUARDRAIL.minCentsPerAcre,
    max: REVENUE_GUARDRAIL.maxCentsPerAcre,
    tolerancePct: 100,
    testId: 'recommendation-revenue-band',
    confidence: 'low',
    basis: 'Catalog gross-revenue lower sanity bound.',
  },
  {
    id: 'revenue-guardrail-maximum',
    sourceId: 'revenue-guardrail-cents-ac',
    domain: 'recommendations',
    unit: 'cents/acre',
    min: REVENUE_GUARDRAIL.minCentsPerAcre,
    max: REVENUE_GUARDRAIL.maxCentsPerAcre,
    tolerancePct: 100,
    testId: 'recommendation-revenue-band',
    confidence: 'low',
    basis: 'Catalog gross-revenue upper sanity bound.',
  },
  {
    id: 'tile-install-cost',
    sourceId: 'tile-install-cost-cents-per-acre',
    domain: 'soil_nutrients',
    unit: 'cents/acre',
    min: 80_000,
    max: 120_000,
    tolerancePct: 50,
    testId: 'tile-economics-band',
    confidence: 'low',
    basis: 'Published contractor tile-installation range in Plan 04.',
  },
  {
    id: 'tile-drainage-coefficient',
    sourceId: 'tile-drainage-coefficient-mm-day',
    domain: 'soil_nutrients',
    unit: 'mm/day',
    min: 8,
    max: 16,
    tolerancePct: 50,
    testId: 'tile-economics-band',
    confidence: 'low',
    basis: 'Provisional full-tile drainage coefficient.',
  },
  {
    id: 'fall-anhydrous-soil-temperature',
    sourceId: 'fall-anhydrous-max-soil-temp-c',
    domain: 'recommendations',
    unit: 'C',
    min: 9.5,
    max: 10.5,
    tolerancePct: 5,
    testId: 'nutrient-timing-band',
    confidence: 'low',
    basis: 'Fall anhydrous application soil-temperature ceiling.',
  },
  {
    id: 'pasture-peak-growth',
    sourceId: 'pasture-growth-kg-ha-day',
    domain: 'recommendations',
    unit: 'kg/ha/day',
    min: 30,
    max: 60,
    tolerancePct: 50,
    testId: 'pasture-growth-band',
    confidence: 'low',
    basis: 'Central Iowa pasture peak growth estimate.',
  },
  {
    id: 'options-average-premium',
    sourceId: 'options-average-premium-pct',
    domain: 'options',
    unit: '% of strike',
    min: 3,
    max: 6,
    tolerancePct: 50,
    testId: 'options-premium-band',
    confidence: 'low',
    basis: 'Average catalog option premium as a share of strike.',
  },
  {
    id: 'options-average-margin',
    sourceId: 'options-average-margin-pct',
    domain: 'options',
    unit: '% of strike',
    min: 10,
    max: 22,
    tolerancePct: 50,
    testId: 'options-margin-band',
    confidence: 'low',
    basis: 'Average short-option margin as a share of strike.',
  },
  {
    id: 'negotiation-average-concession',
    sourceId: 'negotiation-average-concession-pct',
    domain: 'negotiation',
    unit: '%/round',
    min: 0.25,
    max: 2.5,
    tolerancePct: 50,
    testId: 'negotiation-concession-band',
    confidence: 'low',
    basis: 'Average per-round concession across negotiation profiles.',
  },
  {
    id: 'negotiation-average-expiry',
    sourceId: 'negotiation-average-expiry-days',
    domain: 'negotiation',
    unit: 'days',
    min: 2,
    max: 21,
    tolerancePct: 50,
    testId: 'negotiation-expiry-band',
    confidence: 'low',
    basis: 'Average offer expiry across negotiation profiles.',
  },
  {
    id: 'ecosystem-carbon-credit-price',
    sourceId: 'ecosystem-carbon-credit-price-cents',
    domain: 'ecosystem_markets',
    unit: 'cents/tCO2e',
    min: 500,
    max: 3000,
    tolerancePct: 50,
    testId: 'ecosystem-credit-price-band',
    confidence: 'low',
    basis: 'Carbon programme credit price per tonne CO2e.',
  },
  {
    id: 'ecosystem-average-registry-fee',
    sourceId: 'ecosystem-average-registry-fee-cents-acre',
    domain: 'ecosystem_markets',
    unit: 'cents/acre',
    min: 100,
    max: 700,
    tolerancePct: 50,
    testId: 'ecosystem-registry-fee-band',
    confidence: 'low',
    basis: 'Average registry fee across ecosystem programmes.',
  },
  {
    id: 'supply-shock-average-probability',
    sourceId: 'supply-shock-average-annual-probability',
    domain: 'supply_shocks',
    unit: 'probability/year',
    min: 0.02,
    max: 0.12,
    tolerancePct: 50,
    testId: 'supply-shock-hazard-band',
    confidence: 'low',
    basis: 'Average annual hazard across supply-shock categories.',
  },
  {
    id: 'supply-shock-average-price-multiplier',
    sourceId: 'supply-shock-average-price-multiplier',
    domain: 'supply_shocks',
    unit: 'multiplier',
    min: 1.1,
    max: 1.6,
    tolerancePct: 50,
    testId: 'supply-shock-price-band',
    confidence: 'low',
    basis: 'Average active-shock price multiplier.',
  },
  {
    id: 'auction-average-neighbour-increment',
    sourceId: 'auction-average-neighbour-increment-pct',
    domain: 'finance',
    unit: '%/bid',
    min: 2,
    max: 6,
    tolerancePct: 50,
    testId: 'auction-increment-band',
    confidence: 'low',
    basis: 'Average neighbour bid increment across catalog auction lots.',
  },
  {
    id: 'insurance-average-coverage',
    sourceId: 'insurance-average-coverage-pct',
    domain: 'finance',
    unit: '% coverage',
    min: 60,
    max: 80,
    tolerancePct: 25,
    testId: 'insurance-coverage-band',
    confidence: 'low',
    basis: 'Average MPCI coverage level across catalog policies.',
  },
  {
    id: 'insurance-target-loss-ratio',
    sourceId: 'insurance-target-loss-ratio',
    domain: 'finance',
    unit: 'ratio',
    min: 0.75,
    max: 0.95,
    tolerancePct: 20,
    testId: 'insurance-loss-ratio-band',
    confidence: 'low',
    basis: 'Published crop-insurance target loss ratio.',
  },
  {
    id: 'genetics-average-inbreeding',
    sourceId: 'genetics-average-inbreeding-coefficient',
    domain: 'genetics',
    unit: 'fraction',
    min: 0.005,
    max: 0.05,
    tolerancePct: 50,
    testId: 'genetics-inbreeding-band',
    confidence: 'low',
    basis: 'Average reference-animal inbreeding coefficient.',
  },
  {
    id: 'genetics-dairy-milk-epd',
    sourceId: 'genetics-dairy-milk-epd-lb',
    domain: 'genetics',
    unit: 'lb',
    min: 500,
    max: 2000,
    tolerancePct: 50,
    testId: 'genetics-epd-band',
    confidence: 'low',
    basis: 'Reference dairy sire milk EPD.',
  },
  {
    id: 'climate-drought-probability',
    sourceId: 'climate-drought-annual-probability',
    domain: 'climate',
    unit: 'probability/year',
    min: 0.08,
    max: 0.15,
    tolerancePct: 25,
    testId: 'climate-regime-band',
    confidence: 'low',
    basis:
      'Drought regime probability anchored to the packet 1-in-10 return interval.',
  },
  {
    id: 'climate-average-precipitation-multiplier',
    sourceId: 'climate-average-precipitation-multiplier',
    domain: 'climate',
    unit: 'multiplier',
    min: 0.9,
    max: 1.2,
    tolerancePct: 50,
    testId: 'climate-regime-band',
    confidence: 'low',
    basis: 'Average precipitation multiplier across climate regimes.',
  },
  {
    id: 'management-zone-average-yield-potential',
    sourceId: 'management-zone-average-yield-potential-pct',
    domain: 'management_zones',
    unit: '%',
    min: 80,
    max: 110,
    tolerancePct: 25,
    testId: 'management-zone-band',
    confidence: 'low',
    basis: 'Average yield potential across management-zone templates.',
  },
  {
    id: 'management-zone-average-slope-span',
    sourceId: 'management-zone-average-slope-span-pct',
    domain: 'management_zones',
    unit: '% slope',
    min: 1,
    max: 8,
    tolerancePct: 50,
    testId: 'management-zone-band',
    confidence: 'low',
    basis: 'Average slope span covered by management-zone templates.',
  },
  {
    id: 'competitor-average-nav-per-acre',
    sourceId: 'competitor-average-starting-nav-cents-acre',
    domain: 'competitors',
    unit: 'cents/acre',
    min: 500_000,
    max: 1_000_000,
    tolerancePct: 25,
    testId: 'competitor-nav-band',
    confidence: 'low',
    basis: 'NPC starting NAV per acre against central-Iowa land values.',
  },
  {
    id: 'competitor-average-contractor-capacity',
    sourceId: 'competitor-average-contractor-capacity-pct',
    domain: 'competitors',
    unit: '%',
    min: 15,
    max: 55,
    tolerancePct: 50,
    testId: 'competitor-capacity-band',
    confidence: 'low',
    basis: 'Average NPC contractor-capacity share.',
  },
  {
    id: 'event-average-annual-probability',
    sourceId: 'event-average-annual-probability',
    domain: 'events',
    unit: 'probability/year',
    min: 0.04,
    max: 0.16,
    tolerancePct: 50,
    testId: 'event-hazard-band',
    confidence: 'low',
    basis: 'Average event probability across the event catalog.',
  },
  {
    id: 'event-total-annual-hazard',
    sourceId: 'event-total-annual-hazard',
    domain: 'events',
    unit: 'probability/year',
    min: 1.5,
    max: 3.5,
    tolerancePct: 50,
    testId: 'event-hazard-band',
    confidence: 'low',
    basis: 'Sum of independent annual event hazards.',
  },
  {
    id: 'event-catalog-breadth',
    sourceId: 'event-catalog-count',
    domain: 'events',
    unit: 'events',
    min: 20,
    max: 40,
    tolerancePct: 25,
    testId: 'event-breadth-band',
    confidence: 'low',
    basis: 'Catalog event-breadth count for the post-A-H wave.',
  },
];

/** Validates one band and its source binding. */
export function assertCalibrationBand(band: CalibrationBand): void {
  if (band.id.length === 0 || band.testId.length === 0) {
    throw new TypeError('calibration band needs an id and test id');
  }
  if (!Number.isFinite(band.min) || !Number.isFinite(band.max)) {
    throw new TypeError(`calibration band ${band.id} has non-finite bounds`);
  }
  if (band.min > band.max) {
    throw new TypeError(`calibration band ${band.id} has reversed bounds`);
  }
  if (!Number.isFinite(band.tolerancePct) || band.tolerancePct <= 0) {
    throw new TypeError(`calibration band ${band.id} needs a tolerance`);
  }
  if (band.unit.trim().length === 0) {
    throw new TypeError(`calibration band ${band.id} needs a unit`);
  }
  if (findSource(SOURCE_REGISTER, band.sourceId) === null) {
    throw new TypeError(
      `calibration band ${band.id} references unregistered source ${band.sourceId}`,
    );
  }
}

/** Validates all bands and requires at least one band in every domain. */
export function assertCalibrationBands(
  bands: readonly CalibrationBand[],
): void {
  const seen = new Set<string>();
  const domains = new Set<CalibrationDomain>();
  for (const band of bands) {
    assertCalibrationBand(band);
    if (seen.has(band.id)) {
      throw new TypeError(`calibration bands duplicate ${band.id}`);
    }
    seen.add(band.id);
    domains.add(band.domain);
  }
  const required: readonly CalibrationDomain[] = [
    'weather',
    'soil_nutrients',
    'phenology',
    'stress',
    'harvest_drydown',
    'timing_curves',
    'recommendations',
    ...B2_CALIBRATION_DOMAINS,
    ...D2_CALIBRATION_DOMAINS,
  ];
  const missing = required.filter((domain) => !domains.has(domain));
  if (missing.length > 0) {
    throw new TypeError(
      `calibration bands are missing domains: ${missing.join(', ')}`,
    );
  }
}

/** Evaluates one observation against its band without hiding unit mismatches. */
export function evaluateCalibrationBand(
  band: CalibrationBand,
  observation: CalibrationObservation | undefined,
): CalibrationBandResult {
  assertCalibrationBand(band);
  const base = {
    id: band.id,
    sourceId: band.sourceId,
    domain: band.domain,
    testId: band.testId,
    unit: band.unit,
    min: band.min,
    max: band.max,
    tolerancePct: band.tolerancePct,
    basis: band.basis,
  };
  if (observation === undefined || observation.value === null) {
    return {
      ...base,
      observed: observation?.value ?? null,
      withinBand: false,
      deviationPct: null,
      disposition: 'missing-observation',
    };
  }
  if (observation.unit !== band.unit) {
    return {
      ...base,
      observed: observation.value,
      withinBand: false,
      deviationPct: null,
      disposition: 'incompatible-units',
    };
  }
  const observed = observation.value;
  if (!Number.isFinite(observed)) {
    return {
      ...base,
      observed: null,
      withinBand: false,
      deviationPct: null,
      disposition: 'missing-observation',
    };
  }
  let deviationPct = 0;
  if (observed < band.min) {
    deviationPct = ((band.min - observed) / band.min) * 100;
  } else if (observed > band.max) {
    deviationPct = ((observed - band.max) / band.max) * 100;
  }
  const withinBand = observed >= band.min && observed <= band.max;
  return {
    ...base,
    observed,
    withinBand,
    deviationPct,
    disposition: withinBand ? 'pass' : 'documented',
  };
}

/** Evaluates every band, marking missing and mismatched observations explicitly. */
export function evaluateCalibrationBands(
  bands: readonly CalibrationBand[],
  observations: readonly CalibrationObservation[],
): readonly CalibrationBandResult[] {
  const byId = new Map(observations.map((item) => [item.id, item]));
  return bands.map((band) => evaluateCalibrationBand(band, byId.get(band.id)));
}

/** Summarizes band results by outcome and domain. */
export function summarizeCalibrationBands(
  results: readonly CalibrationBandResult[],
): CalibrationAcceptanceSummary {
  const byDomain: Record<CalibrationDomain, number> = {
    weather: 0,
    soil_nutrients: 0,
    phenology: 0,
    stress: 0,
    harvest_drydown: 0,
    timing_curves: 0,
    recommendations: 0,
    options: 0,
    negotiation: 0,
    ecosystem_markets: 0,
    supply_shocks: 0,
    genetics: 0,
    climate: 0,
    management_zones: 0,
    competitors: 0,
    events: 0,
    finance: 0,
  };
  for (const result of results) byDomain[result.domain] += 1;
  return {
    total: results.length,
    pass: results.filter((result) => result.disposition === 'pass').length,
    documented: results.filter((result) => result.disposition === 'documented')
      .length,
    incompatible: results.filter(
      (result) => result.disposition === 'incompatible-units',
    ).length,
    missing: results.filter(
      (result) => result.disposition === 'missing-observation',
    ).length,
    byDomain,
  };
}

/**
 * Fail-closed band gate. Unit mismatches and missing observations block; an
 * out-of-band value is allowed only as an explicitly documented deviation.
 */
export function calibrationAcceptanceGate(
  results: readonly CalibrationBandResult[],
): CalibrationAcceptanceGate {
  const blockers: string[] = [];
  for (const result of results) {
    if (result.disposition === 'missing-observation') {
      blockers.push(`${result.id}: missing observation`);
    } else if (result.disposition === 'incompatible-units') {
      blockers.push(`${result.id}: unit mismatch`);
    }
  }
  if (blockers.length > 0) {
    return {
      ok: false,
      status: 'blocked',
      reason: `${blockers.length} calibration band(s) lack usable evidence`,
      blockers,
    };
  }
  const documented = results.filter(
    (result) => result.disposition === 'documented',
  );
  return {
    ok: true,
    status: documented.length > 0 ? 'documented' : 'pass',
    reason:
      documented.length > 0
        ? `${documented.length} documented out-of-band deviation(s)`
        : 'all calibration observations are inside their bands',
    blockers: [],
  };
}

/**
 * B2-01 review decisions for the four baseline deviations. `accept` records an
 * explicit sign-off that keeps the engine value while retaining the source
 * band; `reject` keeps the deviation visible and fail-closed until mechanics or
 * the band changes. Every accepted deviation remains listed in the report.
 */
export type CalibrationDeviationDecision = 'accept' | 'reject';

export interface CalibrationDeviationReview {
  readonly bandId: string;
  readonly sourceId: string;
  readonly decision: CalibrationDeviationDecision;
  readonly rationale: string;
  readonly owner: string;
  readonly issue: string;
  /** Follow-up owner request when the review cannot be closed in this chunk. */
  readonly seamRequest?: string;
}

export const CALIBRATION_DEVIATION_REVIEWS: readonly CalibrationDeviationReview[] =
  [
    {
      bandId: 'corn-gdd-to-maturity',
      sourceId: 'corn-gdd-to-maturity-c-days',
      decision: 'accept',
      rationale:
        'The packet GDD table prints Celsius base/upper temperatures but an unlabelled maturity target. The 2450-2700 target equals about 1361-1500 C-days under the Fahrenheit convention; the catalog value of 1425 C-days is inside that range. Keep the engine value and treat the original band as a Fahrenheit-labelled packet row.',
      owner: 'agronomy',
      issue: 'M5-06',
    },
    {
      bandId: 'soybean-gdd-to-maturity',
      sourceId: 'soybean-gdd-to-maturity-c-days',
      decision: 'accept',
      rationale:
        'The packet soybean target of 2200-2500 converts to about 1222-1389 C-days. The catalog value of 1200 C-days is within the recorded tolerance of the converted lower bound, so the deviation is a unit-convention artifact rather than a separate value error.',
      owner: 'agronomy',
      issue: 'M5-06',
    },
    {
      bandId: 'soil-denitrification-onset',
      sourceId: 'soil-denitrification-wfps-threshold',
      decision: 'accept',
      rationale:
        'The packet near-saturation trigger of about 0.85 WFPS is an upper-bound loss condition, while the engine deliberately starts anaerobic loss at 0.60 WFPS. Accept the earlier engine onset as conservative and keep 0.60 in the provisional inventory; the source band remains the near-saturation reference.',
      owner: 'agronomy',
      issue: 'M5-05',
      seamRequest:
        'C2/agronomy: if the packet near-saturation rule is intended as the sole trigger, align dailyDenitrificationLossKgHa and update this band; otherwise publish 0.60 as the onset threshold.',
    },
    {
      bandId: 'soybean-planting-loss-late',
      sourceId: 'soybean-planting-loss-late-pct-per-day',
      decision: 'accept',
      rationale:
        'The packet gives two late phases (0.4%/day after May 20 and 1.2%/day after June 5). The engine single slope of 0.7%/day sits between them, so accept it as a blended late-season slope and keep the band record for the phase-specific follow-up.',
      owner: 'agronomy',
      issue: 'M5-18',
    },
  ];

/** Finds the recorded decision for a band, or null when none was needed. */
export function deviationReviewFor(
  bandId: string,
  reviews: readonly CalibrationDeviationReview[] = CALIBRATION_DEVIATION_REVIEWS,
): CalibrationDeviationReview | null {
  return reviews.find((review) => review.bandId === bandId) ?? null;
}

/** Produces V8-compatible calibration metrics for the validity release report. */
export function calibrationEvidence(
  results: readonly CalibrationBandResult[],
  reviews: readonly CalibrationDeviationReview[] = CALIBRATION_DEVIATION_REVIEWS,
): {
  readonly metrics: readonly {
    readonly id: string;
    readonly withinBand: boolean;
    readonly decision?: CalibrationDeviationDecision;
  }[];
  readonly documented: readonly string[];
  readonly accepted: readonly string[];
  readonly rejected: readonly string[];
} {
  const metrics = results.map((result) => {
    const review =
      result.disposition === 'documented'
        ? deviationReviewFor(result.id, reviews)
        : null;
    return {
      id: result.id,
      withinBand: result.withinBand || review?.decision === 'accept',
      ...(review === null ? {} : { decision: review.decision }),
    };
  });
  return {
    metrics,
    documented: results
      .filter((result) => result.disposition === 'documented')
      .map(
        (result) =>
          `${result.id}: observed ${String(result.observed)} ${result.unit}, band ${result.min}-${result.max}`,
      ),
    accepted: results
      .filter(
        (result) =>
          result.disposition === 'documented' &&
          deviationReviewFor(result.id, reviews)?.decision === 'accept',
      )
      .map((result) => result.id),
    rejected: results
      .filter(
        (result) =>
          result.disposition === 'documented' &&
          deviationReviewFor(result.id, reviews)?.decision !== 'accept',
      )
      .map((result) => result.id),
  };
}

/** Finds the source row for a band, for report provenance display. */
export function bandSource(band: CalibrationBand): SourceRecord {
  const record = findSource(SOURCE_REGISTER, band.sourceId);
  if (record === null) {
    throw new TypeError(
      `calibration band ${band.id} references unregistered source ${band.sourceId}`,
    );
  }
  return record;
}
