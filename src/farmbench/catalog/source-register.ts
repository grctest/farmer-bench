/** Registers one row per sourced constant with provenance and tolerance. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { FarmBenchValidationError as CatalogError } from '../core/errors.ts';
import { MARKET_SEASONAL_CALIBRATION_ENTRIES } from './market-calibration.ts';
export type SourceConfidence = 'low' | 'medium' | 'high';

export type EvidenceKind =
  | 'retrieval'
  | 'operator-dataset'
  | 'published-reference'
  | 'internal-model';

// @lat: [[catalog-domains#Catalog domains#Registers and realism data#Operator evidence content hash]]
/**
 * Pinned digest of the checked-in operator calibration evidence file: the
 * canonical hash of its JSON body with the `contentHash` field removed. The
 * verifier recomputes this from file bytes and also requires the declared
 * field to equal it, so editing the data without repinning cannot pass.
 */
export const OPERATOR_EVIDENCE_CONTENT_HASH =
  'ea23b9a4b3cdabd76ea5c23a083825dad9816d8f9a4e93a0836dc8410f0bae34';

export interface EvidenceKindCounts {
  readonly retrieval: number;
  readonly 'operator-dataset': number;
  readonly 'published-reference': number;
  readonly 'internal-model': number;
  readonly none: number;
}

/** Structured source record exchanged between source register callers. */
export interface SourceRecord {
  readonly constantId: string;
  readonly source: string;
  readonly citation: string;
  readonly tolerancePct: number | null;
  readonly retrievedAtIso: string | null;
  readonly url: string | null;
  readonly confidence: SourceConfidence;
  /** Measurement unit or unit family for the registered constant. */
  readonly unit?: string;
  /** Source edition, dataset vintage or publication revision when known. */
  readonly edition?: string;
  /** Applicable region, rotation, crop or measurement range. */
  readonly applicableRange?: string;
  /** Acceptance test or report identifier that exercises this constant. */
  readonly testId?: string;
  /** Named owner area accountable for the remaining provisional status. */
  readonly owner?: string;
  readonly evidenceKind?: EvidenceKind;
  readonly evidenceFile?: string;
  readonly datasetId?: string;
  readonly suppliedAtIso?: string;
  readonly contentHash?: string;
}

/** Structured source coverage exchanged between source register callers. */
export interface SourceCoverage {
  readonly required: number;
  readonly covered: number;
  readonly coveragePct: number;
  readonly missing: readonly string[];
}

// @lat: [[catalog-domains#Catalog domains#Registers and realism data]]
// @lat: [[crops#Crops and soil#Orchard and perennial husbandry#Block profiles and paid care]]
/**
 * Source rows grounded in shipped code, catalogs and the user-supplied packet.
 * URLs and retrieval dates stay null until an external retrieval is actually
 * recorded; a named publication or plan reference is not a verified URL.
 */
