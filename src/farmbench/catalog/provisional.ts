/** Inventories provisional estimates with an owner and issue per number. */

export interface ProvisionalEstimate {
  readonly constantId: string;
  readonly value: string;
  readonly owner: string;
  readonly issue: string;
  readonly tolerancePct: number | null;
  /** Measurement unit or unit family, when the number carries one. */
  readonly unit?: string;
  /** Source-register constant this estimate is bound to. */
  readonly sourceId?: string;
  /** Why the estimate has not been replaced by a verified external value. */
  readonly limitation?: string;
}

export interface ProvisionalGap {
  readonly total: number;
  readonly tagged: number;
  readonly untagged: readonly string[];
}

function provisional(
  constantId: string,
  value: string,
  owner: string,
  issue: string,
  tolerancePct: number | null,
  unit: string,
  limitation: string,
): ProvisionalEstimate {
  return {
    constantId,
    value,
    owner,
    issue,
    tolerancePct,
    unit,
    sourceId: constantId,
    limitation,
  };
}

/**
 * Known provisional numbers shipped in code and catalogs. Every entry names
 * its owner area, tracking issue and source-register binding so no estimate
 * stays untagged or disconnected from its evidence status.
 */
export const PROVISIONAL_REGISTER: readonly ProvisionalEstimate[] = [
  provisional(
    'weather-annual-precipitation-mm',
    '805 mm/year from monthly normals',
    'weather',
    'M5-01',
    15,
    'mm/year',
    'Normal period and station dataset have no recorded URL.',
  ),
  provisional(
    'weather-july-max-temp-c',
    '30 C normal maximum',
    'weather',
    'M5-01',
    10,
    'C',
    'Normal table is a simplified central-Iowa approximation.',
  ),
  provisional(
    'forecast-central-80-coverage',
    '0.05 + 0.12 x horizon error scale',
    'weather',
    'M5-02',
    10,
    'fraction',
    'No real forecast archive or skill curve is registered.',
  ),
  provisional(
    'soil-silt-loam-field-capacity-mm',
    '200',
    'agronomy',
    'M5-04',
    15,
    'mm',
    'SSURGO component values are not loaded.',
  ),
  provisional(
    'soil-silt-loam-wilting-point-mm',
    '80',
    'agronomy',
    'M5-04',
    15,
    'mm',
    'SSURGO component values are not loaded.',
  ),
  provisional(
    'soil-silt-loam-hydraulic-conductivity-mm-hr',
    '15',
    'agronomy',
    'M5-04',
    20,
    'mm/hour',
    'Saturated conductivity is a texture class estimate.',
  ),
  provisional(
    'soil-ph-optimum',
    '6.0-7.0',
    'agronomy',
    'M5-05',
    10,
    'pH',
    'PM 1688 edition and source URL are not recorded.',
  ),
  provisional(
    'soil-n-mineralization-per-day',
    '0.005/day at 20 C',
    'agronomy',
    'M5-05',
    25,
    'fraction/day',
    'Packet rates are not reconciled to an edition or URL.',
  ),
  provisional(
    'soil-denitrification-wfps-threshold',
    '0.60 WFPS in code',
    'agronomy',
    'M5-05',
    15,
    'fraction WFPS',
    'Model threshold differs from the packet near-saturation rule.',
  ),
  provisional(
    'corn-mrtn-band-soybean-previous',
    '140-150 lb N/ac',
    'agronomy',
    'M5-19',
    15,
    'lb N/ac',
    'MRTN table edition and URL are absent; packet range differs.',
  ),
  provisional(
    'corn-mrtn-band-corn-previous',
    '190-200 lb N/ac',
    'agronomy',
    'M5-19',
    15,
    'lb N/ac',
    'MRTN table edition and URL are absent; packet range differs.',
  ),
  provisional(
    'corn-gdd-base-c',
    '10',
    'agronomy',
    'M5-06',
    5,
    'C',
    'Packet value has no direct source URL.',
  ),
  provisional(
    'corn-gdd-upper-c',
    '30',
    'agronomy',
    'M5-06',
    5,
    'C',
    'Packet value has no direct source URL.',
  ),
  provisional(
    'corn-gdd-to-maturity-c-days',
    '1425 in catalog; packet 2450-2700',
    'agronomy',
    'M5-06',
    15,
    'C-days',
    'Degree-day convention differs between catalog and packet.',
  ),
  provisional(
    'soybean-gdd-to-maturity-c-days',
    '1200 in catalog; packet 2200-2500',
    'agronomy',
    'M5-06',
    15,
    'C-days',
    'Degree-day convention differs between catalog and packet.',
  ),
  provisional(
    'waterlogging-wfps-threshold',
    '0.85 WFPS',
    'agronomy',
    'M5-07',
    10,
    'fraction WFPS',
    'Stress onset has no source-specific validation.',
  ),
  provisional(
    'flowering-heat-threshold-c',
    '35 C',
    'agronomy',
    'M5-07',
    10,
    'C',
    'Heat-blast threshold is a packet estimate.',
  ),
  provisional(
    'corn-maturity-moisture-pct',
    '30-35%',
    'agronomy',
    'M5-10',
    15,
    '% moisture',
    'Crop Progress dataset year and URL are not recorded.',
  ),
  provisional(
    'corn-field-drydown-pct-per-day',
    '0.5-0.8%/day',
    'agronomy',
    'M5-10',
    20,
    '% moisture/day',
    'PM 1563 edition and local observations are absent.',
  ),
  provisional(
    'corn-safe-storage-moisture-pct',
    '13-15%',
    'agronomy',
    'M5-10',
    10,
    '% moisture',
    'USDA storage guidance is named without an edition.',
  ),
  provisional(
    'corn-elevator-drying-gate-pct',
    '15%',
    'agronomy',
    'M5-10',
    10,
    '% moisture',
    'Local elevator schedule has no dated URL.',
  ),
  provisional(
    'corn-elevator-drying-fee-cents-bu-point',
    '4-8 cents/bu/point; midpoint used',
    'agronomy',
    'M5-10',
    25,
    'cents/bu/moisture point',
    'A3-10 edition and local fee schedule are absent.',
  ),
  provisional(
    'soybean-field-drydown-pct-per-day',
    '1.0-1.5%/day',
    'agronomy',
    'M5-10',
    20,
    '% moisture/day',
    'PM 1563 edition and local observations are absent.',
  ),
  provisional(
    'corn-scale-shrink-pct-per-point',
    '1.3-1.4%; midpoint used',
    'agronomy',
    'M5-10',
    15,
    '% shrink/moisture point',
    'Local elevator shrink schedule has no dated URL.',
  ),
  provisional(
    'corn-planting-loss-late-pct-per-day',
    '0.009/day',
    'agronomy',
    'M5-18',
    25,
    'fraction/day',
    'Extension planting-date slope has no edition or URL.',
  ),
  provisional(
    'soybean-planting-loss-late-pct-per-day',
    '0.007/day',
    'agronomy',
    'M5-18',
    25,
    'fraction/day',
    'Extension slope exceeds the packet range and lacks a URL.',
  ),
  provisional(
    'corn-planting-soil-temp-c',
    '10 C',
    'agronomy',
    'M5-18',
    10,
    'C',
    'PM 1688 edition and URL are absent.',
  ),
  provisional(
    'green-snap-wind-threshold-kmh',
    '90 km/hour',
    'agronomy',
    'M5-18',
    15,
    'km/hour',
    'Packet threshold has no source URL.',
  ),
  provisional(
    'shatter-loss-base-per-day',
    '0.004/day at safe moisture',
    'agronomy',
    'M5-18',
    30,
    'fraction/day',
    'Shatter loss slope is an unsourced model estimate.',
  ),
  provisional(
    'revenue-guardrail-cents-ac',
    '2500-1000000 cents/ac',
    'scoring',
    'M9-09',
    100,
    'cents/acre',
    'Guardrails are broad internal sanity bounds, not USDA margins.',
  ),
  provisional(
    'tile-install-cost-cents-per-acre',
    '95000/ac',
    'agronomy',
    'M2-14',
    50,
    'cents/acre',
    'Contractor rate is an estimate pending sourced replacement.',
  ),
  provisional(
    'tile-drainage-coefficient-mm-day',
    '12',
    'agronomy',
    'M2-14',
    50,
    'mm/day',
    'Drainage coefficient is a provisional engine value.',
  ),
  provisional(
    'fall-anhydrous-max-soil-temp-c',
    '10 C',
    'agronomy',
    'M5-19',
    5,
    'C',
    'Extension guidance is named without edition or URL.',
  ),
  provisional(
    'pasture-growth-kg-ha-day',
    '45 peak',
    'livestock',
    'M2-14',
    50,
    'kg/ha/day',
    'Peak growth is an estimate pending sourced replacement.',
  ),
  provisional(
    'driver-nav-band-ratio',
    '0.5-3 by driver',
    'scoring',
    'M2-14',
    null,
    'ratio',
    'Driver NAV bands are internal guardrails.',
  ),
  provisional(
    'mature-soybean-moisture-model',
    'neutral VPD fallback',
    'agronomy',
    'M5-10',
    null,
    'model assumption',
    'Humidity is not generated, so VPD is assumed neutral.',
  ),
  provisional(
    'floor-priced-seed-cost-share',
    '0.10 of gross revenue',
    'agronomy',
    'M9-09',
    50,
    'fraction of gross revenue',
    'Whole-cent per-seed ledger pricing cannot represent sub-cent seed cost, so the fallback share is unsourced.',
  ),
  provisional(
    'options-average-premium-pct',
    '3-6% of strike',
    'finance',
    'M9-09',
    50,
    '% of strike',
    'Premium schedule is an internal options model, not an exchange quote.',
  ),
  provisional(
    'options-average-margin-pct',
    '10-22% of strike',
    'finance',
    'M9-09',
    50,
    '% of strike',
    'Short-option margin schedule is an internal model assumption.',
  ),
  provisional(
    'negotiation-average-concession-pct',
    '0.5-1.5%/round',
    'finance',
    'M9-09',
    50,
    '%/round',
    'Counterparty concession schedules have no sourced negotiation study.',
  ),
  provisional(
    'negotiation-average-expiry-days',
    '3-14 days',
    'finance',
    'M9-09',
    50,
    'days',
    'Offer expiry windows are internal counterparty assumptions.',
  ),
  provisional(
    'ecosystem-carbon-credit-price-cents',
    '1800 cents/tCO2e',
    'finance',
    'M9-09',
    75,
    'cents/tCO2e',
    'Carbon price is a placeholder without a registry or market quote.',
  ),
  provisional(
    'ecosystem-average-registry-fee-cents-acre',
    '250-400 cents/acre',
    'finance',
    'M9-09',
    75,
    'cents/acre',
    'Registry and verification fees are internal programme estimates.',
  ),
  provisional(
    'supply-shock-average-annual-probability',
    '0.03-0.10/year',
    'finance',
    'M9-09',
    75,
    'probability/year',
    'Shock hazards are model estimates, not a fitted frequency series.',
  ),
  provisional(
    'supply-shock-average-price-multiplier',
    '1.0-1.8x',
    'finance',
    'M9-09',
    50,
    'multiplier',
    'Shock price multipliers are internal scenario assumptions.',
  ),
  provisional(
    'genetics-average-inbreeding-coefficient',
    '0.01-0.03',
    'livestock',
    'M8-02',
    75,
    'fraction',
    'Reference-animal EPDs and inbreeding values are placeholders.',
  ),
  provisional(
    'genetics-dairy-milk-epd-lb',
    '900-1200 lb',
    'livestock',
    'M8-02',
    75,
    'lb',
    'Dairy milk EPD is a reference placeholder, not a breed association release.',
  ),
  provisional(
    'climate-drought-annual-probability',
    '0.12/year against packet 1-in-10',
    'weather',
    'M5-01',
    25,
    'probability/year',
    'Packet return interval is named without a station dataset or URL.',
  ),
  provisional(
    'climate-average-precipitation-multiplier',
    '0.70-1.35x by regime',
    'weather',
    'M5-01',
    50,
    'multiplier',
    'Regime multipliers are internal scenario assumptions.',
  ),
  provisional(
    'management-zone-average-yield-potential-pct',
    '78-105% by template',
    'agronomy',
    'M5-05',
    25,
    '%',
    'Zone productivity templates are not tied to SSURGO components.',
  ),
  provisional(
    'management-zone-average-slope-span-pct',
    '0-8% by template',
    'agronomy',
    'M5-05',
    50,
    '% slope',
    'Zone slope spans are template assumptions pending soil survey review.',
  ),
  provisional(
    'competitor-average-starting-nav-cents-acre',
    '500000-1000000 cents/acre',
    'scoring',
    'M9-09',
    25,
    'cents/acre',
    'Competitor NAV uses a named NASS land-value source without a dataset year.',
  ),
  provisional(
    'competitor-average-contractor-capacity-pct',
    '10-55% by competitor',
    'scoring',
    'M9-09',
    50,
    '%',
    'NPC contractor capacity is an internal arena assumption.',
  ),
  provisional(
    'event-average-annual-probability',
    '0.03-0.25/year',
    'events',
    'M8-07',
    50,
    'probability/year',
    'Event hazards are partially anchored to packet return intervals only.',
  ),
  provisional(
    'event-total-annual-hazard',
    '2.49/year',
    'events',
    'M8-07',
    50,
    'probability/year',
    'Independent-hazard total is a catalog arithmetic check, not a fitted series.',
  ),
  provisional(
    'event-catalog-count',
    '27 events',
    'events',
    'M8-07',
    25,
    'events',
    'Breadth count is a catalog completeness target, not a calibrated value.',
  ),
  provisional(
    'auction-average-neighbour-increment-pct',
    '3-5% per bid',
    'finance',
    'M9-09',
    50,
    '%/bid',
    'Neighbour bid increments are an internal auction model assumption.',
  ),
  provisional(
    'insurance-average-coverage-pct',
    '70% coverage',
    'finance',
    'M9-09',
    25,
    '% coverage',
    'MPCI coverage level is a placeholder without a policy quote.',
  ),
  provisional(
    'insurance-target-loss-ratio',
    '0.85 target loss ratio',
    'finance',
    'M9-09',
    20,
    'ratio',
    'Insurer loss-ratio target is an internal underwriting assumption.',
  ),
  provisional(
    'realism-hail-swath-geometry',
    'half-width 0.05+0.15u, peak 0.35+0.65u',
    'realism-grid',
    'M13-10',
    50,
    'fraction of field width',
    'Seeded swath shape is an internal grid-weather assumption; no external hail-swath climatology retrieved.',
  ),
  provisional(
    'realism-drift-exposure-factor',
    '0.08 x downwind fraction',
    'realism-agronomy',
    'M13-10',
    50,
    'probability',
    'Downwind-edge drift exposure is a farm-wide adjacency proxy, not a measured drift curve.',
  ),
  provisional(
    'realism-fox-raid-take-rate',
    'ceil(head x 0.03) per Night tick',
    'realism-livestock',
    'M13-10',
    50,
    'share of flock/night',
    'Free-range raid take rate is a provisional husbandry assumption without predator-loss records.',
  ),
  provisional(
    'realism-confined-outbreak-mortality',
    '0.02/365 per head-day',
    'realism-livestock',
    'M13-10',
    50,
    'deaths/head/day',
    'Confined outbreak mortality is a provisional disease assumption without trial data.',
  ),
  provisional(
    'realism-range-health-bonus',
    '0.25 per Night tick',
    'realism-livestock',
    'M13-10',
    50,
    'health points/night',
    'Ranging health bonus is a provisional welfare assumption without comparative trial data.',
  ),
  provisional(
    'realism-zone-planting-bounds',
    'population 0.2..1.5, rows 0.15..1.0 m, frost day 290, 12 GDD/day',
    'realism-cropping',
    'M13-10',
    25,
    'mixed planting bounds',
    'Zone planting validation bounds are internal defaults without extension rate-trial sourcing.',
  ),
  provisional(
    'realism-zone-safe-moisture-pct',
    '15.5% moisture ceiling',
    'realism-cropping',
    'M13-10',
    10,
    '% moisture',
    'Strip-demo grade moisture ceiling is a provisional handling assumption.',
  ),
];

