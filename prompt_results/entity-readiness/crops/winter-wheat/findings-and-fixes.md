# Findings and fixes — `winter_wheat`

Re-derived from current source on 2026-12-29. Evidence class: **source-verified**
only; no runtime probe was executed. Severity: Critical / High / Medium / Low.

## WW-01 — Critical — `year_offset = 1` harvest is unreachable in a 365-day run

**What the source says**

- `src/farmbench/catalog/data/crops/winter_wheat.json`: harvest is
  `kind: "date_range"`, window Jul 5 – Jul 20, **`year_offset: 1`**.
- `src/farmbench/catalog/crops.ts#cropCalendarWindow(window, 1)` returns
  `{ startDay: 186, endDay: 566 }` (Jul 20 = day 201 plus 365).
- `src/farmbench/tools/harvest-gates.ts#harvestWindowBlock`: for `yearOffset >= 1`
  it compares `absoluteDay = state.clock.yearIndex * 365 + state.clock.day`
  against `startOrdinal = 365 + window.startDay = 551` and
  `endOrdinal = window.endDay = 566`. Outside that band it returns
  `OUTSIDE_HARVEST_WINDOW` with `requiredHorizonDays: 730`.
- `src/farmbench/engine/clock.ts#clockAtTick`: a 365-day run only visits
  `yearIndex = 0`, `day = 1..365` (absolute days 1..365). Therefore every
  `harvest_field` call in a 365-day season is refused.

**Why it is Critical.** The harvest → grade → dry → store → sell → NAV loop is the
entity's core loop and it is unreachable in the benchmark's default 365-day season.
Planting (Aug 25 – Oct 5) still succeeds, so the agent invests a full season's seed,
fertiliser, lime, fungicide and machinery into a stand that can never be harvested
within the horizon.

**Fix**

- Treat 730 days as the entity's minimum horizon. `season --days` accepts 1..3650
  (`src/farmbench/season/cli.ts#intFlag('--days', 'days', 1, 3650)`), and
  `src/farmbench/engine/run-config.ts#HARVEST_HORIZON_REQUIREMENTS` already publishes
  `winter_wheat: 730`. Surface the 730-day requirement in the opening state/winter-wheat
  episode configuration and keep `harvestHorizonNotice.enablingTool = 'season --days 730'`
  in `get_crop_guide` / `get_field_status`.
- Keep the absolute-day gate (it is correct); do not allow an early harvesting shortcut.

**Regression scenarios**

- Positive (730-day, fixed seed): plant `winter_wheat` around day 250 (year 0); advance
  to absolute day 551–566 (year 1 day 186–201); `harvest_field` returns `OK` and mints
  a graded grain lot.
- Negative (365-day, fixed seed): plant day 250; advance to day 365; `harvest_field`
  returns `OUTSIDE_HARVEST_WINDOW` with `requiredHorizonDays: 730`, and no grain or
  straw lot is minted.

## WW-02 — High — seed is priced at the 1¢/seed ledger floor

**What the source says**

- `src/farmbench/catalog/data/crops/winter_wheat.json` seed rate is
  `1,350,000 seeds/ac` (and `typical_final_stand_fraction: 0.85`).
- `src/farmbench/catalog/data/products/seed.json`: `seed-winter_wheat`
  `base_price: { amount_cents: 1, unit: "seeds" }`.
- `src/farmbench/catalog/seed-populations.ts` resolves the rate to 1,350,000 seeds/ac
  (band 800k–2.2M, planted).

**Impact.** 1,350,000 seeds × 1¢ = 1,350,000¢ = **$13,500 per acre** for seed alone,
against an 80 bu/ac ceiling × 600¢/bu = **$480/acre** gross. Every winter-wheat
enterprise is deeply negative regardless of agronomy, corrupting any economic
conclusion drawn from the benchmark and making the `seedCostCentsPerAcre` field on
`VARIETIES.winter-wheat-early` (3,800¢ = $38/ac) inconsistent with the seed SKU.

**Fix**

- Price winter wheat seed by weight/acre rather than per seed: either add a
  `seed_rates`/`seed-cost` authority derived from `VARIETIES#seedCostCentsPerAcre`, or
  calibrate `seed-winter_wheat` to a realistic cents/seed (~0.03–0.05¢/seed so an
  acre lands near $30–$60). Whichever authority is chosen, make it the single source
  used by the seed lot and by the pre-season estimate.

**Regression scenarios**

- Positive: purchasing seed for 1 acre of winter wheat debits a plausible per-acre
  cost (≤ $120) and the ledger matches the seed SKU quote.