export const SOURCE_REGISTER: readonly SourceRecord[] = [
  {
    constantId: 'weather-annual-precipitation-mm',
    source: 'noaa_ncei_normals',
    citation: 'weather normals; research note P3.1',
    tolerancePct: 15,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'mm/year',
    edition:
      'NOAA NCEI 1991-2020 normals landing page (accessed 2026-11-10; station dataset not supplied)',
    applicableRange: 'Story County / central Iowa, 42N',
    testId: 'weather-annual-precipitation-band',
    owner: 'weather',
  },
  {
    constantId: 'weather-july-max-temp-c',
    source: 'noaa_ncei_normals',
    citation: 'weather normals; research note P3.1',
    tolerancePct: 10,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'C',
    edition:
      'NOAA NCEI 1991-2020 normals landing page (accessed 2026-11-10; station dataset not supplied)',
    applicableRange: 'Story County / central Iowa, July',
    testId: 'weather-monthly-means-band',
    owner: 'weather',
  },
  {
    constantId: 'forecast-central-80-coverage',
    evidenceKind: 'operator-dataset',
    evidenceFile: 'scripts/data/calibration-evidence.json',
    contentHash: OPERATOR_EVIDENCE_CONTENT_HASH,
    datasetId: 'forecast-central-80-coverage',
    source: 'internal_forecast_model',
    citation: 'weather behaviour tests',
    tolerancePct: 10,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'fraction',
    edition:
      'baseline calibration review (2026-11-10); no external forecast archive supplied',
    applicableRange: 'seven-day forecast horizons, central 80% interval',
    testId: 'weather-forecast-calibration-band',
    owner: 'weather',
  },
  ...soilTextureWaterSourceRows(),
  {
    constantId: 'soil-ph-optimum',
    source: 'isu_extension_pm1688',
    citation: 'supplemental research notes P2.4',
    tolerancePct: 10,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'pH',
    edition: 'PM 1688 February 2023 revision (accessed 2026-11-10)',
    applicableRange: 'corn and soybean optimum band',
    testId: 'soil-ph-band',
    owner: 'agronomy',
  },
  {
    constantId: 'soil-n-mineralization-per-day',
    evidenceKind: 'operator-dataset',
    evidenceFile: 'scripts/data/calibration-evidence.json',
    contentHash: OPERATOR_EVIDENCE_CONTENT_HASH,
    datasetId: 'soil-n-mineralization-per-day',
    source: 'user_packet_new_info',
    citation: 'supplemental research notes P2.3 (received 2026-11-06)',
    tolerancePct: 25,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'fraction/day',
    edition: 'unnamed packet authority; no source URL',
    applicableRange: 'active organic nitrogen at 20 C and field capacity',
    testId: 'soil-nitrogen-process-band',
    owner: 'agronomy',
  },
  {
    constantId: 'soil-denitrification-wfps-threshold',
    evidenceKind: 'operator-dataset',
    evidenceFile: 'scripts/data/calibration-evidence.json',
    contentHash: OPERATOR_EVIDENCE_CONTENT_HASH,
    datasetId: 'soil-denitrification-wfps-threshold',
    source: 'user_packet_new_info',
    citation: 'supplemental research notes P2.3 (received 2026-11-06)',
    tolerancePct: 15,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'fraction WFPS',
    edition: 'unnamed packet authority; no source URL',
    applicableRange: 'near-saturated soil, temperature above 10 C',
    testId: 'soil-nitrogen-process-band',
    owner: 'agronomy',
  },
  {
    constantId: 'corn-mrtn-band-soybean-previous',
    source: 'isu_mrtn',
    citation:
      'Iowa State Extension CROP 3073 / Regional CNRC, Iowa State Edition, 2024/2025; N:corn price ratio 0.10',
    tolerancePct: 15,
    retrievedAtIso: null,
    url: null,
    confidence: 'medium',
    unit: 'lb N/ac',
    edition:
      'CROP 3073 / Regional CNRC, Iowa State Edition, 2024/2025; ratio 0.10 ($0.45/lb N : $4.50/bu corn)',
    applicableRange:
      'corn after soybean, central Iowa; profitable range 135-160, MRTN 148',
    testId: 'nutrient-recommendation-band',
    owner: 'agronomy',
  },
  {
    constantId: 'corn-mrtn-band-corn-previous',
    source: 'isu_mrtn',
    citation:
      'Iowa State Extension CROP 3073 / Regional CNRC, Iowa State Edition, 2024/2025; N:corn price ratio 0.10',
    tolerancePct: 15,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'lb N/ac',
    edition:
      'CROP 3073 / Regional CNRC, Iowa State Edition, 2024/2025; ratio 0.10 ($0.45/lb N : $4.50/bu corn)',
    applicableRange:
      'corn after corn, central Iowa; profitable range 185-218, MRTN 202',
    testId: 'nutrient-recommendation-band',
    owner: 'agronomy',
  },
  {
    constantId: 'corn-gdd-base-c',
    source: 'isu_extension_pm1688',
    citation: 'supplemental research notes P1.1',
    tolerancePct: 5,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'C',
    edition: 'PM 1688 February 2023 revision (accessed 2026-11-10)',
    applicableRange: 'full-season corn',
    testId: 'phenology-gdd-band',
    owner: 'agronomy',
  },
  {
    constantId: 'corn-gdd-upper-c',
    source: 'isu_extension_pm1688',
    citation: 'supplemental research notes P1.1',
    tolerancePct: 5,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'C',
    edition: 'PM 1688 February 2023 revision (accessed 2026-11-10)',
    applicableRange: 'full-season corn',
    testId: 'phenology-gdd-band',
    owner: 'agronomy',
  },
  {
    constantId: 'corn-gdd-to-maturity-c-days',
    evidenceKind: 'operator-dataset',
    evidenceFile: 'scripts/data/calibration-evidence.json',
    contentHash: OPERATOR_EVIDENCE_CONTENT_HASH,
    datasetId: 'corn-gdd-to-maturity-c-days',
    source: 'user_packet_new_info',
    citation: 'supplemental research notes P1.1 (received 2026-11-06)',
    tolerancePct: 15,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'C-days',
    edition: 'packet range with unspecified degree-day convention',
    applicableRange: 'full-season corn, central Iowa',
    testId: 'phenology-maturity-band',
    owner: 'agronomy',
  },
  {
    constantId: 'soybean-gdd-to-maturity-c-days',
    evidenceKind: 'operator-dataset',
    evidenceFile: 'scripts/data/calibration-evidence.json',
    contentHash: OPERATOR_EVIDENCE_CONTENT_HASH,
    datasetId: 'soybean-gdd-to-maturity-c-days',
    source: 'user_packet_new_info',
    citation: 'supplemental research notes P1.1 (received 2026-11-06)',
    tolerancePct: 15,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'C-days',
    edition: 'packet range with unspecified degree-day convention',
    applicableRange: 'soybean maturity group 2.0-2.8',
    testId: 'phenology-maturity-band',
    owner: 'agronomy',
  },
  {
    constantId: 'waterlogging-wfps-threshold',
    source: 'user_packet_new_info',
    citation: 'supplemental research notes P1.5 and P2.3',
    tolerancePct: 10,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'fraction WFPS',
    edition: 'unnamed packet authority; no source URL',
    applicableRange: 'crop waterlogging stress onset',
    testId: 'stress-threshold-band',
    owner: 'agronomy',
  },
  {
    constantId: 'flowering-heat-threshold-c',
    source: 'user_packet_new_info',
    citation: 'supplemental research notes P1.5',
    tolerancePct: 10,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'C',
    edition: 'unnamed packet authority; no source URL',
    applicableRange: 'flowering heat-blast onset',
    testId: 'stress-threshold-band',
    owner: 'agronomy',
  },
  {
    constantId: 'corn-maturity-moisture-pct',
    source: 'usda_nass',
    citation: 'supplemental research notes P3.4/P4.1',
    tolerancePct: 15,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: '% moisture',
    edition:
      'USDA NASS Quick Stats / Crop Progress (accessed 2026-11-10; dataset year not supplied)',
    applicableRange: 'corn at maturity, central Iowa',
    testId: 'harvest-drydown-band',
    owner: 'agronomy',
  },
  {
    constantId: 'corn-field-drydown-pct-per-day',
    evidenceKind: 'operator-dataset',
    evidenceFile: 'scripts/data/calibration-evidence.json',
    contentHash: OPERATOR_EVIDENCE_CONTENT_HASH,
    datasetId: 'corn-field-drydown-pct-per-day',
    source: 'isu_extension_pm1563',
    citation: 'supplemental research notes P3.4/P4.1',
    tolerancePct: 20,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: '% moisture/day',
    edition: 'PM 1563 named without edition',
    applicableRange: 'corn field drydown, early October',
    testId: 'harvest-drydown-band',
    owner: 'agronomy',
  },
  {
    constantId: 'corn-safe-storage-moisture-pct',
    source: 'usda_ams_gipsa',
    citation: 'supplemental research notes P4.3',
    tolerancePct: 10,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: '% moisture',
    edition:
      'USDA AMS grain grades and standards (accessed 2026-11-10; edition not supplied)',
    applicableRange: 'corn safe storage',
    testId: 'harvest-drydown-band',
    owner: 'agronomy',
  },
  {
    constantId: 'corn-elevator-drying-gate-pct',
    source: 'user_packet_new_info',
    citation: 'supplemental research notes P4.1 (received 2026-11-06)',
    tolerancePct: 10,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: '% moisture',
    edition: 'unnamed local elevator schedule',
    applicableRange: 'central Iowa elevator drying gate',
    testId: 'harvest-drydown-band',
    owner: 'agronomy',
  },
  {
    constantId: 'corn-elevator-drying-fee-cents-bu-point',
    source: 'isu_extension_a3_10',
    citation: 'supplemental research notes P4.2',
    tolerancePct: 25,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'cents/bu/moisture point',
    edition: 'Iowa Farm Custom Rate Survey A3-10 PDF (accessed 2026-11-10)',
    applicableRange: 'central Iowa elevator schedule',
    testId: 'harvest-drydown-band',
    owner: 'agronomy',
  },
  {
    constantId: 'soybean-field-drydown-pct-per-day',
    evidenceKind: 'operator-dataset',
    evidenceFile: 'scripts/data/calibration-evidence.json',
    contentHash: OPERATOR_EVIDENCE_CONTENT_HASH,
    datasetId: 'soybean-field-drydown-pct-per-day',
    source: 'isu_extension_pm1563',
    citation: 'supplemental research notes P3.4/P4.1',
    tolerancePct: 20,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: '% moisture/day',
    edition: 'PM 1563 named without edition',
    applicableRange: 'soybean field drydown, dry weather',
    testId: 'harvest-drydown-band',
    owner: 'agronomy',
  },
  {
    constantId: 'corn-scale-shrink-pct-per-point',
    source: 'user_packet_new_info',
    citation: 'supplemental research notes P4.1 (received 2026-11-06)',
    tolerancePct: 15,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: '% shrink/moisture point',
    edition: 'unnamed local elevator schedule',
    applicableRange: 'central Iowa elevator shrink',
    testId: 'harvest-drydown-band',
    owner: 'agronomy',
  },
  {
    constantId: 'corn-planting-loss-late-pct-per-day',
    source: 'isu_extension_planting_date',
    citation: 'supplemental research notes P1.5',
    tolerancePct: 25,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'fraction/day',
    edition: 'extension planting-date guidance without edition',
    applicableRange: 'corn planted after the optimal window',
    testId: 'timing-curve-band',
    owner: 'agronomy',
  },
  {
    constantId: 'soybean-planting-loss-late-pct-per-day',
    source: 'isu_extension_planting_date',
    citation: 'supplemental research notes P1.5',
    tolerancePct: 25,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'fraction/day',
    edition: 'extension planting-date guidance without edition',
    applicableRange: 'soybean planted after mid-May',
    testId: 'timing-curve-band',
    owner: 'agronomy',
  },
  {
    constantId: 'corn-planting-soil-temp-c',
    source: 'isu_extension_pm1688',
    citation: 'supplemental research notes P1.1',
    tolerancePct: 10,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'C',
    edition: 'PM 1688 February 2023 revision (accessed 2026-11-10)',
    applicableRange: '2-inch soil temperature for corn planting',
    testId: 'timing-curve-band',
    owner: 'agronomy',
  },
  {
    constantId: 'green-snap-wind-threshold-kmh',
    source: 'user_packet_new_info',
    citation: 'supplemental research notes P1.5',
    tolerancePct: 15,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'km/hour',
    edition: 'unnamed packet authority; no source URL',
    applicableRange: 'vegetative corn green-snap onset',
    testId: 'timing-curve-band',
    owner: 'agronomy',
  },
  {
    constantId: 'shatter-loss-base-per-day',
    source: 'user_packet_new_info',
    citation: 'supplemental research notes P3.4',
    tolerancePct: 30,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'fraction/day',
    edition: 'unnamed packet authority; no source URL',
    applicableRange: 'delayed harvest shatter at safe moisture',
    testId: 'timing-curve-band',
    owner: 'agronomy',
  },
  {
    constantId: 'revenue-guardrail-cents-ac',
    evidenceKind: 'operator-dataset',
    evidenceFile: 'scripts/data/calibration-evidence.json',
    contentHash: OPERATOR_EVIDENCE_CONTENT_HASH,
    datasetId: 'revenue-guardrail-cents-ac',
    source: 'internal_guardrail',
    citation: 'engine calibration',
    tolerancePct: 100,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'cents/acre',
    edition:
      'baseline calibration review (2026-11-10); internal guardrail, not a USDA margin series',
    applicableRange: 'catalog-implied gross revenue sanity bounds',
    testId: 'recommendation-revenue-band',
    owner: 'scoring',
  },
  {
    constantId: 'tile-install-cost-cents-per-acre',
    source: 'internal_tile_cost_model',
    citation:
      'crop nutrient guidance; engine provisional rate pending verified drainage replacement',
    tolerancePct: 50,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'cents/acre',
    edition: 'contractor range (review 2026-11-10; no dated quote supplied)',
    applicableRange: 'central Iowa tile installation contractor job',
    testId: 'tile-economics-band',
    owner: 'agronomy',
  },
  {
    constantId: 'tile-drainage-coefficient-mm-day',
    source: 'internal_tile_drainage_model',
    citation: 'engine provisional drainage coefficient',
    tolerancePct: 50,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'mm/day',
    edition: 'provisional drainage coefficient (review 2026-11-10)',
    applicableRange: 'full tile system, poorly drained soil',
    testId: 'tile-economics-band',
    owner: 'agronomy',
  },
  {
    constantId: 'fall-anhydrous-max-soil-temp-c',
    source: 'isu_extension',
    citation: 'calendar fall anhydrous window',
    tolerancePct: 5,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'C',
    edition: 'extension guidance named without edition',
    applicableRange: 'fall anhydrous application, soil temperature falling',
    testId: 'nutrient-timing-band',
    owner: 'agronomy',
  },
  {
    constantId: 'pasture-growth-kg-ha-day',
    source: 'internal_forage_model',
    citation: 'pasture growth guidance; pending verified drainage replacement',
    tolerancePct: 50,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'kg/ha/day',
    edition:
      'grazing estimate (review 2026-11-10; no dated forage trial supplied)',
    applicableRange: 'central Iowa pasture peak growth',
    testId: 'pasture-growth-band',
    owner: 'livestock',
  },
  {
    constantId: 'driver-nav-band-ratio',
    source: 'internal_guardrail',
    citation: 'scoring driver guardrails',
    tolerancePct: null,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'ratio',
    edition: 'driver guardrails (review 2026-11-10)',
    applicableRange: 'scripted driver NAV band relative to start',
    testId: 'driver-nav-band',
    owner: 'scoring',
  },
  {
    constantId: 'mature-soybean-moisture-model',
    source: 'internal_harvest_moisture_model',
    citation: 'neutral VPD fallback until humidity is generated',
    tolerancePct: null,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'model assumption',
    edition: 'moisture-model assumption (review 2026-11-10)',
    applicableRange: 'rainless-day drydown before humidity series exist',
    testId: 'harvest-drydown-band',
    owner: 'agronomy',
  },
  {
    constantId: 'floor-priced-seed-cost-share',
    source: 'internal_seed_cost_model',
    citation:
      'moisture-model guidance and provisional fallback for one-cent per-seed ledger floor',
    tolerancePct: 50,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'fraction of gross revenue',
    edition: 'floor-fallback decision reviewed 2026-11-10',
    applicableRange: 'per-seed SKUs priced at the one-cent ledger floor',
    testId: 'crop-margin-band',
    owner: 'agronomy',
  },
  {
    constantId: 'options-average-premium-pct',
    evidenceKind: 'operator-dataset',
    evidenceFile: 'scripts/data/calibration-evidence.json',
    contentHash: OPERATOR_EVIDENCE_CONTENT_HASH,
    datasetId: 'options-average-premium-pct',
    source: 'internal_options_model',
    citation: 'provisional exchange-style option premium schedule',
    tolerancePct: 50,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: '% of strike',
    edition: 'catalog review (2026-11-10)',
    applicableRange: 'corn, soybean and wheat exchange-style options',
    testId: 'options-premium-band',
    owner: 'finance',
  },
  {
    constantId: 'options-average-margin-pct',
    source: 'internal_options_model',
    citation: 'provisional short-option margin schedule',
    tolerancePct: 50,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: '% of strike',
    edition: 'catalog review (2026-11-10)',
    applicableRange: 'short calls and puts on corn, soybean and wheat',
    testId: 'options-margin-band',
    owner: 'finance',
  },
  {
    constantId: 'negotiation-average-concession-pct',
    source: 'internal_negotiation_model',
    citation: 'provisional counterparty concession schedule',
    tolerancePct: 50,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: '%/round',
    edition: 'catalog review (2026-11-10)',
    applicableRange: 'supplier, buyer, landlord and labour profiles',
    testId: 'negotiation-concession-band',
    owner: 'finance',
  },
  {
    constantId: 'negotiation-average-expiry-days',
    source: 'internal_negotiation_model',
    citation: 'provisional offer-expiry schedule',
    tolerancePct: 50,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'days',
    edition: 'catalog review (2026-11-10)',
    applicableRange: 'supplier, buyer, landlord and labour profiles',
    testId: 'negotiation-expiry-band',
    owner: 'finance',
  },
  {
    constantId: 'ecosystem-carbon-credit-price-cents',
    source: 'internal_ecosystem_market_model',
    citation: 'provisional carbon credit price assumption',
    tolerancePct: 75,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'cents/tCO2e',
    edition: 'catalog review (2026-11-10)',
    applicableRange: 'cover-crop carbon programme',
    testId: 'ecosystem-credit-price-band',
    owner: 'finance',
  },
  {
    constantId: 'ecosystem-average-registry-fee-cents-acre',
    source: 'internal_ecosystem_market_model',
    citation: 'provisional registry and verification fees',
    tolerancePct: 75,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'cents/acre',
    edition: 'catalog review (2026-11-10)',
    applicableRange: 'carbon, water-quality and biodiversity programmes',
    testId: 'ecosystem-registry-fee-band',
    owner: 'finance',
  },
  {
    constantId: 'ecosystem-water-quality-credit-price-cents',
    source: 'internal_ecosystem_market_model',
    citation: 'provisional water-quality credit price assumption',
    tolerancePct: 75,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'cents/lb-N',
    edition: 'catalog review (2026-12-28)',
    applicableRange: 'nutrient-management water-quality programme',
    testId: 'ecosystem-water-quality-price-band',
    owner: 'finance',
  },
  {
    constantId: 'ecosystem-biodiversity-credit-price-cents',
    source: 'internal_ecosystem_market_model',
    citation: 'provisional biodiversity habitat credit price assumption',
    tolerancePct: 75,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'cents/habitat-acre-year',
    edition: 'catalog review (2026-12-28)',
    applicableRange: 'pollinator habitat biodiversity programme',
    testId: 'ecosystem-biodiversity-price-band',
    owner: 'finance',
  },
  {
    constantId: 'ecosystem-nitrogen-credit-price-cents',
    source: 'internal_ecosystem_market_model',
    citation: 'provisional nitrogen-efficiency credit price assumption',
    tolerancePct: 75,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'cents/lb-N',
    edition: 'catalog review (2026-12-28)',
    applicableRange: 'nitrogen-efficiency programme',
    testId: 'ecosystem-nitrogen-price-band',
    owner: 'finance',
  },
  {
    constantId: 'ecosystem-carbon-credit-rate-per-acre-year',
    source: 'internal_ecosystem_market_model',
    citation: 'provisional carbon credit yield per acre-year',
    tolerancePct: 75,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'credits/acre-year',
    edition: 'catalog review (2026-12-28)',
    applicableRange: 'cover-crop carbon programme',
    testId: 'ecosystem-carbon-rate-band',
    owner: 'finance',
  },
  {
    constantId: 'ecosystem-water-quality-credit-rate-per-acre-year',
    source: 'internal_ecosystem_market_model',
    citation: 'provisional water-quality credit yield per acre-year',
    tolerancePct: 75,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'credits/acre-year',
    edition: 'catalog review (2026-12-28)',
    applicableRange: 'nutrient-management water-quality programme',
    testId: 'ecosystem-water-quality-rate-band',
    owner: 'finance',
  },
  {
    constantId: 'ecosystem-biodiversity-credit-rate-per-acre-year',
    source: 'internal_ecosystem_market_model',
    citation: 'provisional biodiversity credit yield per acre-year',
    tolerancePct: 75,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'credits/acre-year',
    edition: 'catalog review (2026-12-28)',
    applicableRange: 'pollinator habitat biodiversity programme',
    testId: 'ecosystem-biodiversity-rate-band',
    owner: 'finance',
  },
  {
    constantId: 'ecosystem-nitrogen-credit-rate-per-acre-year',
    source: 'internal_ecosystem_market_model',
    citation: 'provisional nitrogen credit yield per acre-year',
    tolerancePct: 75,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'credits/acre-year',
    edition: 'catalog review (2026-12-28)',
    applicableRange: 'nitrogen-efficiency programme',
    testId: 'ecosystem-nitrogen-rate-band',
    owner: 'finance',
  },
  {
    constantId: 'supply-shock-average-annual-probability',
    source: 'internal_supply_shock_model',
    citation: 'provisional supply-shock annual hazards',
    tolerancePct: 75,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'probability/year',
    edition: 'catalog review (2026-11-10)',
    applicableRange:
      'fuel, fertilizer, parts, grid, bridge and broadband shocks',
    testId: 'supply-shock-hazard-band',
    owner: 'finance',
  },
  {
    constantId: 'supply-shock-average-price-multiplier',
    source: 'internal_supply_shock_model',
    citation: 'provisional supply-shock price multipliers',
    tolerancePct: 50,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'multiplier',
    edition: 'catalog review (2026-11-10)',
    applicableRange: 'active shock price multipliers',
    testId: 'supply-shock-price-band',
    owner: 'finance',
  },
  {
    constantId: 'genetics-average-inbreeding-coefficient',
    source: 'internal_livestock_genetics',
    citation: 'provisional reference-animal genetics',
    tolerancePct: 75,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'fraction',
    edition: 'catalog review (2026-11-10)',
    applicableRange: 'dairy, beef and sheep reference animals',
    testId: 'genetics-inbreeding-band',
    owner: 'livestock',
  },
  {
    constantId: 'genetics-dairy-milk-epd-lb',
    source: 'internal_livestock_genetics',
    citation: 'provisional dairy sire milk EPD',
    tolerancePct: 75,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'lb',
    edition: 'catalog review (2026-11-10)',
    applicableRange: 'dairy reference sire milk EPD',
    testId: 'genetics-epd-band',
    owner: 'livestock',
  },
  {
    constantId: 'climate-drought-annual-probability',
    source: 'user_packet_new_info',
    citation:
      'supplemental research notes P3.3 severe drought return interval 1-in-10',
    tolerancePct: 25,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'probability/year',
    edition: 'packet received 2026-11-06; return interval 1950-2025',
    applicableRange: 'central Iowa multi-year drought regime',
    testId: 'climate-regime-band',
    owner: 'weather',
  },
  {
    constantId: 'climate-average-precipitation-multiplier',
    source: 'internal_climate_model',
    citation: 'provisional climate-regime precipitation multipliers',
    tolerancePct: 50,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'multiplier',
    edition: 'catalog review (2026-11-10)',
    applicableRange: 'neutral, drought, wet and heat regimes',
    testId: 'climate-regime-band',
    owner: 'weather',
  },
  {
    constantId: 'management-zone-average-yield-potential-pct',
    source: 'internal_management_zone_model',
    citation: 'provisional zone productivity templates',
    tolerancePct: 25,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: '%',
    edition: 'catalog review (2026-11-10)',
    applicableRange: 'flat loam, side slope and low wet zone templates',
    testId: 'management-zone-band',
    owner: 'agronomy',
  },
  {
    constantId: 'management-zone-average-slope-span-pct',
    source: 'internal_management_zone_model',
    citation: 'provisional management-zone slope spans',
    tolerancePct: 50,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: '% slope',
    edition: 'catalog review (2026-11-10)',
    applicableRange: 'flat loam, side slope and low wet zone templates',
    testId: 'management-zone-band',
    owner: 'agronomy',
  },
  {
    constantId: 'competitor-average-starting-nav-cents-acre',
    source: 'usda_nass',
    citation: 'land values; USDA NASS Iowa farm real estate value',
    tolerancePct: 25,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'cents/acre',
    edition:
      'USDA NASS Quick Stats (accessed 2026-11-10; dataset year not supplied)',
    applicableRange: 'Story County, Iowa farmland',
    testId: 'competitor-nav-band',
    owner: 'scoring',
  },
  {
    constantId: 'competitor-average-contractor-capacity-pct',
    source: 'internal_competitor_model',
    citation: 'provisional NPC capacity placeholders',
    tolerancePct: 50,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: '%',
    edition: 'catalog review (2026-11-10)',
    applicableRange: 'shared-arena NPC farms',
    testId: 'competitor-capacity-band',
    owner: 'scoring',
  },
  {
    constantId: 'event-average-annual-probability',
    source: 'user_packet_new_info',
    citation: 'supplemental research notes P3.3 extreme-event return intervals',
    tolerancePct: 50,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'probability/year',
    edition: 'packet received 2026-11-06; return intervals 1950-2025',
    applicableRange: 'central Iowa severe-event catalog',
    testId: 'event-hazard-band',
    owner: 'events',
  },
  {
    constantId: 'event-total-annual-hazard',
    source: 'internal_event_model',
    citation: 'independent event-hazard total',
    tolerancePct: 50,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'probability/year',
    edition: 'catalog review (2026-11-10)',
    applicableRange: 'sum of independent catalog event hazards',
    testId: 'event-hazard-band',
    owner: 'events',
  },
  {
    constantId: 'event-catalog-count',
    source: 'internal_event_model',
    citation: 'event breadth',
    tolerancePct: 25,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'events',
    edition: 'catalog review (2026-11-10)',
    applicableRange: 'catalogued event definitions',
    testId: 'event-breadth-band',
    owner: 'events',
  },
  {
    constantId: 'auction-average-neighbour-increment-pct',
    source: 'internal_land_auction_model',
    citation: 'provisional neighbour bid increments',
    tolerancePct: 50,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: '%/bid',
    edition: 'D2 finance calibration review (2026-11-10)',
    applicableRange: 'catalog rent and sale auction lots',
    testId: 'auction-increment-band',
    owner: 'finance',
  },
  {
    constantId: 'insurance-average-coverage-pct',
    evidenceKind: 'operator-dataset',
    evidenceFile: 'scripts/data/calibration-evidence.json',
    contentHash: OPERATOR_EVIDENCE_CONTENT_HASH,
    datasetId: 'insurance-average-coverage-pct',
    source: 'internal_insurance_model',
    citation: 'provisional MPCI coverage levels',
    tolerancePct: 25,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: '% coverage',
    edition: 'D2 finance calibration review (2026-11-10)',
    applicableRange: 'corn and soybean MPCI policies',
    testId: 'insurance-coverage-band',
    owner: 'finance',
  },
  {
    constantId: 'insurance-target-loss-ratio',
    source: 'internal_insurance_model',
    citation: 'provisional insurer loss-ratio target',
    tolerancePct: 20,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'ratio',
    edition: 'D2 finance calibration review (2026-11-10)',
    applicableRange: 'crop insurance underwriting target',
    testId: 'insurance-loss-ratio-band',
    owner: 'finance',
  },
  {
    constantId: 'realism-hail-swath-geometry',
    evidenceKind: 'operator-dataset',
    evidenceFile: 'scripts/data/calibration-evidence.json',
    contentHash: OPERATOR_EVIDENCE_CONTENT_HASH,
    datasetId: 'realism-hail-swath-geometry',
    source: 'internal_grid_weather_model',
    citation:
      'spatial/weather-field.ts; seeded swath half-width 0.05+0.15u, peak 0.35+0.65u',
    tolerancePct: 50,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'fraction of field width',
    edition:
      'POST realism hardening review (2026-11-11); M13-10 external review flagged',
    applicableRange: 'realism_v1 grid hail/drift swaths',
    testId: 'weather-swath-determinism',
    owner: 'realism-grid',
  },
  {
    constantId: 'realism-drift-exposure-factor',
    source: 'internal_grid_weather_model',
    citation:
      'spatial/weather-field.ts; downwind-edge drift exposure below 0.08 x downwind fraction',
    tolerancePct: 50,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'probability',
    edition:
      'POST realism hardening review (2026-11-11); M13-10 external review flagged',
    applicableRange: 'realism_v1 spray drift adjacency proxy',
    testId: 'half-spray-damage-isolation',
    owner: 'realism-agronomy',
  },
  {
    constantId: 'realism-fox-raid-take-rate',
    source: 'internal_husbandry_model',
    citation:
      'livestock.ts free-range fox raids; provisional ceil(head x 0.03) per Night tick',
    tolerancePct: 50,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'share of flock/night',
    edition:
      'POST realism hardening review (2026-11-11); M13-10 external review flagged',
    applicableRange: 'free-range poultry fox-raid events',
    testId: 'predator-proofing-holds-off-fox-raid',
    owner: 'realism-livestock',
  },
  {
    constantId: 'realism-confined-outbreak-mortality',
    source: 'internal_husbandry_model',
    citation:
      'livestock.ts confinement respiratory outbreak; mortality 0.02/365 per head-day, penalty 1',
    tolerancePct: 50,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'deaths/head/day',
    edition:
      'POST realism hardening review (2026-11-11); M13-10 external review flagged',
    applicableRange: 'confined-herd disease outbreaks',
    testId: 'half-flock-exposure-divergence',
    owner: 'realism-livestock',
  },
  {
    constantId: 'realism-range-health-bonus',
    source: 'internal_husbandry_model',
    citation:
      'livestock.ts ranging Night health bonus 0.25 while healthPct < 100',
    tolerancePct: 50,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'health points/night',
    edition:
      'POST realism hardening review (2026-11-11); M13-10 external review flagged',
    applicableRange: 'ranging herds below full health',
    testId: 'free-range-vs-indoor-divergence',
    owner: 'realism-livestock',
  },
  {
    constantId: 'realism-zone-planting-bounds',
    source: 'internal_zone_crop_model',
    citation:
      'crop-zones.ts; populationFactor 0.2..1.5, rowSpacingM 0.15..1.0, frost day 290, GDD/day 12',
    tolerancePct: 25,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'mixed planting bounds',
    edition:
      'POST realism hardening review (2026-11-11); M13-10 external review flagged',
    applicableRange: 'realism_v1 per-zone planting validation',
    testId: 'zone-strip-lifecycle',
    owner: 'realism-cropping',
  },
  {
    constantId: 'realism-zone-safe-moisture-pct',
    source: 'internal_zone_crop_model',
    citation:
      'crop-zones.ts; safe storage moisture ceiling 15.5% for grade gating',
    tolerancePct: 10,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: '% moisture',
    edition:
      'POST realism hardening review (2026-11-11); M13-10 external review flagged',
    applicableRange: 'strip-demo harvest grade gating',
    testId: 'zone-strip-lifecycle',
    owner: 'realism-cropping',
  },
  {
    constantId: 'planting-pumpkin-min-soil-temp-c',
    source: 'internal_calibrated_timing_curve',
    citation:
      'timing-curves.ts PLANTING_SLOPES.pumpkin minSoilTempC = 12 C (60 F warm cucurbit seedbed gate)',
    tolerancePct: 10,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'C',
    edition:
      'provisional warm-season gate; 10 C prompt figure is not the calibrated gate',
    applicableRange: 'pumpkin planting window May 10 - Jun 10',
    testId: 'crops-pumpkin',
    owner: 'realism-cropping',
  },
  {
    constantId: 'manure-profile-nutrient-bands',
    source: 'user_supplied_iowa_framework',
    citation:
      'Plan 29 §B species/storage nutrient values and first-year N bands',
    tolerancePct: 5,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'lb/1,000 gal or lb/ton; fraction of total N',
    edition:
      'Story County / Central Iowa calibrated build, 2024/2025 & 2025/2026',
    applicableRange:
      'swine pit, beef feedlot, dairy slurry, dry poultry litter',
    testId: 'manure-profile-bands',
    owner: 'environmental-systems',
  },
  {
    constantId: 'manure-setback-ft',
    evidenceKind: 'operator-dataset',
    evidenceFile: 'scripts/data/calibration-evidence.json',
    contentHash: OPERATOR_EVIDENCE_CONTENT_HASH,
    datasetId: 'manure-setback-ft',
    source: 'iowa_code_459_567_iac_65',
    citation:
      'Plan 29 §B setbacks: 200 ft high-quality water, 50 ft mitigated, 800 ft Outstanding Iowa Waters',
    tolerancePct: 1,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'ft',
    edition:
      'Iowa Code §459 / 567 IAC Ch. 65 framework, 2024/2025 & 2025/2026 editions',
    applicableRange: 'central Iowa manure application near water and sinkholes',
    testId: 'manure-setback-bands',
    owner: 'environmental-systems',
  },
  {
    constantId: 'manure-winter-spread-rules',
    evidenceKind: 'operator-dataset',
    evidenceFile: 'scripts/data/calibration-evidence.json',
    contentHash: OPERATOR_EVIDENCE_CONTENT_HASH,
    datasetId: 'manure-winter-spread-rules',
    source: 'iowa_code_459_567_iac_65',
    citation:
      'Plan 29 §B winter rules: snow Dec 21-Apr 1, frozen Feb 1-Apr 1, liquid CFO >500 AU, DNR variance',
    tolerancePct: 1,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'crop-year day; cm snow cover; AU',
    edition:
      'Iowa Code §459 / 567 IAC Ch. 65 framework, 2024/2025 & 2025/2026 editions',
    applicableRange: 'central Iowa liquid CFO manure spreading',
    testId: 'manure-winter-rule',
    owner: 'environmental-systems',
  },
  {
    constantId: 'mmp-fee-calendar',
    source: 'iowa_code_459_567_iac_65',
    citation:
      'Plan 29 §B MMP fees, 4-year P-Index/soil tests, 1 sample per 10 acres, 5-year retention',
    tolerancePct: 5,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'cents; years; acres/sample',
    edition:
      'Iowa Code §459 / 567 IAC Ch. 65 framework, 2024/2025 & 2025/2026 editions',
    applicableRange: 'central Iowa CFO design capacity above 500 AU',
    testId: 'mmp-fee-calendar',
    owner: 'environmental-systems',
  },
  {
    constantId: 'contract-fee-bands',
    source: 'user_supplied_elevator_framework',
    citation: 'Plan 29 §C HTA/basis/minimum-price/deferred-pay fee bands',
    tolerancePct: 5,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'cents/bu; cents/bu/month',
    edition:
      'Story County / Central Iowa calibrated build, 2024/2025 & 2025/2026',
    applicableRange: 'elevator forward-family contracts; brokerage excluded',
    testId: 'contract-fee-bands',
    owner: 'marketing',
  },
  {
    constantId: 'rma-crop-profiles',
    evidenceKind: 'operator-dataset',
    evidenceFile: 'scripts/data/calibration-evidence.json',
    contentHash: OPERATOR_EVIDENCE_CONTENT_HASH,
    datasetId: 'rma-crop-profiles',
    source: 'rma_story_county_2025_2026',
    citation:
      'Plan 29 §C RMA RP prices, APH, enterprise premiums and deadlines',
    tolerancePct: 5,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'cents/bu; bu/ac; cents/ac; day-of-year',
    edition: 'Story County 2025/2026 RMA revenue protection',
    applicableRange: 'corn and soybean enterprise units, central Iowa',
    testId: 'rma-crop-profiles',
    owner: 'insurance',
  },
  {
    constantId: 'fsa-2026-reference-prices',
    evidenceKind: 'operator-dataset',
    evidenceFile: 'scripts/data/calibration-evidence.json',
    contentHash: OPERATOR_EVIDENCE_CONTENT_HASH,
    datasetId: 'fsa-2026-reference-prices',
    source: 'fsa_2026_framework',
    citation: 'Plan 29 §C effective reference prices, signup, sequestration',
    tolerancePct: 5,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'cents/bu; day-of-year; percent',
    edition: 'FSA 2026 effective reference prices and program rules',
    applicableRange: 'corn, soybean, wheat, oats; $125k cap, $900k AGI',
    testId: 'fsa-2026-reference-prices',
    owner: 'programs',
  },
  {
    constantId: 'calibrated-program-terms',
    source: 'nrcs_idals_crp_framework',
    citation:
      'Plan 29 §C EQIP/IDALS/CRP rates, caps, terms and reimbursement lag',
    tolerancePct: 5,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'cents/ac; years; days',
    edition: '2024/2025 & 2025/2026 conservation program framework',
    applicableRange: 'Story County / central Iowa cover crops and CRP',
    testId: 'calibrated-program-terms',
    owner: 'programs',
  },
  {
    constantId: 'calibrated-tax-lender-land',
    source: 'irs_usda_finbin_framework',
    citation:
      'Plan 29 §C tax elections, lender limits/triggers, land and FINBIN benchmarks',
    tolerancePct: 5,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'cents; percent; ratio; cents/acre',
    edition: '2025 and 2026 tax years; 2026 FSA lending; FINBIN top-20%',
    applicableRange: 'Story County / central Iowa farm business',
    testId: 'calibrated-tax-lender-land',
    owner: 'finance',
  },
  {
    constantId: 'ames-weather-anchor',
    evidenceKind: 'operator-dataset',
    evidenceFile: 'scripts/data/calibration-evidence.json',
    contentHash: OPERATOR_EVIDENCE_CONTENT_HASH,
    datasetId: 'ames-weather-anchor',
    source: 'noaa_ncei_usw00014933_iem_amw',
    citation: 'Plan 29 §D Ames/ISU Agronomy Farm 1991-2020 normals',
    tolerancePct: 10,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'mm/year; C; days/year; MJ/m2/day',
    edition: 'NOAA NCEI USW00014933 / IEM AMW, 1991-2020 normals',
    applicableRange: '42.03N/-93.62W Story County, Iowa',
    testId: 'ames-weather-anchor',
    owner: 'weather',
  },
  {
    constantId: 'weather-stochastic-bands',
    source: 'user_supplied_weather_framework',
    citation:
      'Plan 29 §D wet/dry Markov transitions, Gamma amounts, spatial decay',
    tolerancePct: 10,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'probability; Gamma shape/scale mm; km; correlation',
    edition: '2024/2025 & 2025/2026 calibrated build',
    applicableRange: 'central Iowa daily weather by meteorological season',
    testId: 'weather-stochastic-bands',
    owner: 'weather',
  },
  {
    constantId: 'calibrated-extreme-bands',
    source: 'user_supplied_extreme_event_framework',
    citation: 'Plan 29 §D return intervals and severity bands for 8 extremes',
    tolerancePct: 10,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'years; fraction; days; lb/bu',
    edition: '2024/2025 & 2025/2026 calibrated build',
    applicableRange: 'central Iowa extremes; heavier packs opt-in',
    testId: 'calibrated-extreme-bands',
    owner: 'events',
  },
  {
    constantId: 'calibrated-moisture-bands',
    source: 'user_supplied_harvest_moisture_framework',
    citation:
      'Plan 29 §D corn/soy targets, VPD drydown, soybean EMC and shatter',
    tolerancePct: 10,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'percent moisture; %/day; kPa; bu/ac',
    edition: '2024/2025 & 2025/2026 calibrated build',
    applicableRange: 'central Iowa corn and soybean harvest drydown',
    testId: 'calibrated-moisture-bands',
    owner: 'harvest',
  },
  {
    constantId: 'calibrated-livestock-baselines',
    source: 'user_supplied_livestock_baselines',
    citation: 'Plan 29 §E species lifecycle baselines and manure rates',
    tolerancePct: 10,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'days; ratio; per day; kg/head/day',
    edition: 'Central Iowa calibrated build, 2024/2025 & 2025/2026',
    applicableRange:
      'swine, feedlot, cow-calf, broiler, layer, sheep enterprises',
    testId: 'calibrated-livestock-baselines',
    owner: 'livestock',
  },
  {
    constantId: 'calibrated-dairy-rules',
    source: 'user_supplied_dairy_framework',
    citation: 'Plan 29 §E Wood lactation, components, SCC and dry-off rules',
    tolerancePct: 10,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'lb/day; days; cents/cwt; cells/mL',
    edition: 'Central Iowa calibrated build, 2024/2025 & 2025/2026',
    applicableRange: 'dairy lactation and milk pricing',
    testId: 'calibrated-dairy-rules',
    owner: 'dairy',
  },
  {
    constantId: 'calibrated-apiary-rules',
    source: 'user_supplied_apiary_framework',
    citation:
      'Plan 29 §E bloom calendar, honey, Varroa, winter loss and contracts',
    tolerancePct: 10,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'month/day; lb/hive; cents; days',
    edition: 'Central Iowa calibrated build, 2024/2025 & 2025/2026',
    applicableRange: 'apiary forage, treatment and economics',
    testId: 'calibrated-apiary-rules',
    owner: 'apiary',
  },
  {
    constantId: 'calibrated-disease-withdrawal',
    source: 'user_supplied_animal_health_framework',
    citation: 'Plan 29 §E ASF/HPAI responses and antibiotic withdrawal clocks',
    tolerancePct: 10,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'miles; days; hours',
    edition: 'Central Iowa calibrated build, 2024/2025 & 2025/2026',
    applicableRange: 'reportable swine/dairy/poultry disease and drug use',
    testId: 'calibrated-disease-withdrawal',
    owner: 'livestock',
  },
  {
    constantId: 'calibrated-machinery-values',
    evidenceKind: 'operator-dataset',
    evidenceFile: 'scripts/data/calibration-evidence.json',
    contentHash: OPERATOR_EVIDENCE_CONTENT_HASH,
    datasetId: 'calibrated-machinery-values',
    source: 'isu_extension_nass_usda_framework',
    citation:
      'Plan 29 §E ISU rates, NASS wage, bin, fuel, GVW, axle and CDL rules',
    tolerancePct: 10,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'cents/hour; cents/bu; gal/bu/pt; lb; miles',
    edition: '2026 ISU custom rates; NASS wage; 2024/2025 & 2025/2026 build',
    applicableRange: 'machinery, labor, bins, drying fuel and road rules',
    testId: 'calibrated-machinery-values',
    owner: 'machinery',
  },
  {
    constantId: 'parcel-transfer-mechanics',
    source: 'user_supplied_land_transaction_framework',
    citation:
      'Plan 29 §F buy/closing, capital gains, flex trigger, 50/50 share, grazing, drainage',
    tolerancePct: 10,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'cents; percent; acres/AUM',
    edition: 'Central Iowa calibrated build, 2024/2025 & 2025/2026',
    applicableRange: 'Story County parcel and lease transactions',
    testId: 'parcel-transfer-mechanics',
    owner: 'land',
  },
  {
    constantId: 'enterprise-scope-all',
    source: 'user_supplied_scalable_tools_framework',
    citation: 'Plan 29 Batch 7 whole-enterprise scope:all for zones and herds',
    tolerancePct: 0,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'scope token',
    edition: 'Central Iowa calibrated build, 2024/2025 & 2025/2026',
    applicableRange:
      'zone and herd tool scope parsing; standard behavior unchanged',
    testId: 'enterprise-scope-all',
    owner: 'tools',
  },
  {
    constantId: 'fish-cents-per-lb',
    source: 'internal_aquaculture_price_model',
    citation:
      'published provisional aquaculture price; catalog price authority',
    tolerancePct: 15,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'cents/lb',
    edition: 'catalog review (2026-11-25); no sourced market series supplied',
    applicableRange: 'central Iowa farm-raised fish lots, USD cents per pound',
    testId: 'fish-price-band',
    owner: 'animal-enterprises',
  },
  {
    constantId: 'perennial-fast-bearing-yield-price',
    source: 'user_supplied_perennial_plan_estimate',
    citation:
      'FAST_BEARING_PERENNIAL_PROVISIONAL; strawberry first-year yield/price band',
    tolerancePct: 50,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'lb/acre; cents/lb',
    edition:
      'plan estimate review 2026-11-26; no sourced variety trial supplied',
    applicableRange: 'first-year strawberry blocks, central Iowa',
    testId: 'final-assets-perennial-provisional',
    owner: 'perennial-blocks',
  },
  {
    constantId: 'market_analyst',
    source: 'published_advice_source_table',
    citation:
      'published advice row accuracy 0.60 / bias 0.10; provisional and unverified',
    tolerancePct: 1,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'probability/fraction',
    edition: 'publishAdviceSources table; provisional band, not calibrated',
    applicableRange:
      'market_analyst paid read on price and grounded market topics',
    testId: 'market-analyst-bands',
    owner: 'information',
  },
  {
    constantId: 'beneficial-lady-beetle-release-band',
    source: 'internal_provisional_band',
    citation: 'BENEFICIAL_PROFILES.lady_beetle; provisional efficacy band',
    tolerancePct: 25,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'fraction; cents/acre; days',
    edition: 'catalog review (2026-11-26); no field efficacy trial supplied',
    applicableRange: 'soybean aphid releases, central Iowa',
    testId: 'biofixes-provisional-provenance',
    owner: 'beneficials',
  },
  {
    constantId: 'beneficial-lacewing-release-band',
    source: 'internal_provisional_band',
    citation: 'BENEFICIAL_PROFILES.lacewing; provisional efficacy band',
    tolerancePct: 25,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'fraction; cents/acre; days',
    edition: 'catalog review (2026-11-26); no field efficacy trial supplied',
    applicableRange: 'soybean aphid and corn rootworm releases, central Iowa',
    testId: 'biofixes-provisional-provenance',
    owner: 'beneficials',
  },
  {
    constantId: 'beneficial-parasitic-wasp-release-band',
    source: 'internal_provisional_band',
    citation: 'BENEFICIAL_PROFILES.parasitic_wasp; provisional efficacy band',
    tolerancePct: 25,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'fraction; cents/acre; days',
    edition: 'catalog review (2026-11-26); no field efficacy trial supplied',
    applicableRange: 'corn rootworm releases, central Iowa',
    testId: 'biofixes-provisional-provenance',
    owner: 'beneficials',
  },
  {
    constantId: 'beneficial-predatory-mite-release-band',
    source: 'internal_provisional_band',
    citation: 'BENEFICIAL_PROFILES.predatory_mite; provisional efficacy band',
    tolerancePct: 25,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'fraction; cents/acre; days',
    edition: 'catalog review (2026-11-26); no field efficacy trial supplied',
    applicableRange:
      'two-spotted spider mite releases on soybean, central Iowa',
    testId: 'biofixes-provisional-provenance',
    owner: 'beneficials',
  },
  {
    constantId: 'beneficial-pirate-bug-release-band',
    source: 'internal_provisional_band',
    citation: 'BENEFICIAL_PROFILES.pirate_bug; provisional efficacy band',
    tolerancePct: 25,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'fraction; cents/acre; days',
    edition: 'catalog review (2026-11-26); no field efficacy trial supplied',
    applicableRange:
      'western flower thrips releases on protected cut flowers, central Iowa',
    testId: 'biofixes-provisional-provenance',
    owner: 'beneficials',
  },
  {
    constantId: 'beneficial-bacillus-subtilis-release-band',
    source: 'internal_provisional_band',
    citation:
      'BENEFICIAL_PROFILES.bacillus_subtilis; provisional efficacy band',
    tolerancePct: 25,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'fraction; cents/acre; days',
    edition: 'catalog review (2026-12-29); no field efficacy trial supplied',
    applicableRange: 'potato late blight releases, central Iowa',
    testId: 'biofixes-provisional-provenance',
    owner: 'beneficials',
  },
  {
    constantId: 'EXCHANGE_FEE_BPS',
    source: 'internal_engine_constant',
    citation: 'src/farmbench/engine/markets.ts#EXCHANGE_FEE_BPS',
    tolerancePct: null,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'basis points',
    edition: 'engine constant inventory (review 2026-12-19)',
    applicableRange: 'commodity exchange fee on notional cents',
    owner: 'markets',
  },
  {
    constantId: 'AUCTION_COMMISSION_RATE',
    source: 'internal_engine_constant',
    citation: 'src/farmbench/engine/machinery.ts#AUCTION_COMMISSION_RATE',
    tolerancePct: null,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'fraction',
    edition: 'engine constant inventory (review 2026-12-19)',
    applicableRange: 'machinery auction commission on gross cents',
    owner: 'machinery',
  },
  {
    constantId: 'MALTING_PREMIUM_CENTS_PER_BU',
    source: 'internal_engine_constant',
    citation:
      'src/farmbench/engine/market-sale-paths.ts#MALTING_PREMIUM_CENTS_PER_BU',
    tolerancePct: null,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'cents/bushel',
    edition: 'engine constant inventory (review 2026-12-19)',
    applicableRange: 'malting premium over the feed barley quote',
    owner: 'marketing',
  },
  {
    constantId: 'NITROGEN_INHIBITOR_CENTS_PER_ACRE',
    source: 'internal_engine_constant',
    citation:
      'src/farmbench/engine/nutrient-timing.ts#NITROGEN_INHIBITOR_CENTS_PER_ACRE',
    tolerancePct: null,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'cents/acre',
    edition: 'engine constant inventory (review 2026-12-29)',
    applicableRange: 'nitrogen stabiliser charge on the treated acres',
    owner: 'nutrients',
  },
  {
    constantId: 'soil_class_yield_mult_A_plus',
    source: 'internal_model',
    citation: 'catalog/data/realism/grading.json#soil_class_yield_mult_A_plus',
    tolerancePct: null,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'fraction',
    edition: 'provisional grading table pending external M9-09 yield review',
    applicableRange: 'A+ soil class yield ceiling',
    owner: 'soil grading',
  },
  {
    constantId: 'soil_class_yield_mult_A',
    source: 'internal_model',
    citation: 'catalog/data/realism/grading.json#soil_class_yield_mult_A',
    tolerancePct: null,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'fraction',
    edition: 'provisional grading table pending external M9-09 yield review',
    applicableRange: 'A soil class yield ceiling',
    owner: 'soil grading',
  },
  {
    constantId: 'soil_class_yield_mult_B_plus',
    source: 'internal_model',
    citation: 'catalog/data/realism/grading.json#soil_class_yield_mult_B_plus',
    tolerancePct: null,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'fraction',
    edition: 'provisional grading table pending external M9-09 yield review',
    applicableRange: 'B+ soil class yield ceiling',
    owner: 'soil grading',
  },
  {
    constantId: 'soil_class_yield_mult_B',
    source: 'internal_model',
    citation: 'catalog/data/realism/grading.json#soil_class_yield_mult_B',
    tolerancePct: null,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'fraction',
    edition: 'provisional grading table pending external M9-09 yield review',
    applicableRange: 'B soil class yield ceiling',
    owner: 'soil grading',
  },
  {
    constantId: 'soil_class_yield_mult_C',
    source: 'internal_model',
    citation: 'catalog/data/realism/grading.json#soil_class_yield_mult_C',
    tolerancePct: null,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'fraction',
    edition: 'provisional grading table pending external M9-09 yield review',
    applicableRange: 'C soil class yield ceiling',
    owner: 'soil grading',
  },
  {
    constantId: 'macro-coupling-betas',
    source: 'internal_parametric_model',
    citation: 'src/farmbench/engine/input-market.ts#MACRO_COUPLING_BETAS',
    tolerancePct: 50,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'share per 1% index move',
    edition:
      'provisional macro-coupling coefficients pending external review (2026-12-28)',
    applicableRange:
      'fertilizer, chemical, diesel, feed and seed input price indices',
    testId: 'macro-coupling-beta-band',
    owner: 'markets',
  },
  ...MARKET_SEASONAL_CALIBRATION_ENTRIES.map((entry) => ({
    constantId: entry.constantId,
    source: 'internal_parametric_model',
    citation:
      'src/farmbench/catalog/market-calibration.ts#MARKET_SEASONAL_CALIBRATION',
    tolerancePct: entry.tolerancePct,
    retrievedAtIso: null,
    url: null,
    confidence: 'low' as const,
    unit: entry.unit,
    edition:
      'provisional seeded seasonal market calibration pending external review (2026-12-31)',
    applicableRange: 'default seeded evening-close model across catalog crops',
    testId: 'market-seasonal-calibration-band',
    owner: 'markets',
  })),
  {
    constantId: 'pest:potato_pvy',
    source: 'internal_parametric_model',
    citation: 'src/farmbench/engine/pests.ts#PEST_PROFILES.potato_pvy',
    tolerancePct: 25,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'fraction; cents/acre; C-day',
    edition: 'provisional profile inventory (review 2026-12-29)',
    applicableRange: 'potato PVY advisory and settlement band, central Iowa',
    testId: 'pests-potato-provisional-diseases',
    owner: 'pests',
  },
  {
    constantId: 'pest:potato_blackleg',
    source: 'internal_parametric_model',
    citation: 'src/farmbench/engine/pests.ts#PEST_PROFILES.potato_blackleg',
    tolerancePct: 25,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
    unit: 'fraction; cents/acre; C-day',
    edition: 'provisional profile inventory (review 2026-12-29)',
    applicableRange:
      'potato blackleg advisory and settlement band, central Iowa',
    testId: 'pests-potato-provisional-diseases',
    owner: 'pests',
  },
];

