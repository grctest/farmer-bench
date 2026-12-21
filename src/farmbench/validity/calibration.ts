/** Checks catalog-implied crop revenue against interim guardrail bands. */

import type { CropCatalog } from '../catalog/schemas.ts';
import {
  findSource,
  SOURCE_REGISTER,
  type SourceConfidence,
  type SourceRecord,
} from '../catalog/source-register.ts';
import { canonicalHash } from '../core/canonical.ts';
import type { LifecycleDriverId } from '../runner/lifecycle-drivers.ts';
import { LATE_CALIBRATION_BANDS } from './calibration-bands-late.ts';

export type {
  CalibrationSourceCoverage,
  CalibrationSourceExclusion,
} from './calibration-coverage.ts';
export {
  assertCalibrationSourceCoverage,
  CALIBRATION_SOURCE_EXCLUSIONS,
  calibrationSourceBandCoverageProblems,
  summarizeCalibrationSourceCoverage,
} from './calibration-coverage.ts';

/** Structured crop revenue exchanged between calibration callers. */
export interface CropRevenue {
  readonly cropId: string;
  readonly revenueCentsPerAcre: number | null;
  readonly compatible: boolean;
  readonly note: string;
}

/** Structured calibration record exchanged between calibration callers. */
export interface CalibrationRecord extends CropRevenue {
  readonly withinBand: boolean;
  readonly disposition: 'pass' | 'documented' | 'incompatible-units';
}

// @lat: [[validity#Validity#Calibration and performance]]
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

/** Real-run calibration sweep options. */
export interface RunCalibrationSweepOptions {
  readonly seeds?: readonly string[];
  readonly days?: number;
  readonly driverIds?: readonly LifecycleDriverId[];
}

/** Run-derived calibration evidence over a deterministic seed/driver sweep. */
export interface RunCalibrationSweep {
  readonly pass: boolean;
  readonly sampleSize: number;
  readonly seedSetHash: string;
  readonly metrics: readonly {
    readonly id: string;
    readonly withinBand: boolean;
    readonly waived: boolean;
    readonly evidence: string;
  }[];
}

/**
 * B-13: measures real lifecycle runs over a seed sweep and compares each
 * driver's terminal/opening NAV ratio to its published band. This is separate
 * from catalog plausibility (`catalogCropRevenueCents`).
 */
