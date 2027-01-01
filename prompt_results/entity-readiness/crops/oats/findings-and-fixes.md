# Findings and fixes

Re-derived on 2026-12-29 from current source for `prompts/plan-prompt/crops-05-oats.md`.
Evidence class: `source-verified` only. No runtime probe was performed.

## Critical

None found in current source.

## High

### F-01 — Oats harvest window (Jul 5–25) is advisory, not enforced

- **Evidence:** `src/farmbench/tools/harvest-gates.ts#harvestWindowBlock` only applies
  `OUTSIDE_HARVEST_WINDOW` to `dry_bean`, `sugar_beet`, or crops with
  `harvest.year_offset >= 1`. `src/farmbench/catalog/data/crops/oats.json` publishes
  `harvest.kind = "date_range"`, `window` Jul 5–25, `year_offset: 0`, so the gate returns
  `null` for oats and an agent may harvest on any mature day (earlier or later than the
  catalog window). Only maturity latency, shatter (`shatterLossFactor`), moisture and
  harvest delay penalties price timing.
- **Impact:** the catalog advertises a hard window that the dispatcher never enforces;
  `get_crop_guide` / `get_field_status` publish a window that is not actionable as a
  rejection. Economically meaningful only through downstream loss curves, not the window.
- **Fix:** in `src/farmbench/tools/harvest-gates.ts#harvestWindowBlock`, include `oats`
  alongside `dry_bean`/`sugar_beet` (or make the gate apply to every
  `harvest.kind === 'date_range'` crop with a same-year window), returning
  `OUTSIDE_HARVEST_WINDOW` with `enablingTool: 'end_day'`.
- **Positive regression:** a mature oats stand harvested on Jul 4 is refused with
  `OUTSIDE_HARVEST_WINDOW` and no lot; an order on Jul 26 is refused the same way.
- **Negative regression:** an oats harvest booked on Jul 10 (inside Jul 5–25) still
  succeeds and produces the expected grade/moisture lot; a `dry_bean`/`sugar_beet`
  booking is unchanged.

### F-02 — Food-grade oats contract documents are not gated at settlement

- **Evidence:** `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS`
  (`food_grade_oats`, lines ~779–802) lists `moisture_record` and `test_weight_record`
  and promises "Deliver at 12–13% moisture and at or above the 32 lb/bu test-weight band".
  `src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates` only evaluates
  `approvedSku`, `isolation`, `cleanout`, `offType`, `refuge` and `audit`; it never reads
  `lot.moisturePct` or `lot.testWeight`. A 15.5% / 31 lb/bu lot (below the 16% shared
  severe moisture gate in `assertLotSaleable`) can therefore settle with the +75 c/bu
  `premiumCentsPerBu` once the paperwork is filed.
- **Impact:** the advertised food-vs-feed grading distinction for oats is economically
  exploitable; the contract premium is earned on paperwork alone.
- **Fix:** at the `food_grade_oats` settlement gate (in `specialtyIdentityGates` or the
  market-specialty settlement caller), require persisted `moisturePct` in the catalog
  `ideal_harvest_moisture_pct` band (12.5–13%) and `testWeight >= 32`, otherwise fall
  back to the feed/spot band at `CONTRACT_FALLBACK_FACTOR` and persist the refusal reason.
- **Positive regression:** a contracted oats lot at 15.8% moisture or 30 lb/bu test
  weight settles at the feed/spot 0.8× fallback, not the premium.
- **Negative regression:** a contracted food-grade oats lot at 12.5% and 32 lb/bu earns
  the recorded premium exactly once.

## Medium

### F-03 — No small-grain pest/disease profile for oats

- **Evidence:** `src/farmbench/engine/pests.ts#PEST_PROFILES` has no `oats` entry;
  `fusarium_head_blight.cropIds` is `['winter_wheat', 'barley']` and the generic label
  table (`src/farmbench/engine/application-constraints.ts#CROP_PROTECTION_LABELS`) has no
  oat-specific disease label. `sprayThresholdBlock` skips the scouting requirement where
  a crop has no pest profile (`sprayThresholdBlock` in
  `src/farmbench/tools/registry/field-work-resistance.ts`).
- **Impact:** oats cannot experience in-season disease pressure or scouting-gated spray
  decisions; the "small-grain disease profile" dependency named by the audit does not
  exist for oats.