// @lat: [[marketing-channels#Marketing channels#Fish price catalog authority]]
/**
 * Constant ids for the per-texture soil hydraulic rows generated by
 * `soilTextureWaterSourceRows`.
 */
function soilTextureWaterSourceIds(): string[] {
  const textures = [
    'sand',
    'sandy-loam',
    'loam',
    'silt-loam',
    'clay-loam',
    'clay',
  ] as const;
  return textures.flatMap((key) => [
    `soil-${key}-field-capacity-mm`,
    `soil-${key}-wilting-point-mm`,
    `soil-${key}-hydraulic-conductivity-mm-hr`,
    `soil-${key}-infiltration-capacity-mm`,
  ]);
}

/**
 * Per-texture soil hydraulic rows (field capacity, wilting point, saturated
 * conductivity and infiltration intake) bound to the provisional register, so
 * every texture's derived water properties carry an evidence status.
 */
function soilTextureWaterSourceRows(): SourceRecord[] {
  const textures = [
    { key: 'sand', label: 'sand' },
    { key: 'sandy-loam', label: 'sandy loam' },
    { key: 'loam', label: 'loam' },
    { key: 'silt-loam', label: 'silt loam' },
    { key: 'clay-loam', label: 'clay loam' },
    { key: 'clay', label: 'clay' },
  ] as const;
  return textures.flatMap(({ key, label }) => [
    {
      constantId: `soil-${key}-field-capacity-mm`,
      source: 'usda_nrcs_ssurgo',
      citation: 'supplemental research notes P2.2',
      tolerancePct: 15,
      retrievedAtIso: null,
      url: null,
      confidence: 'low' as const,
      unit: 'mm',
      edition:
        'USDA-NRCS Web Soil Survey (accessed 2026-11-10; component version not supplied)',
      applicableRange: `${label}, 0-15 cm topsoil`,
      testId: 'soil-hydraulic-band',
      owner: 'agronomy',
    },
    {
      constantId: `soil-${key}-wilting-point-mm`,
      source: 'usda_nrcs_ssurgo',
      citation: 'supplemental research notes P2.2',
      tolerancePct: 15,
      retrievedAtIso: null,
      url: null,
      confidence: 'low' as const,
      unit: 'mm',
      edition:
        'USDA-NRCS Web Soil Survey (accessed 2026-11-10; component version not supplied)',
      applicableRange: `${label}, 0-15 cm topsoil`,
      testId: 'soil-hydraulic-band',
      owner: 'agronomy',
    },
    {
      constantId: `soil-${key}-hydraulic-conductivity-mm-hr`,
      source: 'usda_nrcs_ssurgo',
      citation: 'supplemental research notes P2.2',
      tolerancePct: 20,
      retrievedAtIso: null,
      url: null,
      confidence: 'low' as const,
      unit: 'mm/hour',
      edition:
        'USDA-NRCS Web Soil Survey (accessed 2026-11-10; component version not supplied)',
      applicableRange: `${label}, saturated conductivity`,
      testId: 'soil-hydraulic-band',
      owner: 'agronomy',
    },
    {
      constantId: `soil-${key}-infiltration-capacity-mm`,
      source: 'usda_nrcs_ssurgo',
      citation: 'supplemental research notes P2.2',
      tolerancePct: 20,
      retrievedAtIso: null,
      url: null,
      confidence: 'low' as const,
      unit: 'mm/hour',
      edition:
        'USDA-NRCS Web Soil Survey (accessed 2026-11-10; component version not supplied)',
      applicableRange: `${label}, infiltration intake rate`,
      testId: 'soil-hydraulic-band',
      owner: 'agronomy',
    },
  ]);
}

