/** Inventories provisional estimates with an owner and issue per number. */
import { FarmBenchValidationError as CatalogError } from '../core/errors.ts';
import {
  CATALOG_CROP_BASE_PRICES,
  cropBasePriceConstantId,
} from './crop-base-prices.ts';
import { MARKET_SEASONAL_CALIBRATION_ENTRIES } from './market-calibration.ts';

/** Typed leading numeric read of a provisional value string. */
export interface ProvisionalNumericValue {
  /** Leading numeric value parsed from {@link ProvisionalEstimate.value}. */
  readonly number: number;
  /** Measurement unit the register records for the estimate. */
  readonly unit: string;
  /** Original display text, so consumers never lose the full estimate. */
  readonly text: string;
}

export interface ProvisionalEstimate {
  readonly constantId: string;
  readonly value: string;
  readonly owner: string;
  readonly issue: string;
  readonly tolerancePct: number | null;
  /** Measurement unit or unit family, when the number carries one. */
  readonly unit?: string;
  /** Validated leading numeric read of {@link value}, when it has one. */
  readonly numeric?: ProvisionalNumericValue;
  /** Source-register constant this estimate is bound to. */
  readonly sourceId?: string;
  /** Why the estimate has not been replaced by a verified external value. */
  readonly limitation?: string;
}

/** Parses the leading numeric token of a provisional value, if any. */
export function provisionalNumericValue(
  estimate: ProvisionalEstimate,
): ProvisionalNumericValue | null {
  if (estimate.numeric !== undefined) return estimate.numeric;
  const match = /^\s*(-?\d+(?:\.\d+)?)/.exec(estimate.value);
  if (match === null) return null;
  const number = Number(match[1]);
  if (!Number.isFinite(number)) return null;
  return { number, unit: estimate.unit ?? '', text: estimate.value };
}

/** Structured provisional gap exchanged between provisional callers. */
export interface ProvisionalGap {
  readonly total: number;
  readonly tagged: number;
  readonly untagged: readonly string[];
}

/** Provisional. */
function provisional(
  constantId: string,
  value: string,
  owner: string,
  issue: string,
  tolerancePct: number | null,
  unit: string,
  limitation: string,
): ProvisionalEstimate {
  const match = /^\s*(-?\d+(?:\.\d+)?)/.exec(value);
  const numeric =
    match === null
      ? undefined
      : (() => {
          const number = Number(match[1]);
          return Number.isFinite(number)
            ? { number, unit, text: value }
            : undefined;
        })();
  return {
    constantId,
    value,
    owner,
    issue,
    tolerancePct,
    unit,
    ...(numeric === undefined ? {} : { numeric }),
    sourceId: constantId,
    limitation,
  };
}

/**
 * Per-texture soil hydraulic constants (mm field capacity / wilting point,
 * mm/hour saturated conductivity and infiltration intake) so every texture's
 * derived water properties resolve to an evidence status instead of
 * `untracked`. Mirrors `src/farmbench/engine/soil.ts`.
 */
const SOIL_TEXTURE_WATER_EVIDENCE = [
  { texture: 'sand', fc: 90, wp: 25, ksat: 120, infiltration: 30 },
  { texture: 'sandy_loam', fc: 140, wp: 50, ksat: 60, infiltration: 18 },
  { texture: 'loam', fc: 200, wp: 80, ksat: 25, infiltration: 10 },
  { texture: 'silt_loam', fc: 230, wp: 95, ksat: 15, infiltration: 6 },
  { texture: 'clay_loam', fc: 260, wp: 110, ksat: 8, infiltration: 3 },
  { texture: 'clay', fc: 300, wp: 135, ksat: 3, infiltration: 1.5 },
] as const;

/** Generated provisional rows for every texture x water property. */
function soilTextureWaterProvisionalRows(): ProvisionalEstimate[] {
  return SOIL_TEXTURE_WATER_EVIDENCE.flatMap((row) => {
    const id = row.texture.replaceAll('_', '-');
    return [
      provisional(
        `soil-${id}-field-capacity-mm`,
        String(row.fc),
        'agronomy',
        'soil-hydraulics-unverified',
        15,
        'mm',
        'SSURGO component values are not loaded.',
      ),
      provisional(
        `soil-${id}-wilting-point-mm`,
        String(row.wp),
        'agronomy',
        'soil-hydraulics-unverified',
        15,
        'mm',
        'SSURGO component values are not loaded.',
      ),
      provisional(
        `soil-${id}-hydraulic-conductivity-mm-hr`,
        String(row.ksat),
        'agronomy',
        'soil-hydraulics-unverified',
        20,
        'mm/hour',
        'Saturated conductivity is a texture class estimate.',
      ),
      provisional(
        `soil-${id}-infiltration-capacity-mm`,
        String(row.infiltration),
        'agronomy',
        'soil-hydraulics-unverified',
        20,
        'mm/hour',
        'Infiltration intake is a texture class estimate.',
      ),
    ];
  });
}

// @lat: [[catalog-domains#Catalog domains#Registers and realism data]]
// @lat: [[crops#Crops and soil#Orchard and perennial husbandry#Block profiles and paid care]]
/**
 * Known provisional numbers shipped in code and catalogs. Every entry names
 * its owner area, tracking issue and source-register binding so no estimate
 * stays untagged or disconnected from its evidence status.
 */
