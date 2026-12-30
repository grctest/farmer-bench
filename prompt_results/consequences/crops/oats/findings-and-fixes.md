# Findings and fixes — oats

Re-derived on 2026-12-29 from the current tree for
`prompts/consequences/crops/05-oats.md`. Method: static source verification.
Evidence class `source-verified` (catalog values `committed-artifact`) — runtime
behaviour was not re-probed. Run identity: seed `1`, ruleset `standard`, opening
scenario canonical, observability `full`, livestock detail `herd`, perturbation
`baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon (730 for
year-boundary claims).

Severity counts: **Critical 0 · High 3 · Medium 3 · Low 2.**

## Resolved since prior audit

The prior audit (2026-12-28, in this folder before this rewrite) reported eight
findings. Re-checked against the current tree on 2026-12-29: **none are
resolved**; every one is still open. The list below is the authoritative
carry-over, naming the implementing symbol that would close each.

| Prior finding | Status in current tree (2026-12-29) | Verifying symbol |
|---|---|---|
| F1 unharvested oats carryover marker | **Still open** — `UNHARVESTED_HISTORY_MARKERS` still only `pumpkin`, `dry_bean` | `engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS`, `#withUnharvestedCarryoverMarker`, `#unharvestedCarryoverFitnessFactor` |
| F2 zoned planting skips calibrated curve / void / carryover | **Still open** — `plantZone` still calls `plantingDateYieldFactor`; `crop-zone-commit.ts` still sets `standStatus:'failed'` on `frostStandFailed` | `engine/crop-zones.ts#plantZone`, `engine/crop-zone-commit.ts#applyZoneDECommit` |
| F3 oats has no pest/disease profile | **Still open** — no `PEST_PROFILES` row lists `oats` | `engine/pests.ts#PEST_PROFILES`, `#profileForCropState` |
| F4 drying to safe band regrades to US No. 2 | **Still open** — safe max passed only for `sorghum` | `engine/drying.ts` (`dryGrainLot`, aeration), `engine/automation-effects.ts`, `engine/crop-quality.ts#grainGradeAfterDrying` |
| F5 no frozen-seedbed / wet-harvest forecast / harvest-window alert | **Still open** — only `crop:canola_crust`; no oats harvest deadline alert | `engine/observe-alerts.ts`, `tools/harvest-gates.ts#harvestWindowBlock` |
| F6 `light test weight` unreachable | **Still open** — derived min equals `minTestWeight` (30) | `engine/crop-quality.ts#grainTestWeightBand` |
| F7 fractional `seedUnits` rejected | **Still open** — `Number.isSafeInteger(seedUnits)` on both paths | `tools/registry-work-order-planting.ts` (whole-field + zoned) |
| F8 two cited anchors not exported at path | **Still open** — `SEED_BUSHEL_CROP` module-internal; `harvestHorizonDaysForCrop` re-exported | `catalog/seed-populations.ts#SEED_BUSHEL_CROP`, `tools/registry-work-order-harvest.ts#harvestHorizonDaysForCrop` |

Historical leads from other audits were read only as leads; no oats finding was
copied. `lat.md/crops.md` ("oats weighs 32 lb/bu") is verified current against
`core/units.ts#BUSHEL_WEIGHT_POUNDS`, `catalog/data/grain-handling.json`,
`crop-completion.ts#BUSHEL_LB` and `crop-quality.ts#grainTestWeightBand`.

---

## F1 (High) — Unharvested oats leaves no persisted carryover marker, no rollover alert and no next-season fitness penalty

- **Where:** `src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS`
  (only `pumpkin` and `dry_bean`), `#unharvestedHistoryMarkerForCrop`,
  `#withUnharvestedCarryoverMarker`, `#unharvestedHistoryMarkers`,
  `#unharvestedCarryoverFitnessFactor`; `engine/scheduler/carry-over.ts#writeCarryOverFieldMarker`;
  `engine/crop-completion.ts` (plant settlement and day-365 Night backfill);
  `engine/observe-alerts.ts` (`field:unharvested` loop hard-codes
  `pumpkin`/`dry_bean`); `engine/crop-zones.ts#plantZone` (never reads the factor).