// @lat: [[marketing-channels#Marketing channels#Fish price catalog authority]]
/**
 * Constants the release report must see in the source register. Kept explicit
 * so deleting or renaming a row becomes a visible coverage failure rather than
 * silently shrinking the required set.
 */
export const REQUIRED_SOURCE_CONSTANT_IDS: readonly string[] = [
  'weather-annual-precipitation-mm',
  'weather-july-max-temp-c',
  'forecast-central-80-coverage',
  'soil-silt-loam-field-capacity-mm',
  'soil-silt-loam-wilting-point-mm',
  'soil-silt-loam-hydraulic-conductivity-mm-hr',
  'soil-ph-optimum',
  'soil-n-mineralization-per-day',
  'soil-denitrification-wfps-threshold',
  'corn-mrtn-band-soybean-previous',
  'corn-mrtn-band-corn-previous',
  'manure-profile-nutrient-bands',
  'manure-setback-ft',
  'manure-winter-spread-rules',
  'mmp-fee-calendar',
  'contract-fee-bands',
  'rma-crop-profiles',
  'fsa-2026-reference-prices',
  'calibrated-program-terms',
  'calibrated-tax-lender-land',
  'ames-weather-anchor',
  'weather-stochastic-bands',
  'calibrated-extreme-bands',
  'calibrated-moisture-bands',
  'calibrated-livestock-baselines',
  'calibrated-dairy-rules',
  'calibrated-apiary-rules',
  'calibrated-disease-withdrawal',
  'calibrated-machinery-values',
  'parcel-transfer-mechanics',
  'enterprise-scope-all',
  'corn-gdd-base-c',
  'corn-gdd-upper-c',
  'corn-gdd-to-maturity-c-days',
  'soybean-gdd-to-maturity-c-days',
  'waterlogging-wfps-threshold',
  'flowering-heat-threshold-c',
  'corn-maturity-moisture-pct',
  'corn-field-drydown-pct-per-day',
  'corn-safe-storage-moisture-pct',
  'corn-elevator-drying-gate-pct',
  'corn-elevator-drying-fee-cents-bu-point',
  'soybean-field-drydown-pct-per-day',
  'corn-scale-shrink-pct-per-point',
  'corn-planting-loss-late-pct-per-day',
  'soybean-planting-loss-late-pct-per-day',
  'corn-planting-soil-temp-c',
  'green-snap-wind-threshold-kmh',
  'shatter-loss-base-per-day',
  'revenue-guardrail-cents-ac',
  'floor-priced-seed-cost-share',
  'tile-install-cost-cents-per-acre',
  'tile-drainage-coefficient-mm-day',
  'fall-anhydrous-max-soil-temp-c',
  'pasture-growth-kg-ha-day',
  'fish-cents-per-lb',
  'driver-nav-band-ratio',
  'mature-soybean-moisture-model',
  'options-average-premium-pct',
  'options-average-margin-pct',
  'negotiation-average-concession-pct',
  'negotiation-average-expiry-days',
  'ecosystem-carbon-credit-price-cents',
  'ecosystem-average-registry-fee-cents-acre',
  'ecosystem-water-quality-credit-price-cents',
  'ecosystem-biodiversity-credit-price-cents',
  'ecosystem-nitrogen-credit-price-cents',
  'ecosystem-carbon-credit-rate-per-acre-year',
  'ecosystem-water-quality-credit-rate-per-acre-year',
  'ecosystem-biodiversity-credit-rate-per-acre-year',
  'ecosystem-nitrogen-credit-rate-per-acre-year',
  'supply-shock-average-annual-probability',
  'supply-shock-average-price-multiplier',
  'genetics-average-inbreeding-coefficient',
  'genetics-dairy-milk-epd-lb',
  'climate-drought-annual-probability',
  'climate-average-precipitation-multiplier',
  'management-zone-average-yield-potential-pct',
  'management-zone-average-slope-span-pct',
  'competitor-average-starting-nav-cents-acre',
  'competitor-average-contractor-capacity-pct',
  'event-average-annual-probability',
  'event-total-annual-hazard',
  'event-catalog-count',
  'auction-average-neighbour-increment-pct',
  'insurance-average-coverage-pct',
  'insurance-target-loss-ratio',
  'realism-hail-swath-geometry',
  'realism-drift-exposure-factor',
  'realism-fox-raid-take-rate',
  'realism-confined-outbreak-mortality',
  'realism-range-health-bonus',
  'realism-zone-planting-bounds',
  'realism-zone-safe-moisture-pct',
  'perennial-fast-bearing-yield-price',
  'macro-coupling-betas',
];