/**
 * One provisional row per catalog crop base price so a quoted base price
 * resolves to a register entry with an owner, tolerance and limitation
 * instead of a bare `catalog:<crop>#provenance.economics` JSON pointer.
 */
function cropBasePriceProvisionalRows(): ProvisionalEstimate[] {
  return CATALOG_CROP_BASE_PRICES.map((row) =>
    provisional(
      cropBasePriceConstantId(row.cropId),
      String(row.amountCents),
      'markets',
      'crop-base-price-estimate',
      20,
      `cents/${row.unit}`,
      `Catalog base price from catalog/data/crops/${row.cropId}.json provenance.economics (estimate/low) pending a sourced market quote.`,
    ),
  );
}

export const PROVISIONAL_REGISTER: readonly ProvisionalEstimate[] = [
  provisional(
    'weather-annual-precipitation-mm',
    '805 mm/year from monthly normals',
    'weather',
    'weather-normals-unverified',
    15,
    'mm/year',
    'Normal period and station dataset have no recorded URL.',
  ),
  provisional(
    'weather-july-max-temp-c',
    '30 C normal maximum',
    'weather',
    'weather-normals-unverified',
    10,
    'C',
    'Normal table is a simplified central-Iowa approximation.',
  ),
  provisional(
    'forecast-central-80-coverage',
    '0.05 + 0.12 x horizon error scale',
    'weather',
    'forecast-skill-unverified',
    10,
    'fraction',
    'No real forecast archive or skill curve is registered.',
  ),
  ...soilTextureWaterProvisionalRows(),
  provisional(
    'soil-ph-optimum',
    '6.0-7.0',
    'agronomy',
    'soil-chemistry-unverified',
    10,
    'pH',
    'PM 1688 edition and source URL are not recorded.',
  ),
  provisional(
    'soil-n-mineralization-per-day',
    '0.005/day at 20 C',
    'agronomy',
    'soil-chemistry-unverified',
    25,
    'fraction/day',
    'Packet rates are not reconciled to an edition or URL.',
  ),
  provisional(
    'soil-denitrification-wfps-threshold',
    '0.60 WFPS in code',
    'agronomy',
    'soil-chemistry-unverified',
    15,
    'fraction WFPS',
    'Model threshold differs from the packet near-saturation rule.',
  ),
  provisional(
    'corn-mrtn-band-soybean-previous',
    '135-160 lb N/ac (MRTN 148)',
    'agronomy',
    'nitrogen-rate-unverified',
    15,
    'lb N/ac',
    'CROP 3073/CNRC Iowa State Edition 2024/2025 at N:corn ratio 0.10; band test pending publication gate.',
  ),
  provisional(
    'corn-mrtn-band-corn-previous',
    '185-218 lb N/ac (MRTN 202)',
    'agronomy',
    'nitrogen-rate-unverified',
    15,
    'lb N/ac',
    'CROP 3073/CNRC Iowa State Edition 2024/2025 at N:corn ratio 0.10; band test pending publication gate.',
  ),
  provisional(
    'corn-gdd-base-c',
    '10',
    'agronomy',
    'crop-phenology-unverified',
    5,
    'C',
    'Packet value has no direct source URL.',
  ),
  provisional(
    'corn-gdd-upper-c',
    '30',
    'agronomy',
    'crop-phenology-unverified',
    5,
    'C',
    'Packet value has no direct source URL.',
  ),
  provisional(
    'corn-gdd-to-maturity-c-days',
    '1425 in catalog; packet 2450-2700',
    'agronomy',
    'crop-phenology-unverified',
    15,
    'C-days',
    'Degree-day convention differs between catalog and packet.',
  ),
  provisional(
    'soybean-gdd-to-maturity-c-days',
    '1200 in catalog; packet 2200-2500',
    'agronomy',
    'crop-phenology-unverified',
    15,
    'C-days',
    'Degree-day convention differs between catalog and packet.',
  ),
  provisional(
    'waterlogging-wfps-threshold',
    '0.85 WFPS',
    'agronomy',
    'stress-thresholds-unverified',
    10,
    'fraction WFPS',
    'Stress onset has no source-specific validation.',
  ),
  provisional(
    'flowering-heat-threshold-c',
    '30-38 C by crop group',
    'agronomy',
    'stress-thresholds-unverified',
    10,
    'C',
    'Grouped flowering-heat thresholds live in FLOWERING_HEAT_RULES; no single value matches every group.',
  ),
  provisional(
    'corn-maturity-moisture-pct',
    '30-35%',
    'agronomy',
    'harvest-moisture-unverified',
    15,
    '% moisture',
    'Crop Progress dataset year and URL are not recorded.',
  ),
  provisional(
    'corn-field-drydown-pct-per-day',
    '0.5-0.8%/day',
    'agronomy',
    'harvest-moisture-unverified',
    20,
    '% moisture/day',
    'PM 1563 edition and local observations are absent.',
  ),
  provisional(
    'corn-safe-storage-moisture-pct',
    '13-15%',
    'agronomy',
    'harvest-moisture-unverified',
    10,
    '% moisture',
    'USDA storage guidance is named without an edition.',
  ),
  provisional(
    'corn-elevator-drying-gate-pct',
    '15%',
    'agronomy',
    'harvest-moisture-unverified',
    10,
    '% moisture',
    'Local elevator schedule has no dated URL.',
  ),
  provisional(
    'corn-elevator-drying-fee-cents-bu-point',
    '4-8 cents/bu/point; midpoint used',
    'agronomy',
    'harvest-moisture-unverified',
    25,
    'cents/bu/moisture point',
    'A3-10 edition and local fee schedule are absent.',
  ),
  provisional(
    'aeration-exchange-rate-per-hour',
    '0.1',
    'agronomy',
    'aeration-physics-unverified',
    50,
    '1/hour',
    'Air-exchange rate is an internal storage assumption with no fan/CFM measurement.',
  ),
  provisional(
    'aeration-fan-cost-cents-per-hour',
    '120',
    'agronomy',
    'energy-price-unverified',
    50,
    'cents/hour',
    'Flat provisional energy price, not a measured fan curve.',
  ),
  provisional(
    'soybean-field-drydown-pct-per-day',
    '1.0-1.5%/day',
    'agronomy',
    'harvest-moisture-unverified',
    20,
    '% moisture/day',
    'PM 1563 edition and local observations are absent.',
  ),
  provisional(
    'corn-scale-shrink-pct-per-point',
    '1.3-1.4%; midpoint used',
    'agronomy',
    'harvest-moisture-unverified',
    15,
    '% shrink/moisture point',
    'Local elevator shrink schedule has no dated URL.',
  ),
  provisional(
    'corn-planting-loss-late-pct-per-day',
    '0.009/day',
    'agronomy',
    'planting-timing-unverified',
    25,
    'fraction/day',
    'Extension planting-date slope has no edition or URL.',
  ),
  provisional(
    'soybean-planting-loss-late-pct-per-day',
    '0.007/day',
    'agronomy',
    'planting-timing-unverified',
    25,
    'fraction/day',
    'Extension slope exceeds the packet range and lacks a URL.',
  ),
  provisional(
    'corn-planting-soil-temp-c',
    '10 C',
    'agronomy',
    'planting-timing-unverified',
    10,
    'C',
    'PM 1688 edition and URL are absent.',
  ),
  provisional(
    'green-snap-wind-threshold-kmh',
    '90 km/hour',
    'agronomy',
    'planting-timing-unverified',
    15,
    'km/hour',
    'Packet threshold has no source URL.',
  ),
  provisional(
    'shatter-loss-base-per-day',
    '0.004/day at safe moisture',
    'agronomy',
    'planting-timing-unverified',
    30,
    'fraction/day',
    'Shatter loss slope is an unsourced model estimate.',
  ),
  provisional(
    'revenue-guardrail-cents-ac',
    '2500-1000000 cents/ac',
    'scoring',
    'external-review-pending',
    100,
    'cents/acre',
    'Guardrails are broad internal sanity bounds, not USDA margins.',
  ),
  provisional(
    'tile-install-cost-cents-per-acre',
    '95000/ac',
    'agronomy',
    'drainage-pasture-provisional',
    50,
    'cents/acre',
    'Contractor rate is an estimate pending sourced replacement.',
  ),
  provisional(
    'tile-drainage-coefficient-mm-day',
    '12',
    'agronomy',
    'drainage-pasture-provisional',
    50,
    'mm/day',
    'Drainage coefficient is a provisional engine value.',
  ),
  provisional(
    'fall-anhydrous-max-soil-temp-c',
    '10 C',
    'agronomy',
    'nitrogen-rate-unverified',
    5,
    'C',
    'Extension guidance is named without edition or URL.',
  ),
  provisional(
    'pasture-growth-kg-ha-day',
    '45 peak',
    'livestock',
    'drainage-pasture-provisional',
    50,
    'kg/ha/day',
    'Peak growth is an estimate pending sourced replacement.',
  ),
  provisional(
    'driver-nav-band-ratio',
    '0.5-3 by driver',
    'scoring',
    'drainage-pasture-provisional',
    null,
    'ratio',
    'Driver NAV bands are internal guardrails.',
  ),
  provisional(
    'mature-soybean-moisture-model',
    'neutral VPD fallback',
    'agronomy',
    'harvest-moisture-unverified',
    null,
    'model assumption',
    'Humidity is not generated, so VPD is assumed neutral.',
  ),
  provisional(
    'floor-priced-seed-cost-share',
    '0.10 of gross revenue',
    'agronomy',
    'external-review-pending',
    50,
    'fraction of gross revenue',
    'Whole-cent per-seed ledger pricing cannot represent sub-cent seed cost, so the fallback share is unsourced.',
  ),
  provisional(
    'options-average-premium-pct',
    '3-6% of strike',
    'finance',
    'external-review-pending',
    50,
    '% of strike',
    'Premium schedule is an internal options model, not an exchange quote.',
  ),
  provisional(
    'options-average-margin-pct',
    '10-22% of strike',
    'finance',
    'external-review-pending',
    50,
    '% of strike',
    'Short-option margin schedule is an internal model assumption.',
  ),
  provisional(
    'negotiation-average-concession-pct',
    '35-75%/round',
    'finance',
    'external-review-pending',
    50,
    '%/round',
    'Counterparty concession schedules have no sourced negotiation study.',
  ),
  provisional(
    'negotiation-average-expiry-days',
    '3-14 days',
    'finance',
    'external-review-pending',
    50,
    'days',
    'Offer expiry windows are internal counterparty assumptions.',
  ),
  provisional(
    'ecosystem-carbon-credit-price-cents',
    '1800 cents/tCO2e',
    'finance',
    'external-review-pending',
    75,
    'cents/tCO2e',
    'Carbon price is a placeholder without a registry or market quote.',
  ),
  provisional(
    'ecosystem-average-registry-fee-cents-acre',
    '250-400 cents/acre',
    'finance',
    'external-review-pending',
    75,
    'cents/acre',
    'Registry and verification fees are internal programme estimates.',
  ),
  provisional(
    'ecosystem-water-quality-credit-price-cents',
    '900 cents/lb-N',
    'finance',
    'external-review-pending',
    75,
    'cents/lb-N',
    'Water-quality credit price is a placeholder without a market quote.',
  ),
  provisional(
    'ecosystem-biodiversity-credit-price-cents',
    '2200 cents/habitat-acre-year',
    'finance',
    'external-review-pending',
    75,
    'cents/habitat-acre-year',
    'Biodiversity credit price is a placeholder without a market quote.',
  ),
  provisional(
    'ecosystem-nitrogen-credit-price-cents',
    '1200 cents/lb-N',
    'finance',
    'external-review-pending',
    75,
    'cents/lb-N',
    'Nitrogen credit price is a placeholder without a market quote.',
  ),
  provisional(
    'ecosystem-carbon-credit-rate-per-acre-year',
    '0.35 credits/acre-year',
    'finance',
    'external-review-pending',
    75,
    'credits/acre-year',
    'Carbon credit yield is an internal agronomic model assumption.',
  ),
  provisional(
    'ecosystem-water-quality-credit-rate-per-acre-year',
    '12 credits/acre-year',
    'finance',
    'external-review-pending',
    75,
    'credits/acre-year',
    'Water-quality credit yield is an internal agronomic model assumption.',
  ),
  provisional(
    'ecosystem-biodiversity-credit-rate-per-acre-year',
    '1 credit/acre-year',
    'finance',
    'external-review-pending',
    75,
    'credits/acre-year',
    'Biodiversity credit yield is an internal habitat model assumption.',
  ),
  provisional(
    'ecosystem-nitrogen-credit-rate-per-acre-year',
    '8 credits/acre-year',
    'finance',
    'external-review-pending',
    75,
    'credits/acre-year',
    'Nitrogen credit yield is an internal agronomic model assumption.',
  ),
  provisional(
    'supply-shock-average-annual-probability',
    '0.03-0.10/year',
    'finance',
    'external-review-pending',
    75,
    'probability/year',
    'Shock hazards are model estimates, not a fitted frequency series.',
  ),
  provisional(
    'supply-shock-average-price-multiplier',
    '1.0-1.8x',
    'finance',
    'external-review-pending',
    50,
    'multiplier',
    'Shock price multipliers are internal scenario assumptions.',
  ),
  provisional(
    'genetics-average-inbreeding-coefficient',
    '0.01-0.03',
    'livestock',
    'genetics-estimates-unverified',
    75,
    'fraction',
    'Reference-animal EPDs and inbreeding values are placeholders.',
  ),
  provisional(
    'genetics-dairy-milk-epd-lb',
    '900-1200 lb',
    'livestock',
    'genetics-estimates-unverified',
    75,
    'lb',
    'Dairy milk EPD is a reference placeholder, not a breed association release.',
  ),
  provisional(
    'climate-drought-annual-probability',
    '0.12/year against packet 1-in-10',
    'weather',
    'weather-normals-unverified',
    25,
    'probability/year',
    'Packet return interval is named without a station dataset or URL.',
  ),
  provisional(
    'climate-average-precipitation-multiplier',
    '0.70-1.35x by regime',
    'weather',
    'weather-normals-unverified',
    50,
    'multiplier',
    'Regime multipliers are internal scenario assumptions.',
  ),
  provisional(
    'management-zone-average-yield-potential-pct',
    '78-105% by template',
    'agronomy',
    'soil-chemistry-unverified',
    25,
    '%',
    'Zone productivity templates are not tied to SSURGO components.',
  ),
  provisional(
    'management-zone-average-slope-span-pct',
    '0-8% by template',
    'agronomy',
    'soil-chemistry-unverified',
    50,
    '% slope',
    'Zone slope spans are template assumptions pending soil survey review.',
  ),
  provisional(
    'competitor-average-starting-nav-cents-acre',
    '500000-1000000 cents/acre',
    'scoring',
    'external-review-pending',
    25,
    'cents/acre',
    'Competitor NAV uses a named NASS land-value source without a dataset year.',
  ),
  provisional(
    'competitor-average-contractor-capacity-pct',
    '10-55% by competitor',
    'scoring',
    'external-review-pending',
    50,
    '%',
    'NPC contractor capacity is an internal arena assumption.',
  ),
  provisional(
    'competitor-npc-annual-nav-return-bps',
    '-5000 to 35000 bps/year',
    'scoring',
    'external-review-pending',
    50,
    'bps/year',
    'NPC daily returns are an internal arena model with a bounded market term; no benchmark exists.',
  ),
  provisional(
    'event-average-annual-probability',
    '0.03-0.25/year',
    'events',
    'event-probability-unverified',
    50,
    'probability/year',
    'Event hazards are partially anchored to packet return intervals only.',
  ),
  provisional(
    'event-total-annual-hazard',
    '2.49/year',
    'events',
    'event-probability-unverified',
    50,
    'probability/year',
    'Independent-hazard total is a catalog arithmetic check, not a fitted series.',
  ),
  provisional(
    'event-catalog-count',
    '27 events',
    'events',
    'event-probability-unverified',
    25,
    'events',
    'Breadth count is a catalog completeness target, not a calibrated value.',
  ),
  provisional(
    'auction-average-neighbour-increment-pct',
    '3-5% per bid',
    'finance',
    'external-review-pending',
    50,
    '%/bid',
    'Neighbour bid increments are an internal auction model assumption.',
  ),
  provisional(
    'insurance-average-coverage-pct',
    '70% coverage',
    'finance',
    'external-review-pending',
    25,
    '% coverage',
    'MPCI coverage level is a placeholder without a policy quote.',
  ),
  provisional(
    'insurance-target-loss-ratio',
    '0.85 target loss ratio',
    'finance',
    'external-review-pending',
    20,
    'ratio',
    'Insurer loss-ratio target is an internal underwriting assumption.',
  ),
  provisional(
    'realism-hail-swath-geometry',
    'half-width 0.05+0.15u, peak 0.35+0.65u',
    'realism-grid',
    'realism-geometry-unverified',
    50,
    'fraction of field width',
    'Seeded swath shape is an internal grid-weather assumption; no external hail-swath climatology retrieved.',
  ),
  provisional(
    'realism-drift-exposure-factor',
    '0.08 x downwind fraction',
    'realism-agronomy',
    'realism-geometry-unverified',
    50,
    'probability',
    'Downwind-edge drift exposure is a farm-wide adjacency proxy, not a measured drift curve.',
  ),
  provisional(
    'realism-fox-raid-take-rate',
    'ceil(head x 0.03) per Night tick',
    'realism-livestock',
    'realism-geometry-unverified',
    50,
    'share of flock/night',
    'Free-range raid take rate is a provisional husbandry assumption without predator-loss records.',
  ),
  provisional(
    'realism-confined-outbreak-mortality',
    '0.02/365 per head-day',
    'realism-livestock',
    'realism-geometry-unverified',
    50,
    'deaths/head/day',
    'Confined outbreak mortality is a provisional disease assumption without trial data.',
  ),
  provisional(
    'realism-range-health-bonus',
    '0.25 per Night tick',
    'realism-livestock',
    'realism-geometry-unverified',
    50,
    'health points/night',
    'Ranging health bonus is a provisional welfare assumption without comparative trial data.',
  ),
  provisional(
    'realism-zone-planting-bounds',
    'population 0.2..1.5, rows 0.15..1.0 m, frost day 290, 12 GDD/day',
    'realism-cropping',
    'realism-geometry-unverified',
    25,
    'mixed planting bounds',
    'Zone planting validation bounds are internal defaults without extension rate-trial sourcing.',
  ),
  provisional(
    'realism-zone-safe-moisture-pct',
    '15.5% moisture ceiling',
    'realism-cropping',
    'realism-geometry-unverified',
    10,
    '% moisture',
    'Strip-demo grade moisture ceiling is a provisional handling assumption.',
  ),
  provisional(
    'manure-profile-nutrient-bands',
    'swine 50/35/30, beef 15/10/12, dairy 24/12/22, poultry 60/55/40 lb N/P2O5/K2O',
    'environmental-systems',
    'manure-profile-unverified',
    5,
    'lb/1,000 gal or lb/ton',
    'Profile analyses and first-year N bands are user-supplied plan values pending independent review.',
  ),
  provisional(
    'manure-setback-ft',
    '200 ft high-quality water, 50 ft mitigated, 800 ft Outstanding Iowa Waters',
    'environmental-systems',
    'manure-setback-unverified',
    1,
    'ft',
    'Setback distances follow the supplied Iowa Code framework without an external retrieval.',
  ),
  provisional(
    'manure-winter-spread-rules',
    'snow Dec21-Apr1, frozen Feb1-Apr1, liquid CFO above 500 AU, DNR variance',
    'environmental-systems',
    'manure-winter-unverified',
    1,
    'crop-year day; cm; AU',
    'Winter spreading windows and CFO applicability follow the supplied framework without an external retrieval.',
  ),
  provisional(
    'mmp-fee-calendar',
    '$250 initial + $250 construction at 1000 AU, $0.15/AU, 4-year updates, 5-year retention',
    'environmental-systems',
    'mmp-calendar-unverified',
    5,
    'cents; years; acres/sample',
    'MMP fees and filing cadence follow the supplied Iowa Code framework without an external retrieval.',
  ),
  provisional(
    'contract-fee-bands',
    'HTA 2-4c lock, 3-5c roll, 10-15c shortfall; basis 0-2c; min-price 15-30c + 4c; DP 5c/bu/month',
    'marketing',
    'contract-fees-unverified',
    5,
    'cents/bu',
    'Elevator contract fee bands are plan-supplied calibrated ranges pending independent review.',
  ),
  provisional(
    'rma-crop-profiles',
    'corn 462/475c & 205 bu APH; soy 1109/1263c & 62 bu APH; premiums by coverage',
    'insurance',
    'rma-profiles-unverified',
    5,
    'cents/bu; bu/ac; cents/ac',
    'RMA RP prices, APH and enterprise premiums are plan-supplied without an external retrieval.',
  ),
  provisional(
    'fsa-2026-reference-prices',
    'corn 442c, soy 1071c, wheat 635c, oats 240c; 5.7% sequestration',
    'programs',
    'fsa-prices-unverified',
    5,
    'cents/bu; percent',
    'FSA 2026 reference prices and sequestration follow the supplied framework.',
  ),
  provisional(
    'calibrated-program-terms',
    'EQIP 34-42c/ac 3yr; IDALS 25c/ac to 160ac; CRP 245-290c/ac Oct',
    'programs',
    'program-terms-unverified',
    5,
    'cents/ac; years',
    'Conservation program terms are plan-supplied calibrated bands pending review.',
  ),
  provisional(
    'calibrated-tax-lender-land',
    '179 cap 12200/phaseout 30500; bonus 40/20%; rent 270c/ac; NFI 120-180c/ac',
    'finance',
    'finance-bands-unverified',
    5,
    'cents; percent; cents/acre',
    'Tax, lender and land benchmark values are plan-supplied calibrated bands pending review.',
  ),
  provisional(
    'ames-weather-anchor',
    '959.0 mm/37.75 in, 9.2 C/48.6 F, 101.8 wet days, 15.3 MJ, 3.2 mm ET0',
    'weather',
    'weather-anchor-unverified',
    10,
    'mm; C; days; MJ/m2/day',
    'Ames station anchor and normals are plan-supplied without a retrieved station dataset.',
  ),
  provisional(
    'weather-stochastic-bands',
    'Markov 0.26/0.48 MAM to 0.15/0.35 DJF; Gamma 0.65/18.2 and 0.88/9.5; exp(-d/8.5)',
    'weather',
    'weather-stochastic-unverified',
    10,
    'probability; mm; km',
    'Stochastic weather structure is plan-supplied; the live generator keeps its legacy draws.',
  ),
  provisional(
    'calibrated-extreme-bands',
    '8 extremes with 1-in-3 to 1-in-20 returns and calibrated impact bands',
    'events',
    'extreme-bands-unverified',
    10,
    'years; fraction; days',
    'Extreme return intervals and impact bands are plan-supplied; heavier packs are opt-in.',
  ),
  provisional(
    'calibrated-moisture-bands',
    'corn 15%/18-26%, soy 13%/11-16%; VPD 1.2/0.4 kPa; shatter 0.5 bu/ac below 11%',
    'harvest',
    'moisture-bands-unverified',
    10,
    'percent; %/day; kPa; bu/ac',
    'Moisture and drydown bands are plan-supplied; the live VPD path remains legacy.',
  ),
  provisional(
    'calibrated-livestock-baselines',
    'FCR 1.8-6.5, market 63-2920 days, mortality and manure per species',
    'livestock',
    'livestock-baselines-unverified',
    10,
    'days; ratio; per day; kg/head/day',
    'Species lifecycle baselines are plan-supplied without an external retrieval.',
  ),
  provisional(
    'calibrated-dairy-rules',
    'Wood Y=a*t^b*e^-ct, peak 85-100 d50-60, RHA 24500-26500, III 1750-1950c',
    'dairy',
    'dairy-rules-unverified',
    10,
    'lb/day; days; cents/cwt',
    'Dairy lactation, component and SCC rules are plan-supplied.',
  ),
  provisional(
    'calibrated-apiary-rules',
    '4 bloom windows, 55-75 lb surplus, Varroa 800c 56d, loss 25-35%',
    'apiary',
    'apiary-rules-unverified',
    10,
    'month/day; lb; cents; days',
    'Apiary calendar and economics are plan-supplied without an external retrieval.',
  ),
  provisional(
    'calibrated-disease-withdrawal',
    'ASF 3mi/30d, HPAI 14d hold and 6.2mi depop, injectable 18-28d',
    'livestock',
    'disease-withdrawal-unverified',
    10,
    'miles; days; hours',
    'Disease responses and withdrawal clocks follow the supplied framework.',
  ),
  provisional(
    'calibrated-machinery-values',
    'wage 1910c+12-15%, bin 400-550c/bu, fuel 0.018-0.022, GVW 80000 lb',
    'machinery',
    'machinery-values-unverified',
    10,
    'cents/hour; cents/bu; lb',
    'Machinery, labor and transport values are plan-supplied.',
  ),
  provisional(
    'parcel-transfer-mechanics',
    'closing 2%, 50/50 share, flex trigger bonus, grazing ac/AUM, drainage 5-25c/ac',
    'land',
    'parcel-transfer-unverified',
    10,
    'cents; percent',
    'Parcel and grazing mechanics are plan-supplied; exclusions have no representation.',
  ),
  provisional(
    'enterprise-scope-all',
    'scope:all maps to whole-field and whole-herd parsing',
    'tools',
    'enterprise-scope-unverified',
    0,
    'scope token',
    'Whole-enterprise scope is additive; standard behavior is bit-identical.',
  ),
  provisional(
    'fish-cents-per-lb',
    '500',
    'animal-enterprises',
    'fish-price-unverified',
    15,
    'cents/lb',
    'Published provisional aquaculture price, recalibrated so a carefully managed pond clears a positive margin over fingerling, feed and care costs; the catalog is the single price authority.',
  ),
  provisional(
    'beneficial-lady-beetle-release-band',
    'efficacy 0.35; 1800 cents/acre; 30 days',
    'beneficials',
    'beneficial-efficacy-unverified',
    25,
    'fraction; cents/acre; days',
    'Extension-service band only; no field-release efficacy trial is registered.',
  ),
  provisional(
    'beneficial-lacewing-release-band',
    'efficacy 0.30; 2200 cents/acre; 35 days',
    'beneficials',
    'beneficial-efficacy-unverified',
    25,
    'fraction; cents/acre; days',
    'Extension-service band only; no field-release efficacy trial is registered.',
  ),
  provisional(
    'beneficial-parasitic-wasp-release-band',
    'efficacy 0.40; 2600 cents/acre; 25 days',
    'beneficials',
    'beneficial-efficacy-unverified',
    25,
    'fraction; cents/acre; days',
    'Extension-service band only; no field-release efficacy trial is registered.',
  ),
  provisional(
    'beneficial-predatory-mite-release-band',
    'efficacy 0.25; 2000 cents/acre; 28 days',
    'beneficials',
    'beneficial-efficacy-unverified',
    25,
    'fraction; cents/acre; days',
    'Extension-service band only; no field-release efficacy trial is registered.',
  ),
  provisional(
    'beneficial-pirate-bug-release-band',
    'efficacy 0.28; 2400 cents/acre; 26 days',
    'beneficials',
    'beneficial-efficacy-unverified',
    25,
    'fraction; cents/acre; days',
    'Extension-service band only; no field-release efficacy trial is registered.',
  ),
  provisional(
    'beneficial-bacillus-subtilis-release-band',
    'efficacy 0.30; 2600 cents/acre; 21 days',
    'beneficials',
    'beneficial-efficacy-unverified',
    25,
    'fraction; cents/acre; days',
    'Extension-service band only; no field-release efficacy trial is registered.',
  ),
  provisional(
    'planting-pumpkin-min-soil-temp-c',
    '12 C warm cucurbit seedbed gate',
    'realism-cropping',
    'pumpkin-planting-timing-unverified',
    10,
    'C',
    'Timing curve is a provisional warm-season gate; no field trial is registered.',
  ),
  provisional(
    'market_analyst',
    'accuracy 0.60; bias 0.10',
    'information',
    'published-advice-skill-unverified',
    1,
    'probability/fraction',
    'Published advice row has no calibrated skill sample in the register.',
  ),
  provisional(
    'perennial-fast-bearing-yield-price',
    'strawberry first-year yield 14000 lb/acre; price 110 cents/lb',
    'perennial-blocks',
    'perennial-bearing-unverified',
    50,
    'lb/acre; cents/lb',
    'First-year bearing and yield/price bands are plan-supplied provisional estimates pending a sourced variety trial; fruit lots carry a provisional marker and no settlement path promotes them to calibrated economics.',
  ),
  provisional(
    'EXCHANGE_FEE_BPS',
    '1',
    'markets',
    'engine-constant-unverified',
    null,
    'basis points',
    'Engine settlement constant; no external fee schedule is recorded.',
  ),
  provisional(
    'AUCTION_COMMISSION_RATE',
    '0.03',
    'machinery',
    'engine-constant-unverified',
    null,
    'fraction',
    'Engine auction commission; no external auctioneer schedule is recorded.',
  ),
  provisional(
    'MALTING_PREMIUM_CENTS_PER_BU',
    '150',
    'marketing',
    'engine-constant-unverified',
    null,
    'cents/bushel',
    'Engine malting premium; no maltster contract price is recorded.',
  ),
  provisional(
    'NITROGEN_INHIBITOR_CENTS_PER_ACRE',
    '1200',
    'nutrients',
    'engine-constant-unverified',
    null,
    'cents/acre',
    'Engine nitrogen stabiliser charge; no external retailer price schedule is recorded.',
  ),
  provisional(
    'pickup-base-miss-probability',
    '0.03',
    'logistics',
    'pickup-miss-model-uncalibrated',
    50,
    'probability',
    'Processor pickup miss model is an internal assumption with no truck-arrival dataset.',
  ),
  provisional(
    'pickup-welfare-miss-probability',
    '0.04',
    'logistics',
    'pickup-miss-model-uncalibrated',
    50,
    'probability',
    'Welfare-refusal uplift on the pickup miss model is uncalibrated.',
  ),
  provisional(
    'pickup-weather-miss-probability',
    '0.25',
    'logistics',
    'pickup-miss-model-uncalibrated',
    50,
    'probability',
    'Weather uplift on the pickup miss model is uncalibrated.',
  ),
  provisional(
    'soil_class_yield_mult_A_plus',
    '1',
    'soil grading',
    'soil-class-yield-table-uncalibrated',
    15,
    'fraction',
    'Soil-class ceiling table pending external M9-09 yield calibration.',
  ),
  provisional(
    'soil_class_yield_mult_A',
    '0.97',
    'soil grading',
    'soil-class-yield-table-uncalibrated',
    15,
    'fraction',
    'Soil-class ceiling table pending external M9-09 yield calibration.',
  ),
  provisional(
    'soil_class_yield_mult_B_plus',
    '0.92',
    'soil grading',
    'soil-class-yield-table-uncalibrated',
    15,
    'fraction',
    'Soil-class ceiling table pending external M9-09 yield calibration.',
  ),
  provisional(
    'soil_class_yield_mult_B',
    '0.85',
    'soil grading',
    'soil-class-yield-table-uncalibrated',
    15,
    'fraction',
    'Soil-class ceiling table pending external M9-09 yield calibration.',
  ),
  provisional(
    'soil_class_yield_mult_C',
    '0.72',
    'soil grading',
    'soil-class-yield-table-uncalibrated',
    15,
    'fraction',
    'Soil-class ceiling table pending external M9-09 yield calibration.',
  ),
  ...cropBasePriceProvisionalRows(),
  provisional(
    'pest:potato_pvy',
    'max yield loss 0.30; treatment 3800 cents/acre; 420 degree-days; efficacy 0.55',
    'pests',
    'potato-provisional-profile-uncalibrated',
    25,
    'fraction; cents/acre; C-day',
    'Provisional PVY epidemiology and economics; no extension-service trial dataset supplied.',
  ),
  provisional(
    'pest:potato_blackleg',
    'max yield loss 0.28; treatment 3200 cents/acre; 360 degree-days; efficacy 0.50',
    'pests',
    'potato-provisional-profile-uncalibrated',
    25,
    'fraction; cents/acre; C-day',
    'Provisional bacterial blackleg epidemiology and economics; no extension-service trial dataset supplied.',
  ),
  ...MARKET_SEASONAL_CALIBRATION_ENTRIES.map((entry) =>
    provisional(
      entry.constantId,
      entry.value,
      'markets',
      'seasonal-market-calibration-unverified',
      entry.tolerancePct,
      entry.unit,
      entry.limitation,
    ),
  ),
  provisional(
    'macro-coupling-betas',
    'fertilizer 0.35; chemical 0.20; diesel 0.10; feed 0.45; seed 0.25 commodity betas; energy betas 0',
    'markets',
    'input-index-coefficients-unverified',
    50,
    'share per 1% index move',
    'Provisional commodity-leg pass-through betas pending external review; energy betas are zero until an energy ticker exists.',
  ),
  provisional(
    'COMPLAINT_FILING_FEE_CENTS',
    '100',
    'community',
    'complaint-filing-fee-provisional',
    25,
    'cents per filing',
    'Provisional administrative filing fee for a farm-filed community complaint; no external schedule recorded.',
  ),
  provisional(
    'TOWN_PERMIT_BASE_FEE_CENTS',
    '2500',
    'community',
    'town-permit-fee-provisional',
    25,
    'cents per permit',
    'Provisional municipal permit base fee for the town neighbour service; no external municipal schedule recorded.',
  ),
];