- **Caller chain (source-verified):** `plant_field` → `createPlantingWorkOrder`
  → `applyCropWorkOrderCompletion` → `applyPlantCompletion` →
  `writeCarryOverFieldMarker(field,'oats',year)` → `withUnharvestedCarryoverMarker`
  → **early return** (`unharvestedHistoryMarkerForCrop('oats') === undefined`).
  The day-365 Night path calls the same writer and is also a no-op.
  Next-season `unharvestedCarryoverFitnessFactor(history,'oats',year)` returns 1.
- **Persisted before/after:** before, `field.cropStand = {cropId:'oats', …}`;
  after rollover/termination, no `fieldHistory` row for oats, no
  `unharvested_oats` marker, no rollover alert. Contrast `pumpkin`/`dry_bean`,
  which write a no-yield row read by `hasUnharvestedHistoryMarker` and priced at
  `UNHARVESTED_CARRYOVER_PENALTY_PER_MARKER = 0.06` (floor `0.82`).
- **Ledger/NAV effect:** no posting, but the next crop gets no unharvested
  fitness haircut and the rotation history loses the oats season.
- **Evidence class:** source-verified.
- **Severity:** High — the prompt's N2/N6 require an unharvested stand to leave a
  persisted, observable marker; the current path leaves none.
- **Exact fix:**
  1. In `field-history.ts#UNHARVESTED_HISTORY_MARKERS` add
     `oats: 'unharvested_oats'` (and `barley`/`winter_wheat` if the host group
     is to be complete). `ROTATION_PATHOGEN_HOST_GROUPS` already maps oats to
     `sorghum_small_grain`.
  2. In `observe-alerts.ts`, replace the two-crop conditional in the
     `carryMarkers.unharvested` loop with a marker→crop table and emit
     `field:unharvested:<fieldId>:oats` with `enablingTool: get_field_status`.
  3. In `crop-zones.ts#plantZone`, multiply `plantingFitness` by
     `unharvestedCarryoverFitnessFactor(input.priorHistory, input.cropId, input.yearIndex)`
     so the default zoned path reads the marker too.
- **Paired regressions:**
  - **Negative:** plant oats, never harvest, roll to day 365, terminate, plant
    oats/barley again → assert `plantingFitness < 1` (0.06 marker haircut) and
    `field:unharvested:F-001:oats` appears in `buildObservation`.
  - **Positive:** plant oats and harvest before day 365 → assert the history row
    carries `yieldPerAcre`, `unharvestedHistoryMarkers` is empty, and next-season
    carryover fitness is `1`.

---

## F2 (High) — The default zoned planting path skips the calibrated curve, the final-planting void and unharvested carryover; frost handling differs from the whole-field path

- **Where:** `registry-work-order-planting.ts#createZonedPlantingWorkOrder`
  delegates to `engine/crop-zones.ts#plantZone` and
  `engine/crop-zone-commit.ts#applyZoneDECommit`. `plantZone` computes
  `plantingFitness` from `timingSlopeForCrop` + `plantingDateYieldFactor`
  (legacy slope) only; it never calls `calibratedPlantingCropForCrop`,
  `calibratedPlantingYieldFactor` or `finalPlantingCoverage`, and never reads
  `unharvestedCarryoverFitnessFactor`. `crop-zone-commit.ts` sets
  `cropStand.stage = 'failed'` when `frostStandFailed` is true. The whole-field
  `applyPlantCompletion` applies the calibrated curve, the
  `FINAL_PLANTING_VOID_FACTOR = 0.7` void and the unharvested carryover factor,
  and thins the population by `(1 - failedStandRisk)` instead of forcing
  `stage:'failed'`.
- **Live-path status:** `buildStartingState` attaches two zones to `F-001`, so
  the default opening always takes the zoned path. Example for oats:
  - run day 64 (Jan day 124, after the Apr 30 final date):
    - whole-field `finalPlantingCoverage('oats', 124)` = `void_uninsured`
      → 0.7×; `calibratedPlantingYieldFactor('spring_grain', 124)` =
      `1 − 3 × 0.01 = 0.97` (tier starts Jan 122);
    - zoned `plantingDateYieldFactor('oats', 124)` = `1 − 24 × 0.005 = 0.88`,
      no void.
  - A second calibration seam: `CALIBRATED_PLANTING_WINDOWS.spring_grain` opts
    Apr 1–25 (Jan days 91–115) while the oats catalog optimal window ends
    Apr 15; the calibrated settlement curve is flat Apr 16–25.