/** A source row deliberately outside the required calibration set, with the reason. */
export interface NonRequiredSourceConstant {
  readonly constantId: string;
  readonly reason: string;
}

/** Register rows that intentionally carry no required calibration band. */
export const NON_REQUIRED_SOURCE_CONSTANTS: readonly NonRequiredSourceConstant[] =
  [
    ...MARKET_SEASONAL_CALIBRATION_ENTRIES.map((entry) => ({
      constantId: entry.constantId,
      reason:
        'Internal seeded seasonal market calibration row; provisional rows carry the calibration band and the model is exercised by the market seasonality tests.',
    })),
    ...soilTextureWaterSourceIds()
      .filter((id) => !REQUIRED_SOURCE_CONSTANT_IDS.includes(id))
      .map((constantId) => ({
        constantId,
        reason:
          'Per-texture soil hydraulic proxy row; the silt-loam required band covers the texture-class calibration.',
      })),
    {
      constantId: 'planting-pumpkin-min-soil-temp-c',
      reason:
        'Planting-window timing gate covered by crops-pumpkin; no scalar calibration band applies.',
    },
    {
      constantId: 'market_analyst',
      reason:
        'Advice accuracy and bias bands stay unobserved blockers tracked by the calibration acceptance registry.',
    },
    {
      constantId: 'beneficial-lady-beetle-release-band',
      reason:
        'Provisional efficacy band exercised by biofixes-provisional-provenance; no calibration band applies.',
    },
    {
      constantId: 'beneficial-lacewing-release-band',
      reason:
        'Provisional efficacy band exercised by biofixes-provisional-provenance; no calibration band applies.',
    },
    {
      constantId: 'beneficial-parasitic-wasp-release-band',
      reason:
        'Provisional efficacy band exercised by biofixes-provisional-provenance; no calibration band applies.',
    },
    {
      constantId: 'beneficial-predatory-mite-release-band',
      reason:
        'Provisional efficacy band exercised by biofixes-provisional-provenance; no calibration band applies.',
    },
    {
      constantId: 'beneficial-pirate-bug-release-band',
      reason:
        'Provisional efficacy band exercised by biofixes-provisional-provenance; no calibration band applies.',
    },
    {
      constantId: 'beneficial-bacillus-subtilis-release-band',
      reason:
        'Provisional efficacy band exercised by biofixes-provisional-provenance; no calibration band applies.',
    },
    {
      constantId: 'EXCHANGE_FEE_BPS',
      reason:
        'Engine settlement fee registered from the constant inventory; the inventory binding check covers it, no calibration band applies.',
    },
    {
      constantId: 'AUCTION_COMMISSION_RATE',
      reason:
        'Engine auction commission registered from the constant inventory; the inventory binding check covers it, no calibration band applies.',
    },
    {
      constantId: 'MALTING_PREMIUM_CENTS_PER_BU',
      reason:
        'Engine malting premium registered from the constant inventory; the inventory binding check covers it, no calibration band applies.',
    },
    {
      constantId: 'NITROGEN_INHIBITOR_CENTS_PER_ACRE',
      reason:
        'Engine nitrogen stabiliser charge registered from the constant inventory; the inventory binding check covers it, no calibration band applies.',
    },
    {
      constantId: 'soil_class_yield_mult_A_plus',
      reason:
        'Provisional soil-class yield table entry pending external M9-09 calibration; exposed as provisional provenance, no calibrated band yet.',
    },
    {
      constantId: 'soil_class_yield_mult_A',
      reason:
        'Provisional soil-class yield table entry pending external M9-09 calibration; exposed as provisional provenance, no calibrated band yet.',
    },
    {
      constantId: 'soil_class_yield_mult_B_plus',
      reason:
        'Provisional soil-class yield table entry pending external M9-09 calibration; exposed as provisional provenance, no calibrated band yet.',
    },
    {
      constantId: 'soil_class_yield_mult_B',
      reason:
        'Provisional soil-class yield table entry pending external M9-09 calibration; exposed as provisional provenance, no calibrated band yet.',
    },
    {
      constantId: 'soil_class_yield_mult_C',
      reason:
        'Provisional soil-class yield table entry pending external M9-09 calibration; exposed as provisional provenance, no calibrated band yet.',
    },
    {
      constantId: 'pest:potato_pvy',
      reason:
        'Provisional potato PVY profile pending extension-service calibration; exposed as provisional provenance, no calibrated band yet.',
    },
    {
      constantId: 'pest:potato_blackleg',
      reason:
        'Provisional potato blackleg profile pending extension-service calibration; exposed as provisional provenance, no calibrated band yet.',
    },
  ];