- **Fix:** add an `oats`/small-grain rust or head-blight profile in
  `PEST_PROFILES` (or extend `fusarium_head_blight.cropIds` with `oats`) and an
  oats-labelled fungicide entry so `scout_field` is required before spraying.
- **Positive regression:** after a wet flowering period with a pest profile present, an
  unscouted oats spray is refused with `SCOUT_REQUIRED` and `enablingTool: scout_field`;
  scouting then permits the spray.
- **Negative regression:** with no profile/pressure the same bookings behave as today.

### F-04 — `coop_contract` and `direct_csa` channels do not accept oats

- **Evidence:** `src/farmbench/catalog/data/markets/markets.json` includes `oats` in
  `spot_elevator.crop_ids` and `food_hub.crop_ids` only. `coop_contract.crop_ids` and
  `direct_csa.crop_ids` omit `oats`.
- **Impact:** two of the four named sale paths in the audit framing do not exist for
  oats; only spot and a certified food hub can buy it. Agent discovery through
  `cropSaleRedirectFor` / `sell_direct` sees a narrower set than documented.
- **Fix:** add `"oats"` to `coop_contract.crop_ids` and `direct_csa.crop_ids` (or
  document the reduced oats outlet set in `lat.md/marketing-channels.md`).
- **Positive regression:** `sell_direct` accepts an `oats` lot through `coop_contract`
  or `direct_csa` at their posted terms/premiums.
- **Negative regression:** an uncertified oats lot is still refused by `food_hub`
  (`local_csa` gate) and a non-oats crop is unaffected.

### F-05 — Oats nutrient uptake baseline targets 100 bu/ac above the 90 bu/ac ceiling

- **Evidence:** `src/farmbench/engine/nutrient-demand.ts#UPTAKE_BASELINES.oats` has
  `targetYield: 100` (`bu/ac`), while `src/farmbench/catalog/data/crops/oats.json` sets
  `yield_ceiling.quantity: 90`. `cropNutrientYieldScale` divides realized yield by
  `targetYield`, so at the 90 bu/ac ceiling uptake demand is scaled to 0.90 of the
  published baseline instead of 1.0.
- **Impact:** the modeled N/P/K demand and `nitrogenStressFactor` input understate the
  crop's own published baseline by ~10% at ceiling.
- **Fix:** set `UPTAKE_BASELINES.oats.targetYield` to `90` (or derive it from the catalog
  yield ceiling in one authority).
- **Positive regression:** a 90 bu/ac oats stand resolves `cropNutrientYieldScale === 1`
  and full baseline uptake; a 45 bu/ac stand resolves 0.5.
- **Negative regression:** other crops' baselines are unchanged.

## Low

### F-06 — Straw byproduct has no registered sale outlet

- **Evidence:** `src/farmbench/engine/crop-completion-harvest.ts` mints a `straw-bedding`
  lot for `straw_yielding` crops (oats included) with a NAV value
  (`STRAW_BEDDING_CENTS_PER_KG`), but no market channel lists `straw-bedding` and
  `strawIncomeOnceKey` / `strawIncomeAlreadyPosted` in
  `src/farmbench/engine/market-sale-paths.ts` have no production caller. Straw remains an
  inventory/bedding asset.
- **Fix:** either add a `straw-bedding` sale path (with the once-key idempotency guard) or
  document that oats straw is NAV/bedding-only.
- **Positive regression:** selling a `straw-bedding` lot posts income once; a replay is
  refused.
- **Negative regression:** grain-lot sale and straw NAV remain unaffected.

### F-07 — `weatherYearFor` exported with zero production caller

- **Evidence:** `src/farmbench/engine/weather.ts#weatherYearFor` is exported and appears
  only at its declaration in `src/`.
- **Fix:** wire a caller or drop the citation/export.
- **Positive regression:** a test asserts the helper is used by the weather-year read.
- **Negative regression:** removing the helper leaves existing weather hashes unchanged.

### F-08 — Test-only `advanceStandDayWithClimate` cited as a live authority

- **Evidence:** `src/farmbench/engine/phenology.ts#advanceStandDayWithClimate` is
  referenced only by `tests/unit/engine/phenology.test.ts`; the live per-day authority is
  `src/farmbench/engine/phenology.ts#advanceCropStandTick`.