- Negative: a caller-supplied price is ignored (already true via the engine quote
  chain) and seed cannot be bought below the catalog price.

## WW-03 — High — published harvest-window `endDay` omits the year offset

**What the source says**

- `src/farmbench/tools/registry/observability.ts` `get_crop_guide` publishes
  `harvestWindow: catalogCrop.harvest.window` (raw `{start:{month:7,day:5},
  end:{month:7,day:20}}`) without applying `year_offset`. The handler does publish a
  sibling `yearOffset: 1`, `harvestWindowRunDays` and `harvestHorizon` at ~line 2086.
- `src/farmbench/engine/observe-views.ts` publishes
  `FieldObservation.harvestWindow` with raw calendar `endDay: 20` plus a root
  `yearOffset: 1` and a `harvestHorizonNotice` when `harvestEndDay > 365`.
- Neither per-stand window's `startDay`/`endDay` is run-day indexed, so an agent that
  computes `clock.day` against `harvestWindow.endDay` sees a window (Jul 5–20) that is
  already past in year 0.

**Impact.** The defining "spans two simulation years" fact is only recoverable by
combining a sibling field, and the harvest-window readout is materially misleading.

**Fix**

- Publish the offset-adjusted run-day window (`{ startDay: 551, endDay: 566 }`) on
  `get_crop_guide.harvestWindow`, `get_field_status` per-stand `harvestWindow`, and
  `FieldObservation.harvestWindow`, keeping `yearOffset` alongside. Also compute the
  window relative to the stand's `plantingYear` rather than bare day-of-year.

**Regression scenarios**

- Positive: `get_crop_guide('winter_wheat')` returns `harvestWindow.endDay > 365` and
  `yearOffset: 1`; an agent can compute the target absolute day.
- Negative: a crop with `year_offset: 0` still returns its unchanged window and no
  horizon notice.

## WW-04 — Medium — `waterStressFactor` and `lodgingLossFactor` are advisory-only

**What the source says**

- `src/farmbench/engine/yield.ts#WATER_STRESS_KY` (`small_grain: { overall: 1.0,
  boot_anthesis: 1.3 }`) and `etDeficitYieldFactor` are the live water-stress yield
  path; `waterStressFactor` is the legacy scalar and
  `src/farmbench/engine/timing-curves.ts#ADVISORY_LOSS_FACTOR_LABELS` marks it
  "advisory: legacy water-stress calculator, no settlement caller".
- `src/farmbench/engine/yield.ts#lodgingStressFactor` is the live lodged-stand loss;
  `timing-curves.ts#lodgingLossFactor` is likewise labelled advisory.

**Impact.** The prompt names both legacy helpers as the settlement consumers; the live
magnitudes are correct but an agent or reader asking whether these exact symbols
change yield would be misled.

**Fix**

- Point the documentation and prompt references at the live paths
  (`etDeficitYieldFactor`/`WATER_STRESS_KY`, `lodgingStressFactor`), or add thin live
  adapters. Keep the advisory labels so the split stays visible.

**Regression scenarios**

- Positive: a boot–anthesis ET deficit cuts yield through `etDeficitYieldFactor` at
  Ky 1.3 for `small_grain`.
- Negative: calling `waterStressFactor`/`lodgingLossFactor` mutates no persisted state
  and the advisory/2 label stays published.

## WW-05 — Low — `weatherYearFor` has no production caller

**What the source says**

- `src/farmbench/engine/weather.ts:1782` `export function weatherYearFor(...)` has no
  reference elsewhere in `src/`.

**Fix.** Confirm a caller exists (e.g. a cross-year weather read) or remove the unused
export / citation.

**Regression scenarios**

- Positive: the function is exercised by a dispatcher/Night path that crosses the
  Day-365 boundary.
- Negative: dead-export detector fails the build if it is re-introduced unused.

## Non-findings confirmed against the earlier prompt caveats

- The advisory-only legacy stress-helper finding is **resolved** for the live path:
  `waterStressKyDiagnostics` is called from observation and tool paths.
- Caller-controlled sale pricing is **fixed** by `settledLotPriceCents` (caller prices
  are ignored; grade/refusal gaps cut payable cash).
- `MULCH_BONUS_CROPS` includes `winter_wheat` and is consumed at harvest.
- The `vernalization = TRUE` flowering gate is **live**: `stageForStandGdd` returns
  `vegetative` until `VERNALIZATION_REQUIRED_CHILLING_HOURS` (600) is satisfied and
  `effectiveGddForDay` scales GDD by vernalization progress.
- The storage-sensitivity mirror is consistent
  (`winter_wheat` is in `STORAGE_SENSITIVE_CROP_IDS` and the catalog flag matches).