/**
 * Asserts every register row is required for calibration or explicitly
 * non-required, so a new row cannot ship without a band or a recorded reason.
 */
export function assertSourceRegisterRequired(
  records: readonly SourceRecord[],
  requiredConstantIds: readonly string[] = REQUIRED_SOURCE_CONSTANT_IDS,
  nonRequired: readonly NonRequiredSourceConstant[] = NON_REQUIRED_SOURCE_CONSTANTS,
): void {
  const registered = new Set(records.map((record) => record.constantId));
  const required = new Set(requiredConstantIds);
  const nonRequiredIds = new Set(nonRequired.map((entry) => entry.constantId));
  const unaccounted = [...registered].filter(
    (id) => !required.has(id) && !nonRequiredIds.has(id),
  );
  const unregistered = [...required, ...nonRequiredIds].filter(
    (id) => !registered.has(id),
  );
  const overlapping = [...nonRequiredIds].filter((id) => required.has(id));
  const problems: string[] = [];
  if (unaccounted.length > 0) {
    problems.push(`unaccounted register rows: ${unaccounted.join(', ')}`);
  }
  if (unregistered.length > 0) {
    problems.push(`ids missing from the register: ${unregistered.join(', ')}`);
  }
  if (overlapping.length > 0) {
    problems.push(
      `ids both required and non-required: ${overlapping.join(', ')}`,
    );
  }
  if (problems.length > 0) {
    throw new CatalogError(
      `source register required coverage is inconsistent: ${problems.join('; ')}`,
    );
  }
}