- **Persisted before/after:** zoned plant sets a stand `plantingFitness` from
  the legacy curve and no coverage-void state; whole-field sets the calibrated
  factor and the late-void penalty. Same field, same day, different yield
  potential depending on whether zones exist.
- **Ledger/NAV effect:** none direct; the zoned stand carries a different
  `yieldPotentialPerAcre` and therefore different harvest value/NAV.
- **Evidence class:** source-verified.
- **Severity:** High — default live path misprices oats planting timing and
  omits the published final-planting void.
- **Exact fix:**
  1. Extract a single `plantingSettlementFitness(...)` helper (in
     `timing-curves.ts` or `crop-zones.ts`) returning the calibrated factor
     (legacy slope only for crops with no calibrated group), multiplied by the
     0.7 void when `finalPlantingCoverage(...) === 'void_uninsured'`, the
     herbicide carryover factor and `unharvestedCarryoverFitnessFactor(...)`.
  2. Call it from both `applyPlantCompletion` and `plantZone`; pass
     `finalPlantingOverride` / prior history through `ZonePlantInput`.
  3. Align `CALIBRATED_PLANTING_WINDOWS.spring_grain.optimalEndDay` with the
     catalog optimal windows (oats Apr 15; barley check separately).
  4. In `crop-zone-commit.ts`, make the `frostStandFailed` branch match the
     whole-field thinning (`populationFactor *= 1 - failedStandRisk`) or make
     both paths hard-fail identically and document it.
- **Paired regressions:**
  - **Negative:** plant oats on run day 64 on a two-zone field without
    override → assert `cropStand.plantingFitness` ≤ `0.7 × calibrated` and the
    coverage status is `void_uninsured`; assert an identical unzoned field
    gives the same fitness.
  - **Positive:** plant in the Apr 1–15 optimal window → assert both paths give
    fitness 1 (no void) and the `planting_window` deadline references
    `plant_field`.

---

## F3 (High) — Oats has no pest/disease profile: scouting, infection pressure and graduated disease loss are unreachable

- **Where:** `src/farmbench/engine/pests.ts#PEST_PROFILES` has no entry whose
  `cropIds` includes `oats`; `profileForCropState('oats', …)` returns
  `undefined` → `crop-zones.ts#cropWeatherStress` sets `infectionPressure = 0`
  (it requires `diseaseProfile !== undefined`). `diseaseSeverityYieldFactor`,
  `advancePestPressure`, `diseaseInfectionPressure`, `pestSettledValueFactor`
  and `pestObservationAlerts` have nothing to price for oats. `cropSprayWindowAlert`
  also returns null because no `CROP_SPRAY_WINDOWS` row covers oats.
- **Caller chain (source-verified):** `scout_field` →
  `profileForCropState(cropId, …)` returns `undefined`; agronomy
  `infectionPressure` = 0; harvest `settlementProfile` undefined →
  `pestValueFactor = 1`; `crop:infection` alert never emits.
- **Persisted before/after:** no `infectionPressure` / `pestEconomics` /
  `settledPestProfileId` state is ever written for oats. Rotation host pressure
  (`rotationPathogenPressure`, `sorghum_small_grain`) still applies, but the
  in-season cool-wet disease window is absent.
- **Ledger/NAV effect:** no disease loss or spray benefit can be priced; a
  scouted/sprayed oats field pays chemical cost with no modelled benefit.
- **Evidence class:** source-verified.
- **Severity:** High — the prompt's N4 and gates 2/4/6/8 require an in-season
  disease chain for oats.
- **Exact fix:**
  1. Add one oats disease profile (e.g. `oats_crown_rust`) to `PEST_PROFILES`
     with `cropIds: ['oats', 'barley']` (or oats only), provisional
     `estimate/low` magnitudes consistent with the other small-grain profile
     (`baseTempC 5`, `upperTempC 30`, `degreeDayThreshold ~400`,
     `leafWetnessThresholdHours ~12`, `actionThreshold ~0.15`,
     `susceptibleStages ['vegetative','flowering']`, `kind:'disease'`).
  2. Add the matching `CROP_SPRAY_WINDOWS` row if `cropSprayWindowAlert` should
     fire, and register the label in the spray catalog's label-rate table.
  3. Guard: since `profileForCropState` reads `cropIds`, no other function needs
     changes; `cropWeatherStress`, harvest settlement and alerts will pick the
     profile up.