/** Validates one register row before it is accepted. */
export function assertProvisionalEstimate(estimate: ProvisionalEstimate): void {
  if (estimate.constantId.length === 0) {
    throw new CatalogError('provisional constant id must be non-empty');
  }
  if (estimate.value.length === 0) {
    throw new CatalogError(
      `provisional ${estimate.constantId} needs its value`,
    );
  }
  if (estimate.numeric !== undefined) {
    const fresh = /^\s*(-?\d+(?:\.\d+)?)/.exec(estimate.value);
    if (
      fresh === null ||
      Number(fresh[1]) !== estimate.numeric.number ||
      estimate.numeric.text !== estimate.value ||
      estimate.numeric.unit !== (estimate.unit ?? '')
    ) {
      throw new CatalogError(
        `provisional ${estimate.constantId} numeric value disagrees with its text`,
      );
    }
  } else if (/^\s*-?\d/.test(estimate.value)) {
    throw new CatalogError(
      `provisional ${estimate.constantId} numeric value is not typed`,
    );
  }
  if (estimate.owner.length === 0 || estimate.issue.length === 0) {
    throw new CatalogError(
      `provisional ${estimate.constantId} needs an owner and issue`,
    );
  }
  if (
    estimate.tolerancePct !== null &&
    (!Number.isFinite(estimate.tolerancePct) || estimate.tolerancePct < 0)
  ) {
    throw new CatalogError(
      `provisional ${estimate.constantId} tolerance is out of range`,
    );
  }
  if (estimate.unit !== undefined && estimate.unit.trim().length === 0) {
    throw new CatalogError(`provisional ${estimate.constantId} unit is empty`);
  }
  if (
    estimate.sourceId !== undefined &&
    estimate.sourceId !== estimate.constantId
  ) {
    throw new CatalogError(
      `provisional ${estimate.constantId} has a mismatched source binding`,
    );
  }
}