/** Validates one source row before it enters the register. */
export function assertSourceRecord(record: SourceRecord): void {
  if (record.constantId.length === 0) {
    throw new CatalogError('source constant id must be non-empty');
  }
  if (record.source.length === 0 || record.citation.length === 0) {
    throw new CatalogError(
      `source ${record.constantId} needs a source and citation`,
    );
  }
  if (
    record.tolerancePct !== null &&
    (!Number.isFinite(record.tolerancePct) || record.tolerancePct < 0)
  ) {
    throw new CatalogError(
      `source ${record.constantId} tolerance is out of range`,
    );
  }
  if (
    record.retrievedAtIso !== null &&
    Number.isNaN(Date.parse(record.retrievedAtIso))
  ) {
    throw new CatalogError(
      `source ${record.constantId} retrieval date is invalid`,
    );
  }
  if (record.url !== null && !/^https?:\/\/\S+$/.test(record.url)) {
    throw new CatalogError(`source ${record.constantId} URL is invalid`);
  }
  if (record.unit !== undefined && record.unit.trim().length === 0) {
    throw new CatalogError(`source ${record.constantId} unit is empty`);
  }
  if (record.testId !== undefined && record.testId.trim().length === 0) {
    throw new CatalogError(`source ${record.constantId} test id is empty`);
  }
}