/** Validates one register row before it is accepted. */
export function assertProvisionalEstimate(estimate: ProvisionalEstimate): void {
  if (estimate.constantId.length === 0) {
    throw new TypeError('provisional constant id must be non-empty');
  }
  if (estimate.value.length === 0) {
    throw new TypeError(`provisional ${estimate.constantId} needs its value`);
  }
  if (estimate.owner.length === 0 || estimate.issue.length === 0) {
    throw new TypeError(
      `provisional ${estimate.constantId} needs an owner and issue`,
    );
  }
  if (
    estimate.tolerancePct !== null &&
    (!Number.isFinite(estimate.tolerancePct) || estimate.tolerancePct < 0)
  ) {
    throw new TypeError(
      `provisional ${estimate.constantId} tolerance is out of range`,
    );
  }
  if (estimate.unit !== undefined && estimate.unit.trim().length === 0) {
    throw new TypeError(`provisional ${estimate.constantId} unit is empty`);
  }
  if (
    estimate.sourceId !== undefined &&
    estimate.sourceId !== estimate.constantId
  ) {
    throw new TypeError(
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
      throw new TypeError(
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
  return { total: requiredConstantIds.length, tagged: tagged.size, untagged };
}

/** Ensures every low-confidence source row has a provisional inventory entry. */
export function assertProvisionalCoverage(
  records: readonly ProvisionalEstimate[],
  lowConfidenceConstantIds: readonly string[],
): void {
  const tagged = new Set(records.map((record) => record.constantId));
  const missing = lowConfidenceConstantIds.filter((id) => !tagged.has(id));
  if (missing.length > 0) {
    throw new TypeError(
      `provisional register is missing low-confidence constants: ${missing.join(', ')}`,
    );
  }
}