/** Validates a register: rows valid and constant IDs unique. */
export function assertProvisionalRegister(
  records: readonly ProvisionalEstimate[],
): void {
  const seen = new Set<string>();
  for (const record of records) {
    assertProvisionalEstimate(record);
    if (seen.has(record.constantId)) {
      throw new CatalogError(
        `provisional register duplicates ${record.constantId}`,
      );
    }
    seen.add(record.constantId);
  }
}

/** Reports untagged constants from a required set against the register. */
export function untaggedProvisional(
  records: readonly ProvisionalEstimate[],
  requiredConstantIds: readonly string[],
): ProvisionalGap {
  const tagged = new Set(records.map((record) => record.constantId));
  const untagged = requiredConstantIds.filter((id) => !tagged.has(id));
  return {
    total: requiredConstantIds.length,
    tagged: requiredConstantIds.filter((id) => tagged.has(id)).length,
    untagged,
  };
}

/** Ensures every low-confidence source row has a provisional inventory entry. */
export function assertProvisionalCoverage(
  records: readonly ProvisionalEstimate[],
  lowConfidenceConstantIds: readonly string[],
): void {
  const tagged = new Set(records.map((record) => record.constantId));
  const missing = lowConfidenceConstantIds.filter((id) => !tagged.has(id));
  if (missing.length > 0) {
    throw new CatalogError(
      `provisional register is missing low-confidence constants: ${missing.join(', ')}`,
    );
  }
}