- **Paired regressions:**
  - **Negative:** plant oats, skip scouting/spray through a cool wet window →
    assert `infectionPressure > 0`, quality history shows disease pressure, and
    harvest `pestValueFactor < 1`.
  - **Positive:** scout and apply a label-compliant spray in the window → assert
    `infectionPressure` drops (×0.3 via `recentFungicide`) and the harvest value
    factor stays higher; the chemical cost posts once.

---

## F4 (Medium) — Drying oats to the published 12–13% safe band regrades to US No. 2, not US No. 1

- **Where:** `engine/drying.ts` (`dryGrainLot`, aeration path),
  `tools/registry/storage.ts` (`dry_batch` handlers) and
  `engine/automation-effects.ts` call
  `grainGradeAfterDrying(lot.grade, moisture, safeMoistureMaxPct)` but pass
  `safeMoistureMaxPct` only when `lot.productId === 'sorghum'`. With
  `safeMoistureMaxPct` undefined for oats, the helper falls through to the
  legacy `<= 15` branch and returns `US No. 2`.
- **Persisted before/after:** a high-moisture oats lot (16–18%, grade
  `high moisture`) dried to 13% becomes `US No. 2` (2% discount retained)
  rather than `US No. 1` (0%).
- **Ledger/NAV effect:** 2% of the sale price retained as a discount after a
  fully successful drying; not a mint, a miscalibration.