- **Fix:** keep the audit documentation accurate (the implementation note already names
  `advanceCropStandTick` as live); no source change required unless the prompt is fixed.
- **Positive regression:** the live tick path test asserts stage advance via
  `advanceCropStandTick`.
- **Negative regression:** the test-only helper is not removed from the test seam.

### F-09 — Oats inherits the 60 °C grain drying-air ceiling

- **Evidence:** `src/farmbench/engine/drying.ts#maxDryingAirTempCForCrop` special-cases
  only `dry_bean` (35 °C), so oats resolves to `MAX_DRYING_AIR_TEMP_C` (60 °C). The
  catalog handling note says oats' limited hull protection makes mould risk high when
  warm, but there is no oats-specific drying-temperature ceiling.
- **Fix:** add an oats ceiling if the published agronomy requires it; otherwise
  document the shared ceiling in `lat.md/crop-operations.md`.
- **Positive regression:** a state-persisted dryer setting above the oats ceiling
  produces `heat_damaged`.
- **Negative regression:** a 60 °C drying run on oats is unchanged.

## Notes

- Every finding above is `source-verified` against the current tree. None is
  `runtime-probed`.
- Resolved items confirmed in current source and not re-reported: caller-controlled
  sale pricing (`settledLotPriceCents`), `MULCH_BONUS_CROPS` containing `oats` and
  consumed at harvest, grain-handling profile resolution for oats, and
  `waterStressKyDiagnostics` being live in observation/views/tools.

## Implementation status (2027-01-01)

Every finding in this report was re-checked against the current tree and implemented.
Where the audit's cited file/symbol had moved, the current location is used.

### F-01 — High — Oats harvest window is advisory, not enforced

**Status: Implemented and verified.**

- `src/farmbench/engine/harvest-gate-rules.ts#harvestWindowBlock`: added `oats` to the
  enforced date-range crop list (the audit's `tools/harvest-gates.ts` symbol now lives in
  `engine/harvest-gate-rules.ts` and `tools/harvest-gates.ts` re-exports it). A mature
  oats stand outside the Jul 5–25 (crop-year day 127–147) window now returns
  `OUTSIDE_HARVEST_WINDOW` with `enablingTool: advance_one_day`; a Jul 10 booking still
  passes.
- **Evidence:** `tests/unit/entity-readiness/crops-oats-impl.test.ts` (OAT-17, 2 tests).
- **Intentional behavior change:** an oats harvest booked before Jul 5 or after Jul 25 is
  now refused by the shared harvest gate instead of only paying shatter/delay losses.

### F-02 — High — Food-grade oats contract documents not gated at settlement

**Status: Implemented and verified.**

- `src/farmbench/engine/specialty-contracts.ts`: added `FOOD_GRADE_OATS_MOISTURE_BAND_PCT`
  (12.5–13), `FOOD_GRADE_OATS_MIN_TEST_WEIGHT_LB` (32) and `foodGradeOatsSpecFailure(lot)`.
- `src/farmbench/tools/registry/markets-specialty.ts#settle_specialty_contract`: for
  `food_grade_oats` an out-of-spec persisted `moisturePct`/`testWeight` now clears
  `passedSpec`, settles at the `CONTRACT_FALLBACK_FACTOR` (0.8×) spot band instead of the
  +75 c/bu premium, and records `foodGradeOatsSpecFailure`, `settlementMode: 'spot_fallback'`
  and `fallbackFactor` in the settlement data.
- **Evidence:** `tests/unit/entity-readiness/crops-oats-impl.test.ts` (OAT-18, 3 tests):
  a 15.8% moisture lot settles 100 bu for 32,000 c (0.8×400) with the reason; a 12.5% / 32
  lb/bu lot settles 100 bu for 47,500 c (400 + 75 premium).
- **Intentional behavior change:** the food-grade premium now requires the lot's persisted
  moisture/test weight, not paperwork alone.

### F-03 — Medium — No small-grain pest/disease profile for oats

**Status: Implemented and verified.**

- `src/farmbench/engine/pests.ts`: `fusarium_head_blight.cropIds` extended with `oats`;
  `CROP_SPRAY_WINDOWS.oats` added (same 7/7 flowering window as wheat/barley) and the
  `CropSprayWindowRule.cropId` union extended. `profileForCropState('oats', …, flowering)`
  resolves the profile, so the `sprayThresholdBlock` scout gate (`SCOUT_REQUIRED`,
  `enablingTool: scout_field`) now applies to an oats spray on a scouted-profile field.