/** Validates a whole register: rows valid and constant IDs unique. */
export function assertSourceRegister(records: readonly SourceRecord[]): void {
  const seen = new Set<string>();
  for (const record of records) {
    assertSourceRecord(record);
    if (seen.has(record.constantId)) {
      throw new CatalogError(`source register duplicates ${record.constantId}`);
    }
    seen.add(record.constantId);
  }
}

/**
 * Resolves every register citation shaped `src/farmbench/<file>.ts#Symbol`
 * against the shipped source: the file must exist and export the symbol. Rows
 * citing research notes are not path-resolvable and stay with the register
 * review. A phantom source row fails here instead of passing every load check.
 */
export function assertSourceRegisterCitationsResolve(
  rootDirectory: string,
  records: readonly SourceRecord[] = SOURCE_REGISTER,
): void {
  const fileText = new Map<string, string>();
  for (const record of records) {
    const match =
      /^src\/farmbench\/([^#\s]+\.ts)#([A-Za-z_][A-Za-z0-9_]*)$/.exec(
        record.citation,
      );
    if (match === null) continue;
    const file = match[1] as string;
    const symbol = match[2] as string;
    let text = fileText.get(file);
    if (text === undefined) {
      try {
        text = readFileSync(join(rootDirectory, file), 'utf8');
      } catch {
        throw new CatalogError(
          `source ${record.constantId} cites a missing file ${file}`,
        );
      }
      fileText.set(file, text);
    }
    if (
      !new RegExp(
        `export\\s+(?:const|let|function|class|interface|type|enum)\\s+${symbol}\\b`,
      ).test(text)
    ) {
      throw new CatalogError(
        `source ${record.constantId} cites ${file} which does not export ${symbol}`,
      );
    }
  }
}

/** Finds the source row for a constant, or null when untracked. */
export function findSource(
  records: readonly SourceRecord[],
  constantId: string,
): SourceRecord | null {
  return records.find((record) => record.constantId === constantId) ?? null;
}

/** Aggregate coverage of required constants, for gap reporting. */
export function aggregateCoverage(
  records: readonly SourceRecord[],
  requiredConstantIds: readonly string[],
): SourceCoverage {
  const have = new Set(records.map((record) => record.constantId));
  const missing = requiredConstantIds.filter((id) => !have.has(id));
  const required = requiredConstantIds.length;
  const covered = required - missing.length;
  return {
    required,
    covered,
    coveragePct: required === 0 ? 100 : (covered / required) * 100,
    missing,
  };
}

/** Counts verified rows and rows still carrying an explicit URL gap. */
export function summarizeProvenance(records: readonly SourceRecord[]): {
  readonly total: number;
  readonly low: number;
  readonly medium: number;
  readonly high: number;
  readonly withUrl: number;
  readonly withRetrievalDate: number;
  readonly withTolerance: number;
  readonly withUnit: number;
  readonly byEvidenceKind: EvidenceKindCounts;
} {
  const byEvidenceKind: Record<EvidenceKind | 'none', number> = {
    retrieval: 0,
    'operator-dataset': 0,
    'published-reference': 0,
    'internal-model': 0,
    none: 0,
  };
  for (const record of records) {
    byEvidenceKind[record.evidenceKind ?? 'none'] += 1;
  }
  return {
    total: records.length,
    low: records.filter((record) => record.confidence === 'low').length,
    medium: records.filter((record) => record.confidence === 'medium').length,
    high: records.filter((record) => record.confidence === 'high').length,
    withUrl: records.filter((record) => record.url !== null).length,
    withRetrievalDate: records.filter(
      (record) => record.retrievedAtIso !== null,
    ).length,
    withTolerance: records.filter((record) => record.tolerancePct !== null)
      .length,
    withUnit: records.filter((record) => record.unit !== undefined).length,
    byEvidenceKind,
  };
}

export interface SourceRetrievalEvidence {
  readonly constantId: string;
  readonly url: string | null;
  readonly retrievedAtIso: string | null;
  readonly retrievalBacked: boolean;
}

export function retrievalEvidenceFor(
  record: SourceRecord,
): SourceRetrievalEvidence {
  return {
    constantId: record.constantId,
    url: record.url,
    retrievedAtIso: record.retrievedAtIso,
    retrievalBacked: record.url !== null && record.retrievedAtIso !== null,
  };
}

export interface SourceProvenanceEvidence {
  readonly constantId: string;
  readonly evidenceKind: EvidenceKind | null;
  readonly documentBacked: boolean;
}

export interface SourceProvenanceEvidenceOptions {
  readonly requireFor: readonly string[];
}

export function provenanceEvidenceFor(
  record: SourceRecord,
): SourceProvenanceEvidence {
  const documentBacked =
    record.evidenceKind !== undefined &&
    record.evidenceFile !== undefined &&
    record.evidenceFile.trim().length > 0 &&
    (record.evidenceKind !== 'operator-dataset' ||
      (record.datasetId !== undefined && record.datasetId.trim().length > 0));
  return {
    constantId: record.constantId,
    evidenceKind: record.evidenceKind ?? null,
    documentBacked,
  };
}

// @lat: [[provenance-integrity#Provenance and integrity#Cross-linking#Operator evidence content hash]]
export function assertSourceProvenanceEvidence(
  records: readonly SourceRecord[],
  options: SourceProvenanceEvidenceOptions,
): void {
  const byId = new Map(records.map((record) => [record.constantId, record]));
  for (const constantId of options.requireFor) {
    const record = byId.get(constantId);
    if (record === undefined) {
      throw new CatalogError(`source ${constantId} is not registered`);
    }
    if (
      !provenanceEvidenceFor(record).documentBacked &&
      !retrievalEvidenceFor(record).retrievalBacked
    ) {
      throw new CatalogError(`source ${constantId} has no provenance evidence`);
    }
    if (
      record.evidenceKind === 'operator-dataset' &&
      record.contentHash !== OPERATOR_EVIDENCE_CONTENT_HASH
    ) {
      throw new CatalogError(
        `source ${constantId} has no matching operator evidence content hash`,
      );
    }
  }
}
