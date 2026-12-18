# Gate 3 — Progressive and bounded (oats)

**Gate requirement:** stand, disease, moisture and spoilage losses worsen with
exposure under clamps and integer settlement.

Identity: default audit identity. Runtime not re-probed.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | `end_phase`/`end_day` (clock), `manage_storage`, `harvest_field`, `spray_field` |
| Registration and availability predicate | Clock tools in `clockToolEntries`; storage in `M/A/E`; harvest phase `*` `[source-verified]` |
| Handler | Agronomy per-tick pass; market Night pass; storage actions `[source-verified]` |
| Engine mutation | `advanceStandDayWithClimate`, `advanceWetHoldingClocks`, `grainNightShrinkLoss`, `ageStoredGrainGradesNight`, `applyCoStoredRiskIndexesNight` `[source-verified: src/farmbench/engine/agronomy.ts;
  src/farmbench/engine/market-system.ts:526-755]` |
| Scheduler/Night caller | `createMarketSystem` Night branch; agronomy system every phase `[source-verified]` |
| Persisted state | `CropStand.cumulativeQuality`, `qualityHistory`, `wetHoldingHours`, lot `quantity/valueCents/grade`, `storageQuality.storageLossPct`, `coStoredMateRiskIndexes` `[source-verified]` |
| Observation/alert | `WET_HOLDING_LIMIT`, `SILO_HEATING`, standing shatter, storage status mycotoxin readout (Gate 6) |
| Recovery action | Dry, aerate, isolate, sell (Gate 7) |
| Buyer/disposal gate | Severe-moisture gate, sample cap (Gate 8) |
| Ledger/NAV settlement | Night `losses`/`inventory` postings for storage and heating; lot quantity/value updated in place `[source-verified: src/farmbench/engine/market-system.ts:756-775]` |
| Evidence class | source-verified |

## Progressive mechanisms

- **Stand and yield compound daily.** `cumulativeQuality` is a geometric
  product of daily quality channels, so one failed channel drags the stand
  toward zero instead of being averaged away
  `[source-verified: lat.md/crops.md:48;
  src/farmbench/engine/phenology.ts#dailyQualityProduct]`.
- **Water deficit is stage-weighted.** Oats maps to the `small_grain` Ky group
  (overall 1.0, boot/anthesis 1.3), so a deficit at boot costs 1.3 × the ET
  shortfall `[source-verified: src/farmbench/engine/yield.ts:200-221, :240-250,
  :252-295, :311-328]`.
- **Wet holding is hourly and exponential.** Wet-bin spoilage is
  `qty × (1 − (1 − 0.001)^hours) × prep`; each Night settles at most 24 h of it,
  so a lot held 5 days loses roughly 11% of its bushels before the limit
  notice, and more after it `[source-verified:
  src/farmbench/engine/drying.ts:530-557, :636-640, :671-681;
  src/farmbench/engine/market-system.ts:526-547]`.
- **Oats is storage-sensitive.** Its catalog flag multiplies Night shrink by
  1.25 and ages its grade 1.5× faster (US No. 1 → No. 2 at 40 effective days,
  No. 3 at 80, sample at 160)
  `[source-verified: src/farmbench/engine/drying.ts:618, :726-757;
  src/farmbench/engine/crop-quality.ts:2838-2878;
  src/farmbench/catalog/crops.ts:256-272]`.
- **Mould risk rises with moisture, warmth and hours.** The mycotoxin index is
  `wetness × warmth × hours × coefficient`; oats' coefficient is
  `0.02 × (15/13) × (50/32) ≈ 0.0361` versus corn's 0.02
  `[source-verified: src/farmbench/engine/drying.ts:1236-1321, :1330-1374]`.
- **Grade and shatter worsen while standing.** Delayed harvest adds shatter
  loss through the calibrated curve and moisture-coupled loss (0.4 points per
  point above safe moisture, 0.3 per delayed day)
  `[source-verified: src/farmbench/engine/harvest-moisture.ts#moistureCoupledHarvestLossPct;
  src/farmbench/engine/crop-completion-harvest.ts:804-829]`.

## Bounds (no unbounded loss)

- Wet-bin spoilage cannot exceed the lot quantity; mixing share is capped at
  0.25; prep multiplier is asserted into `[0,3]`
  `[source-verified: src/farmbench/engine/drying.ts:550-556, :1526-1531;
  src/farmbench/engine/storage-logistics.ts:1226-1262]`.
- Persisted storage loss is capped at 0.95 and drops zero-quantity lots
  `[source-verified: src/farmbench/engine/crop-quality.ts:1510-1517;
  src/farmbench/engine/market-system.ts:722-736]`.
- Mycotoxin index is clamped to 0..100; co-storage uplift is capped at 25
  points `[source-verified: src/farmbench/engine/drying.ts:1357-1366, :1481-1552]`.
- Combine rotor loss is capped at 25%, cracked grain at 0.5, and the header
  mismatch at 18% loss + 5% dockage
  `[source-verified: src/farmbench/engine/harvest.ts:404-411, :436-467]`.
- Integer settlement is explicit: harvested bushels are `Math.round(...)`,
  Night shrink is `Math.round(...)`, so a loss below half a bushel settles as
  zero that night rather than carrying hidden fractions
  `[source-verified: src/farmbench/engine/crop-completion-harvest.ts:1421-1431;
  src/farmbench/engine/drying.ts:753-756]`.

## Oats-specific checks

- At 2.5 bu/ac × 32 lb/bu the seed population is 1.24 M seeds/ac and the
  final-stand target 1.054 M; the replant trigger fires below 1.054 M emerged
  plants/ac before day 130 `[source-verified:
  src/farmbench/engine/timing-curves.ts:497-503]`.
- Oats' 12–13% safe-storage ceiling is the tightest of the audited grains; a
  16% wet lot held warm crosses the sample-grade mycotoxin threshold in about
  70 h at 20 °C (`2 × 10 × 70 × 0.0361 ≈ 50`), whereas corn at 16% would need
  about 125 h `[source-derived arithmetic from
  src/farmbench/engine/drying.ts:1330-1374; committed-artifact:
  src/farmbench/catalog/data/grain-handling.json]`. This is an estimate, not a
  runtime result.

## Verdict

**Pass.** Losses are progressive with exposure and bounded at every step; oats'
storage-sensitive flag and low test weight make the mould curve steeper than
the reference corn profile.