- **Evidence class:** source-verified.
- **Severity:** Medium.
- **Exact fix:** replace the `lot.productId === 'sorghum' ? … : undefined`
  ternary in `dryGrainLot`, the aeration path, the storage `dry_batch` handlers
  and `automation-effects.ts` with
  `grainMoistureBandsForCrop(lot.productId).safeMaxPct` for every grain/oilseed
  crop (or pass the profile's safe max when present). Add a test: oats at 17% →
  dry to 13% → `US No. 1`; at 13.1% → legacy `US No. 2`/`US No. 3` per the
  legacy branch.
- **Paired regressions:**
  - **Negative:** harvest oats at 17%, `dry_batch` to 13% → assert grade
    `US No. 1` after the fix (currently `US No. 2`).
  - **Positive:** dry oats to 14% (above the 13% safe max) → assert the grade
    does not jump to US No. 1; the discount persists.

---

## F5 (Medium) — No frozen-seedbed alert, no wet-harvest forecast and no harvest-window deadline alert for oats

- **Where:** `engine/observe-alerts.ts` emits a canola-specific
  `crop:canola_crust` alert using `soilTemperatureGate('canola', …)` and no
  generic cold-seedbed alert; there is no wet-harvest forecast alert (only
  `crop:standing_shatter` after shatter ≥ 5%); `cropSprayWindowAlert` does not
  cover oats. `tools/harvest-gates.ts#harvestWindowBlock` returns `null` for
  oats (only `dry_bean`, `sugar_beet` or year-offset windows), so the Jul 5–25
  window is only a booking-time warning (`outsideCatalogWindowWarning`).
- **Persisted before/after:** nothing is written; a correct agent cannot see the
  frozen seedbed / wet-harvest / window-end signals in `buildObservation`
  before damage.
- **Evidence class:** source-verified.
- **Severity:** Medium — observation/actionability gap, not a mint or corrupt
  state.
- **Exact fix:**
  1. Generalize the canola crust alert into a loop over all crops with a
     published `PLANTING_SLOPES` gate: when
     `!soilTemperatureGate(stand.cropId, field.soil.temperatureC)` and
     `crustLossPct >= 10`, emit `crop:cold_seedbed:<fieldId>` with
     `enablingTool: get_replant_advice` and a `deadlineDay` from
     `REPLANT_TRIGGERS`.
  2. Add a harvest-window deadline row for every crop with a `date_range`
     harvest window in `observe-alerts.ts` (mirroring `plantingWindowDeadlines`),
     `enablingTool: harvest_field`, using `cropCalendarWindow(harvest.window)`.
  3. Add a pre-harvest moisture forecast alert using
     `estimateFieldHarvestMoisturePct` when the predicted moisture is above the
     crop's `safe_storage_moisture_pct.max` (13% for oats) or a rain event is in
     the forecast, with `enablingTool: manage_storage` / `harvest_field`.
- **Paired regressions:**
  - **Negative:** plant oats into a 2 °C seedbed → assert
    `crop:cold_seedbed:F-001` is present with `get_replant_advice`.
  - **Positive:** plant oats into a 7 °C seedbed → assert the alert is absent;
    `get_field_status` still shows the correct stage.

---

## F6 (Medium) — `light test weight` (8% grade discount) is unreachable for oats at the derived test-weight band

- **Where:** `engine/crop-quality.ts#grainTestWeightBand` derives
  `testWeightLbPerBu = round((base − 2 + quality*6)*10)/10` with `base = 32`
  (so min 30) and `minTestWeightLbPerBu = round((base − 2)*10)/10 = 30`;
  `harvestGrade` returns `light test weight` only when
  `testWeightLbPerBu < minTestWeight` — never at 30. The top-grade floor is
  `min(58, 32) = 32`, so the worst reachable grade is `US No. 2` (2% discount).
- **Persisted before/after:** an oats lot at quality 0 stores `testWeight = 30`
  and grade `US No. 2`, not `light test weight`; the 8% discount in
  `GRADE_DISCOUNTS` is never used for oats.
- **Evidence class:** source-verified.
- **Severity:** Medium (prompt explicitly asks that low-test-weight lots settle
  on oats' own profile; the band never reaches the low-grade rung).
- **Exact fix:** either lower `minTestWeightLbPerBu` below the derived minimum
  (e.g. `base − 4 = 28`) so a poor crowd can trigger `light test weight`, or
  allow the band to derive below `base − 2` (e.g. `base − 3 + quality*7`) so the
  bottom of the stand-quality range is `light test weight`; keep the top-grade
  floor at the 32 lb/bu catalog band. Pin a crop-quality test for oats at
  `cumulativeQuality = 0`.
- **Paired regressions:**
  - **Negative:** harvest oats with poor cumulative quality → assert stored
    `testWeight ≤ 30` and grade `light test weight` (8% discount).
  - **Positive:** harvest oats with quality 1 → assert `US No. 1`, no discount.

---

## F7 (Low) — The exact 2.5 bu/ac seed rate cannot be entered on an odd-acre field because `plant_field` requires a whole-number `seedUnits`

- **Where:** `registry-work-order-planting.ts` validates `seedUnits` with
  `Number.isSafeInteger(seedUnits)` on both the whole-field path and
  `createZonedPlantingWorkOrder`. `2.5 bu/ac × N acres` (e.g. 15 ac → 37.5 bu)
  is fractional; the paths reject a non-integer seed amount unless the agent
  rounds to 37/38 bu and pays the 20% population floor.
- **Persisted before/after:** the exact catalog rate is persisted only when the
  acreage is even (the default 40 ac → 100 bu); otherwise the stand population
  factor is off by ±0.5 bu.
- **Ledger/NAV effect:** a small seed-cost/population inaccuracy, not a mint.
- **Evidence class:** source-verified.
- **Severity:** Low (minor unit friction; the default field is even-acre).
- **Exact fix:** allow fractional seed units for `bu/ac` / `lb/ac` rates by
  tracking seed quantity in hundredths of a bushel (or convert to pounds
  internally) instead of requiring `Number.isSafeInteger`; keep the integer
  check for seed-count rates. Validate against `targetUnits × 0.2`.
- **Paired regressions:**
  - **Negative:** plant oats on a 15-acre field with `seedUnits: 37.5` → assert
    acceptance and a `seedUnits` of 37.5 bu (or the documented rounding rule).
  - **Positive:** plant on 40 ac with 100 bu → unchanged.

---

## F8 (Low) — Two cited anchors are not exported module symbols (documentation hygiene)

- **Where:** `src/farmbench/catalog/seed-populations.ts#SEED_BUSHEL_CROP` is a
  module-internal `const`; `src/farmbench/tools/registry-work-order-harvest.ts#harvestHorizonDaysForCrop`
  is a re-export from `src/farmbench/tools/harvest-gates.ts`, not a declaration
  at the cited path.
- **Effect:** the prompt's anchor list is accurate about the symbol existing and
  being live, but `SEED_BUSHEL_CROP` cannot be imported and
  `harvestHorizonDaysForCrop` lives in a second file. No behavioural defect.
- **Evidence class:** source-verified.
- **Severity:** Low.
- **Exact fix (documentation only):** cite
  `src/farmbench/tools/harvest-gates.ts#harvestHorizonDaysForCrop`; either
  export `SEED_BUSHEL_CROP` (safe) or cite it as a constant in
  `seed-populations.ts`.
- **Paired regressions:** none needed (documentation).