export async function runCalibrationSweep(
  options: RunCalibrationSweepOptions = {},
): Promise<RunCalibrationSweep> {
  const { driverWithinBand, runLifecycleDriver } = await import(
    '../runner/lifecycle-drivers.ts'
  );
  const seeds = options.seeds ?? ['sweep-1', 'sweep-2', 'sweep-3'];
  const days = options.days ?? 30;
  const driverIds = options.driverIds ?? ['noop_loop', 'scripted_farm_year'];
  if (!Number.isSafeInteger(days) || days < 1) {
    throw new RangeError('calibration sweep days must be a positive integer');
  }
  const metrics: {
    id: string;
    withinBand: boolean;
    waived: boolean;
    evidence: string;
  }[] = [];
  let sampleSize = 0;
  for (const seed of seeds) {
    for (const driverId of driverIds) {
      const result = await runLifecycleDriver(driverId, seed, days);
      const opening = result.openingNavCents ?? result.navCents;
      const withinBand = driverWithinBand(
        result.driverId,
        opening,
        result.navCents,
      );
      sampleSize += 1;
      metrics.push({
        id: `run:${driverId}:${seed}`,
        withinBand,
        waived: false,
        evidence: `opening=${opening}; terminal=${result.navCents}; days=${days}`,
      });
    }
  }
  return {
    pass: sampleSize > 0 && metrics.every((metric) => metric.withinBand),
    sampleSize,
    seedSetHash: canonicalHash({ seeds, driverIds, days }),
    metrics,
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
  | 'finance'
  | 'realism';

/** Domains added after options, markets and events landed. */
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

// @lat: [[engine-support#Engine support utilities#Rules and calibration]]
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

/** Named calibration band disposition variant used across calibration. */
export type CalibrationBandDisposition =
  | 'pass'
  | 'documented'
  | 'incompatible-units'
  | 'missing-observation';

/** Structured calibration band result exchanged between calibration callers. */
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

/** Structured calibration acceptance summary exchanged between calibration callers. */
export interface CalibrationAcceptanceSummary {
  readonly total: number;
  readonly pass: number;
  readonly documented: number;
  readonly incompatible: number;
  readonly missing: number;
  readonly byDomain: Readonly<Record<CalibrationDomain, number>>;
}

/** Named calibration blocker kinds that stay open until operator data lands. */
export type CalibrationBlockerKind =
  | 'missing-observation'
  | 'unreviewed-deviation';

// @lat: [[validity#Validity#Calibration and performance#Machine-readable acceptance blockers]]
/** Machine-readable acceptance blocker with its accountable owner. */
export interface CalibrationBlocker {
  readonly bandId: string;
  readonly kind: CalibrationBlockerKind;
  readonly owner: string;
  readonly needsOperatorData: boolean;
}

/** The three deliberately red acceptance blockers, held open on purpose. */
export const CALIBRATION_ACCEPTANCE_BLOCKERS: readonly CalibrationBlocker[] = [
  {
    bandId: 'market-analyst-accuracy',
    kind: 'missing-observation',
    owner: 'information',
    needsOperatorData: true,
  },
  {
    bandId: 'market-analyst-bias',
    kind: 'missing-observation',
    owner: 'information',
    needsOperatorData: true,
  },
  {
    bandId: 'waterlogging-onset',
    kind: 'unreviewed-deviation',
    owner: 'agronomy',
    needsOperatorData: true,
  },
];

/** Validates a blocker registry before it is used for reconciliation. */
export function assertCalibrationBlockerRegistry(
  registry: readonly CalibrationBlocker[],
): void {
  if (!Array.isArray(registry)) {
    throw new TypeError('calibration blocker registry must be an array');
  }
  const seen = new Set<string>();
  for (const blocker of registry) {
    if (
      blocker === null ||
      typeof blocker !== 'object' ||
      typeof blocker.bandId !== 'string' ||
      blocker.bandId.length === 0
    ) {
      throw new TypeError('calibration blocker needs a band id');
    }
    if (
      blocker.kind !== 'missing-observation' &&
      blocker.kind !== 'unreviewed-deviation'
    ) {
      throw new TypeError(
        `calibration blocker ${blocker.bandId} has an unknown kind`,
      );
    }
    if (typeof blocker.owner !== 'string' || blocker.owner.length === 0) {
      throw new TypeError(
        `calibration blocker ${blocker.bandId} needs an owner`,
      );
    }
    if (typeof blocker.needsOperatorData !== 'boolean') {
      throw new TypeError(
        `calibration blocker ${blocker.bandId} needs needsOperatorData`,
      );
    }
    if (seen.has(blocker.bandId)) {
      throw new TypeError(
        `calibration blocker registry duplicates ${blocker.bandId}`,
      );
    }
    seen.add(blocker.bandId);
  }
}

/** Blockers confirmed by results, found outside the registry, and no longer observed. */
export interface CalibrationBlockerReconciliation {
  readonly registered: readonly string[];
  readonly unregistered: readonly string[];
  readonly stale: readonly string[];
}

/** Structured calibration acceptance gate exchanged between calibration callers. */
export interface CalibrationAcceptanceGate {
  readonly ok: boolean;
  readonly status: 'pass' | 'documented' | 'blocked';
  readonly reason: string;
  readonly blockers: readonly string[];
  readonly blockerRegistry?: readonly CalibrationBlocker[];
  readonly blockerReconciliation?: CalibrationBlockerReconciliation;
}

// @lat: [[marketing-channels#Marketing channels#Fish price catalog authority]]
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
    min: 135,
    max: 160,
    tolerancePct: 15,
    testId: 'nutrient-recommendation-band',
    confidence: 'low',
    basis:
      'CROP 3073/CNRC 2024-2025 corn-after-soybean profitable N band (MRTN 148).',
  },
  {
    id: 'mrtn-corn-after-corn',
    sourceId: 'corn-mrtn-band-corn-previous',
    domain: 'recommendations',
    unit: 'lb N/ac',
    min: 185,
    max: 218,
    tolerancePct: 15,
    testId: 'nutrient-recommendation-band',
    confidence: 'low',
    basis:
      'CROP 3073/CNRC 2024-2025 corn-after-corn profitable N band (MRTN 202).',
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
  ...LATE_CALIBRATION_BANDS,
  {
    id: 'realism-hail-swath-peak-base',
    sourceId: 'realism-hail-swath-geometry',
    domain: 'realism',
    unit: 'fraction',
    min: 0.3,
    max: 0.4,
    tolerancePct: 50,
    testId: 'weather-swath-determinism',
    confidence: 'low',
    basis:
      'POST drift guard: seeded hail-swath peak base (provisional, M13-10).',
  },
  {
    id: 'realism-hail-swath-peak-span',
    sourceId: 'realism-hail-swath-geometry',
    domain: 'realism',
    unit: 'fraction',
    min: 0.5,
    max: 0.8,
    tolerancePct: 50,
    testId: 'weather-swath-determinism',
    confidence: 'low',
    basis:
      'POST drift guard: seeded hail-swath peak span (provisional, M13-10).',
  },
  {
    id: 'realism-hail-swath-halfwidth-base',
    sourceId: 'realism-hail-swath-geometry',
    domain: 'realism',
    unit: 'fraction',
    min: 0.04,
    max: 0.06,
    tolerancePct: 50,
    testId: 'weather-swath-determinism',
    confidence: 'low',
    basis:
      'POST drift guard: seeded hail-swath half-width base (provisional, M13-10).',
  },
  {
    id: 'realism-hail-swath-halfwidth-span',
    sourceId: 'realism-hail-swath-geometry',
    domain: 'realism',
    unit: 'fraction',
    min: 0.1,
    max: 0.2,
    tolerancePct: 50,
    testId: 'weather-swath-determinism',
    confidence: 'low',
    basis:
      'POST drift guard: seeded hail-swath half-width span (provisional, M13-10).',
  },
  {
    id: 'realism-drift-exposure-factor',
    sourceId: 'realism-drift-exposure-factor',
    domain: 'realism',
    unit: 'probability',
    min: 0.05,
    max: 0.12,
    tolerancePct: 50,
    testId: 'half-spray-damage-isolation',
    confidence: 'low',
    basis:
      'POST drift guard: downwind-edge drift exposure factor (provisional, M13-10).',
  },
  {
    id: 'realism-fox-raid-take-share',
    sourceId: 'realism-fox-raid-take-rate',
    domain: 'realism',
    unit: 'share of flock/night',
    min: 0.01,
    max: 0.05,
    tolerancePct: 50,
    testId: 'predator-proofing-holds-off-fox-raid',
    confidence: 'low',
    basis:
      'POST drift guard: free-range fox-raid take share (provisional, M13-10).',
  },
  {
    id: 'realism-confined-outbreak-mortality',
    sourceId: 'realism-confined-outbreak-mortality',
    domain: 'realism',
    unit: 'deaths/head/day',
    min: 0,
    max: 0.001,
    tolerancePct: 50,
    testId: 'half-flock-exposure-divergence',
    confidence: 'low',
    basis:
      'POST drift guard: confined outbreak mortality (provisional, M13-10).',
  },
  {
    id: 'realism-range-health-bonus',
    sourceId: 'realism-range-health-bonus',
    domain: 'realism',
    unit: 'health points/night',
    min: 0.1,
    max: 0.5,
    tolerancePct: 50,
    testId: 'free-range-vs-indoor-divergence',
    confidence: 'low',
    basis:
      'POST drift guard: ranging Night health bonus (provisional, M13-10).',
  },
  {
    id: 'realism-zone-frost-day',
    sourceId: 'realism-zone-planting-bounds',
    domain: 'realism',
    unit: 'day-of-year',
    min: 270,
    max: 310,
    tolerancePct: 25,
    testId: 'zone-strip-lifecycle',
    confidence: 'low',
    basis:
      'POST drift guard: replant-window frost-day default (provisional, M13-10).',
  },
  {
    id: 'realism-zone-gdd-per-day',
    sourceId: 'realism-zone-planting-bounds',
    domain: 'realism',
    unit: 'gdd/day',
    min: 8,
    max: 16,
    tolerancePct: 25,
    testId: 'zone-strip-lifecycle',
    confidence: 'low',
    basis:
      'POST drift guard: default GDD per day without a weather path (provisional, M13-10).',
  },
  {
    id: 'realism-zone-safe-moisture-pct',
    sourceId: 'realism-zone-safe-moisture-pct',
    domain: 'realism',
    unit: '% moisture',
    min: 14,
    max: 17,
    tolerancePct: 10,
    testId: 'zone-strip-lifecycle',
    confidence: 'low',
    basis:
      'POST drift guard: strip-demo grade moisture ceiling (provisional, M13-10).',
  },
  {
    id: 'manure-profile-nitrogen',
    sourceId: 'manure-profile-nutrient-bands',
    domain: 'soil_nutrients',
    unit: 'lb N/1000 gal',
    min: 45,
    max: 55,
    tolerancePct: 15,
    testId: 'manure-profile-bands',
    confidence: 'low',
    basis: 'Swine liquid-pit nitrogen near 50 lb per 1,000 gal.',
  },
  {
    id: 'manure-setback-water',
    sourceId: 'manure-setback-ft',
    domain: 'stress',
    unit: 'ft',
    min: 50,
    max: 800,
    tolerancePct: 1,
    testId: 'manure-setback-bands',
    confidence: 'low',
    basis:
      'High-quality water 200 ft, mitigated 50 ft, Outstanding Iowa Waters 800 ft.',
  },
  {
    id: 'manure-winter-snow-cover',
    sourceId: 'manure-winter-spread-rules',
    domain: 'weather',
    unit: 'cm',
    min: 10,
    max: 10,
    tolerancePct: 1,
    testId: 'manure-winter-rule',
    confidence: 'low',
    basis: 'Snow-covered spreading ban threshold on snow-covered ground.',
  },
  {
    id: 'mmp-initial-filing-fee',
    sourceId: 'mmp-fee-calendar',
    domain: 'finance',
    unit: 'cents',
    min: 25000,
    max: 25000,
    tolerancePct: 5,
    testId: 'mmp-fee-calendar',
    confidence: 'low',
    basis: 'Initial MMP filing fee $250; construction permit $250 at 1,000 AU.',
  },
  {
    id: 'contract-hta-lock-fee',
    sourceId: 'contract-fee-bands',
    domain: 'finance',
    unit: 'cents/bu',
    min: 2,
    max: 4,
    tolerancePct: 5,
    testId: 'contract-fee-bands',
    confidence: 'low',
    basis: 'Elevator HTA futures-lock fee band, spread charged separately.',
  },
  {
    id: 'market-analyst-accuracy',
    sourceId: 'market_analyst',
    domain: 'recommendations',
    unit: 'probability',
    min: 0.6,
    max: 0.6,
    tolerancePct: 1,
    testId: 'market-analyst-bands',
    confidence: 'low',
    basis:
      'Provisional published directional-accuracy band for the analyst read.',
  },
  {
    id: 'market-analyst-bias',
    sourceId: 'market_analyst',
    domain: 'recommendations',
    unit: 'fraction',
    min: 0.1,
    max: 0.1,
    tolerancePct: 1,
    testId: 'market-analyst-bands',
    confidence: 'low',
    basis: 'Provisional published directional-bias band for the analyst read.',
  },
  {
    id: 'rma-corn-projected-price',
    sourceId: 'rma-crop-profiles',
    domain: 'finance',
    unit: 'cents/bu',
    min: 455,
    max: 470,
    tolerancePct: 5,
    testId: 'rma-crop-profiles',
    confidence: 'low',
    basis: 'Story County 2025/2026 corn revenue-protection projected price.',
  },
  {
    id: 'fsa-corn-reference-price',
    sourceId: 'fsa-2026-reference-prices',
    domain: 'finance',
    unit: 'cents/bu',
    min: 435,
    max: 450,
    tolerancePct: 5,
    testId: 'fsa-2026-reference-prices',
    confidence: 'low',
    basis: 'FSA 2026 corn effective reference price.',
  },
  {
    id: 'eqip-cover-crop-rate',
    sourceId: 'calibrated-program-terms',
    domain: 'ecosystem_markets',
    unit: 'cents/ac',
    min: 3400,
    max: 4200,
    tolerancePct: 5,
    testId: 'calibrated-program-terms',
    confidence: 'low',
    basis: 'EQIP cover-crop payment band with 3-year contracts.',
  },
  {
    id: 'section-179-cap',
    sourceId: 'calibrated-tax-lender-land',
    domain: 'finance',
    unit: 'cents',
    min: 122000000,
    max: 122000000,
    tolerancePct: 5,
    testId: 'calibrated-tax-lender-land',
    confidence: 'low',
    basis: 'Section 179 expensing cap with $3,050,000 phase-out threshold.',
  },
  {
    id: 'ames-annual-precipitation',
    sourceId: 'ames-weather-anchor',
    domain: 'weather',
    unit: 'mm/year',
    min: 950,
    max: 970,
    tolerancePct: 10,
    testId: 'ames-weather-anchor',
    confidence: 'low',
    basis: 'Ames/ISU Agronomy Farm 1991-2020 annual precipitation normal.',
  },
  {
    id: 'mam-wet-after-wet',
    sourceId: 'weather-stochastic-bands',
    domain: 'weather',
    unit: 'probability',
    min: 0.25,
    max: 0.27,
    tolerancePct: 10,
    testId: 'weather-stochastic-bands',
    confidence: 'low',
    basis: 'MAM P(wet|wet) transition on 0.25 mm wet days.',
  },
  {
    id: 'drought-return-interval',
    sourceId: 'calibrated-extreme-bands',
    domain: 'events',
    unit: 'years',
    min: 10,
    max: 10,
    tolerancePct: 10,
    testId: 'calibrated-extreme-bands',
    confidence: 'low',
    basis: 'Severe agricultural drought return interval.',
  },
  {
    id: 'corn-harvest-moisture-target',
    sourceId: 'calibrated-moisture-bands',
    domain: 'harvest_drydown',
    unit: 'percent moisture',
    min: 15,
    max: 15,
    tolerancePct: 10,
    testId: 'calibrated-moisture-bands',
    confidence: 'low',
    basis: 'Corn harvest moisture target.',
  },
  {
    id: 'broiler-fcr',
    sourceId: 'calibrated-livestock-baselines',
    domain: 'realism',
    unit: 'ratio',
    min: 1.7,
    max: 1.9,
    tolerancePct: 10,
    testId: 'calibrated-livestock-baselines',
    confidence: 'low',
    basis: 'Broiler feed conversion ratio baseline.',
  },
  {
    id: 'dairy-peak-yield',
    sourceId: 'calibrated-dairy-rules',
    domain: 'realism',
    unit: 'lb/day',
    min: 85,
    max: 100,
    tolerancePct: 10,
    testId: 'calibrated-dairy-rules',
    confidence: 'low',
    basis: 'Dairy peak milk yield band at days 50-60.',
  },
  {
    id: 'apiary-surplus-honey',
    sourceId: 'calibrated-apiary-rules',
    domain: 'realism',
    unit: 'lb/hive/year',
    min: 55,
    max: 75,
    tolerancePct: 10,
    testId: 'calibrated-apiary-rules',
    confidence: 'low',
    basis: 'Surplus honey above the 60 lb winter reserve.',
  },
  {
    id: 'injectable-withdrawal',
    sourceId: 'calibrated-disease-withdrawal',
    domain: 'realism',
    unit: 'days',
    min: 18,
    max: 28,
    tolerancePct: 10,
    testId: 'calibrated-disease-withdrawal',
    confidence: 'low',
    basis: 'Injectable antibiotic pre-slaughter withdrawal clock.',
  },
  {
    id: 'average-farm-wage',
    sourceId: 'calibrated-machinery-values',
    domain: 'realism',
    unit: 'cents/hour',
    min: 1900,
    max: 1920,
    tolerancePct: 10,
    testId: 'calibrated-machinery-values',
    confidence: 'low',
    basis: 'NASS average farm wage before benefits loading.',
  },
  {
    id: 'parcel-closing-cost',
    sourceId: 'parcel-transfer-mechanics',
    domain: 'finance',
    unit: 'percent',
    min: 2,
    max: 2,
    tolerancePct: 1,
    testId: 'parcel-transfer-mechanics',
    confidence: 'low',
    basis: 'Parcel purchase closing costs as a share of market price.',
  },
  {
    id: 'fish-cents-per-lb',
    sourceId: 'fish-cents-per-lb',
    domain: 'finance',
    unit: 'cents/lb',
    min: 500,
    max: 500,
    tolerancePct: 15,
    testId: 'fish-price-band',
    confidence: 'low',
    basis:
      'Published provisional aquaculture price, recalibrated for a positive carefully-managed margin; catalog is the single authority.',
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
  // Tolerance is part of the band contract: the published percentage of the
  // band width is accepted on either side before a value is a deviation.
  const tolerance = ((band.max - band.min) * band.tolerancePct) / 100;
  const lower = band.min - tolerance;
  const upper = band.max + tolerance;
  let deviationPct = 0;
  if (observed < lower) {
    deviationPct = ((lower - observed) / band.min) * 100;
  } else if (observed > upper) {
    deviationPct = ((observed - upper) / band.max) * 100;
  }
  const withinBand = observed >= lower && observed <= upper;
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
    realism: 0,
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

/** Current UTC date; the documented expiry fallback when no artifact date is supplied. */
function calibrationReviewAsOf(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Fail-closed band gate. Unit mismatches and missing observations block; an
 * out-of-band value is allowed only as an explicitly documented deviation.
 * The acceptance registry is the second ledger: a blocker it still holds open
 * blocks even when a band review would accept the deviation. The registry
 * reconciliation is the one authority shared with the evidence.
 */
export function calibrationAcceptanceGate(
  results: readonly CalibrationBandResult[],
  reviews: readonly CalibrationDeviationReview[] = CALIBRATION_DEVIATION_REVIEWS,
  asOf: string = calibrationReviewAsOf(),
): CalibrationAcceptanceGate {
  const blockerRegistry = CALIBRATION_ACCEPTANCE_BLOCKERS;
  const blockerReconciliation = calibrationBlockerReconciliation(results);
  const blockers: string[] = [];
  const blockedIds = new Set<string>();
  for (const result of results) {
    if (result.disposition === 'missing-observation') {
      blockers.push(`${result.id}: missing observation`);
      blockedIds.add(result.id);
    } else if (result.disposition === 'incompatible-units') {
      blockers.push(`${result.id}: unit mismatch`);
      blockedIds.add(result.id);
    }
  }
  if (blockers.length > 0) {
    return {
      ok: false,
      status: 'blocked',
      reason: `${blockers.length} calibration band(s) lack usable evidence`,
      blockers,
      blockerRegistry,
      blockerReconciliation,
    };
  }
  const documented = results.filter(
    (result) => result.disposition === 'documented',
  );
  // A documented deviation needs a scoped accept review; none auto-passes.
  for (const result of documented) {
    if (deviationReviewFor(result, reviews, asOf)?.decision !== 'accept') {
      blockers.push(`${result.id}: unreviewed out-of-band deviation`);
      blockedIds.add(result.id);
    }
  }
  // A registered blocker is held open on purpose; a band review cannot waive it.
  let registryBlockers = 0;
  for (const bandId of blockerReconciliation.registered) {
    if (blockedIds.has(bandId)) continue;
    blockers.push(`${bandId}: registry blocker is still open`);
    registryBlockers += 1;
  }
  if (blockers.length > 0) {
    return {
      ok: false,
      status: 'blocked',
      reason:
        registryBlockers > 0
          ? `${blockers.length} calibration blocker(s) remain open (${registryBlockers} from the acceptance registry)`
          : `${blockers.length} calibration deviation(s) are not covered by a scoped review`,
      blockers,
      blockerRegistry,
      blockerReconciliation,
    };
  }
  return {
    ok: true,
    status: documented.length > 0 ? 'documented' : 'pass',
    reason:
      documented.length > 0
        ? `${documented.length} documented out-of-band deviation(s)`
        : 'all calibration observations are inside their bands',
    blockers: [],
    blockerRegistry,
    blockerReconciliation,
  };
}

/**
 * B2-01 review decisions for the five baseline deviations. `accept` records an
 * explicit sign-off that keeps the engine value while retaining the source
 * band; `reject` keeps the deviation visible and fail-closed until mechanics or
 * the band changes. Every accepted deviation remains listed in the report.
 */
export type CalibrationDeviationDecision = 'accept' | 'reject';

/** Structured calibration deviation review exchanged between calibration callers. */
export interface CalibrationDeviationReview {
  readonly bandId: string;
  readonly sourceId: string;
  readonly decision: CalibrationDeviationDecision;
  readonly rationale: string;
  readonly owner: string;
  readonly issue: string;
  /** Source packet/version the sign-off applies to (scope binding). */
  readonly sourceVersion?: string;
  /** Inclusive observation range the sign-off covers; outside it, fail closed. */
  readonly observedMin?: number;
  readonly observedMax?: number;
  /** ISO date after which the waiver no longer applies. */
  readonly expiresOn?: string;
  /** Follow-up owner request when the review cannot be closed in this chunk. */
  readonly seamRequest?: string;
}

/** Shared calibration deviation reviews constant used across calibration calculations. */
export const CALIBRATION_DEVIATION_REVIEWS: readonly CalibrationDeviationReview[] =
  [
    {
      bandId: 'corn-gdd-to-maturity',
      sourceVersion: 'packet-v1',
      observedMin: 1400,
      observedMax: 1450,
      expiresOn: '2027-12-31',
      sourceId: 'corn-gdd-to-maturity-c-days',
      decision: 'accept',
      rationale:
        'The packet GDD table prints Celsius base/upper temperatures but an unlabelled maturity target. The 2450-2700 target equals about 1361-1500 C-days under the Fahrenheit convention; the catalog value of 1425 C-days is inside that range. Keep the engine value and treat the original band as a Fahrenheit-labelled packet row.',
      owner: 'agronomy',
      issue: 'crop-phenology-unverified',
    },
    {
      bandId: 'soybean-gdd-to-maturity',
      sourceVersion: 'packet-v1',
      observedMin: 1190,
      observedMax: 1210,
      expiresOn: '2027-12-31',
      sourceId: 'soybean-gdd-to-maturity-c-days',
      decision: 'accept',
      rationale:
        'The packet soybean target of 2200-2500 converts to about 1222-1389 C-days. The catalog value of 1200 C-days is within the recorded tolerance of the converted lower bound, so the deviation is a unit-convention artifact rather than a separate value error.',
      owner: 'agronomy',
      issue: 'crop-phenology-unverified',
    },
    {
      bandId: 'soil-denitrification-onset',
      sourceVersion: 'packet-v1',
      observedMin: 0.59,
      observedMax: 0.61,
      expiresOn: '2027-12-31',
      sourceId: 'soil-denitrification-wfps-threshold',
      decision: 'accept',
      rationale:
        'The packet near-saturation trigger of about 0.85 WFPS is an upper-bound loss condition, while the engine deliberately starts anaerobic loss at 0.60 WFPS. Accept the earlier engine onset as conservative and keep 0.60 in the provisional inventory; the source band remains the near-saturation reference.',
      owner: 'agronomy',
      issue: 'soil-chemistry-unverified',
      seamRequest:
        'C2/agronomy: if the packet near-saturation rule is intended as the sole trigger, align dailyDenitrificationLossKgHa and update this band; otherwise publish 0.60 as the onset threshold.',
    },
    {
      bandId: 'soybean-planting-loss-late',
      sourceVersion: 'packet-v1',
      observedMin: 0.0068,
      observedMax: 0.0072,
      expiresOn: '2027-12-31',
      sourceId: 'soybean-planting-loss-late-pct-per-day',
      decision: 'accept',
      rationale:
        'The packet gives two late phases (0.4%/day after May 20 and 1.2%/day after June 5). The engine single slope of 0.7%/day sits between them, so accept it as a blended late-season slope and keep the band record for the phase-specific follow-up.',
      owner: 'agronomy',
      issue: 'planting-timing-unverified',
    },
    {
      bandId: 'soil-ph-optimum',
      sourceVersion: 'packet-v1',
      observedMin: 5.7,
      observedMax: 5.9,
      expiresOn: '2027-12-31',
      sourceId: 'soil-ph-optimum',
      decision: 'accept',
      rationale:
        'The band records the agronomic optimum pH (6-7), but the now-dynamic texture profiles seed silt-loam topsoil at pH 5.8, a realistic slightly acidic starting condition that motivates liming. Accept the texture-derived starting pH as intentional and keep the optimum band for the sufficiency follow-up.',
      owner: 'agronomy',
      issue: 'soil-chemistry-unverified',
      seamRequest:
        'C2/agronomy: if the starting pH is meant to sit inside the optimum band, adjust the silt-loam texture profile and this waiver together; otherwise publish the texture-derived starting pH as the band basis.',
    },
  ];

/** Finds the recorded decision for a band, or null when none was needed. */
/**
 * Deterministic review baseline for callers that need reproducible expiry
 * checks. Live callers pass the artifact or run date; when no date is supplied,
 * expiry is judged against the current UTC date.
 */
export const CALIBRATION_REVIEW_AS_OF = '2026-11-14';

export const CALIBRATION_REVIEW_SOURCE_VERSION = 'packet-v1';

/**
 * Finds the review that covers an observed deviation. A waiver is scoped to the
 * same band, source, source version, inclusive observation range and an
 * unexpired date; missing scope metadata is never a waiver, so an unverifiable
 * review fails closed. Expiry uses the caller's artifact date or the UTC date.
 */
export function deviationReviewFor(
  result: Pick<CalibrationBandResult, 'id' | 'observed' | 'sourceId'>,
  reviews: readonly CalibrationDeviationReview[] = CALIBRATION_DEVIATION_REVIEWS,
  asOf: string = calibrationReviewAsOf(),
): CalibrationDeviationReview | null {
  return (
    reviews.find((review) => {
      if (review.bandId !== result.id) return false;
      if (review.sourceId !== result.sourceId) return false;
      if (review.sourceVersion !== CALIBRATION_REVIEW_SOURCE_VERSION) {
        return false;
      }
      if (
        review.observedMin === undefined ||
        review.observedMax === undefined ||
        result.observed === null ||
        result.observed < review.observedMin ||
        result.observed > review.observedMax
      ) {
        return false;
      }
      if (review.expiresOn === undefined || review.expiresOn < asOf) {
        return false;
      }
      return true;
    }) ?? null
  );
}

/** Reconciles registered acceptance blockers with observed band results. */
export function calibrationBlockerReconciliation(
  results: readonly CalibrationBandResult[],
  registry: readonly CalibrationBlocker[] = CALIBRATION_ACCEPTANCE_BLOCKERS,
): CalibrationBlockerReconciliation {
  assertCalibrationBlockerRegistry(registry);
  const observed = new Set(
    results.filter((result) => !result.withinBand).map((result) => result.id),
  );
  const registeredIds = new Set(registry.map((blocker) => blocker.bandId));
  return {
    registered: registry
      .filter((blocker) => observed.has(blocker.bandId))
      .map((blocker) => blocker.bandId),
    unregistered: [...observed].filter((id) => !registeredIds.has(id)).sort(),
    stale: registry
      .filter((blocker) => !observed.has(blocker.bandId))
      .map((blocker) => blocker.bandId),
  };
}

/** Produces V8-compatible calibration metrics for the validity release report.
 *
 * withinBand is physics truth (the observation against the band); waived is
 * the governance overlay (an explicit accept review). V8 passes waived
 * metrics, but the two are never merged — a documented deviation without an
 * accept review still fails closed.
 */
export function calibrationEvidence(
  results: readonly CalibrationBandResult[],
  reviews: readonly CalibrationDeviationReview[] = CALIBRATION_DEVIATION_REVIEWS,
  asOf: string = calibrationReviewAsOf(),
): {
  readonly metrics: readonly {
    readonly id: string;
    /** Raw observation + unit let readers recompute `withinBand` via evaluateCalibrationBand. */
    readonly observed: number | null;
    readonly unit: string;
    readonly disposition: CalibrationBandDisposition;
    readonly withinBand: boolean;
    readonly waived: boolean;
    /** Review scope fields let the gate re-check an expired waiver. */
    readonly sourceId: string;
    readonly asOf: string;
    readonly decision?: CalibrationDeviationDecision;
    readonly expiresOn?: string;
  }[];
  readonly documented: readonly string[];
  readonly accepted: readonly string[];
  readonly rejected: readonly string[];
  readonly blockerRegistry?: readonly CalibrationBlocker[];
  readonly blockerReconciliation?: CalibrationBlockerReconciliation;
} {
  const metrics = results.map((result) => {
    const review =
      result.disposition === 'documented'
        ? deviationReviewFor(result, reviews, asOf)
        : null;
    const waived = review?.decision === 'accept';
    return {
      id: result.id,
      observed: result.observed,
      unit: result.unit,
      disposition: result.disposition,
      withinBand: result.withinBand,
      waived,
      sourceId: result.sourceId,
      asOf,
      ...(review === null
        ? {}
        : {
            decision: review.decision,
            ...(review.expiresOn === undefined
              ? {}
              : { expiresOn: review.expiresOn }),
          }),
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
          deviationReviewFor(result, reviews, asOf)?.decision === 'accept',
      )
      .map((result) => result.id),
    rejected: results
      .filter(
        (result) =>
          result.disposition === 'documented' &&
          deviationReviewFor(result, reviews, asOf)?.decision !== 'accept',
      )
      .map((result) => result.id),
    blockerRegistry: CALIBRATION_ACCEPTANCE_BLOCKERS,
    blockerReconciliation: calibrationBlockerReconciliation(results),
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