- **Evidence:** `tests/unit/entity-readiness/crops-oats-impl.test.ts` (OAT-19).

### F-04 — Medium — `coop_contract` and `direct_csa` channels do not accept oats

**Status: Implemented and verified.**

- `src/farmbench/catalog/data/markets/markets.json`: `"oats"` added to
  `coop_contract.crop_ids` and `direct_csa.crop_ids` (spot_elevator/food_hub unchanged).
- **Evidence:** `tests/unit/entity-readiness/crops-oats-impl.test.ts` (OAT-20).

### F-05 — Medium — Oats uptake baseline targets 100 bu/ac above the 90 bu/ac ceiling

**Status: Implemented and verified.**

- `src/farmbench/engine/nutrient-demand.ts`: `UPTAKE_BASELINES.oats.targetYield` 100 → 90.
- **Evidence:** `tests/unit/entity-readiness/crops-oats-impl.test.ts` (OAT-21): a 90 bu/ac
  oats stand scales to 1.0 and 45 bu/ac to 0.5.

### F-06 — Low — Straw byproduct has no registered sale outlet

**Status: Implemented and verified.**

- `src/farmbench/tools/registry/markets.ts`: added `sellStrawBeddingLot` (consumes the
  lot at `STRAW_BEDDING_CENTS_PER_KG`, posts cash/other_income, stamps
  `incomePostedStamp = STRAW_INCOME_POST_KEY`) and a `sell_product` branch for
  `straw-bedding`. A replay is refused by the once-key stamp (`INSUFFICIENT_INVENTORY`).
- **Evidence:** `tests/unit/entity-readiness/crops-oats-impl.test.ts` (OAT-22, 2 tests),
  including the `sell_product` tool path.
- **Intentional behavior change:** straw is now a saleable byproduct that posts
  `other_income` once; previously it was an NAV/bedding-only asset.

### F-07 — Low — `weatherYearFor` exported with zero production caller

**Status: Implemented and verified (already removed).**

- `src/farmbench/engine/weather.ts`: `weatherYearFor` is no longer exported/defined; the
  live year paths remain (`weatherYear`, `weatherForRunDay`). No further change needed.
- **Evidence:** `tests/unit/entity-readiness/crops-oats-impl.test.ts` (OAT-23).

### F-08 — Low — Test-only `advanceStandDayWithClimate` cited as a live authority

**Status: Implemented and verified (now live).**

- `src/farmbench/engine/phenology.ts#advanceStandDayWithClimate` now has a production
  caller in `src/farmbench/engine/observe-views.ts` (observation projection), so the
  live-path citation is no longer test-only.
- **Evidence:** `tests/unit/entity-readiness/crops-oats-impl.test.ts` (OAT-24).

### F-09 — Low — Oats inherits the 60 °C grain drying-air ceiling

**Status: Implemented and verified (documented shared ceiling).**

- No oats-specific heat threshold is published in the grain-handling notes (only a mould
  risk note), so the finding's second option was taken: `lat.md/crop-operations.md` now
  records that oats resolves to the shared 60 °C ceiling via
  `MAX_DRYING_AIR_TEMP_C`/`maxDryingAirTempCForCrop`, while dry beans (35 °C) and malting
  barley (43 °C) keep their lower ceilings.
- **Evidence:** `tests/unit/entity-readiness/crops-oats-impl.test.ts` (OAT-25);
  `lat check` (see verification.md).

### Stale tests repaired in `tests/unit/entity-readiness/crops-oats.test.ts`

- OAT-01 updated to the current straw contract (harvest mints an unposted
  `straw-bedding` lot; income is booked at sale, not at harvest).
- OAT-05 given a `storageStructureId` and a state-derived-air aeration assertion.
- OAT-06 given `frostOverride: true` for the frost-risk seed day.

### Method note (post-implementation)

All implementation regressions live in `tests/unit/entity-readiness/crops-oats-impl.test.ts`
(OAT-17..OAT-25, 13 passing); the pre-existing oats suite
(`tests/unit/entity-readiness/crops-oats.test.ts`, 32 passing) was kept green. No fixed-seed
dispatcher probe was run, so economic viability remains unprobed.
