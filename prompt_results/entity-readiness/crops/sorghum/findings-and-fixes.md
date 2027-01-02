# Findings and fixes

Re-derived from the current tree on 2026-12-29 for `prompts/plan-prompt/crops-06-sorghum.md`.
Evidence class for every row: `source-verified`. No runtime probe was performed.

| Id | Severity | Finding | Exact fix | Positive / negative regression scenario |
|---|---|---|---|---|
| F-01 | High | `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` `ip_sorghum` has no `allowedCropIds`, and `src/farmbench/tools/registry/markets-specialty.ts` only calls `specialtyProgrammeAcceptsCrop` inside the flower-programme/lot branch (line ~1194). A non-sorghum lot can therefore settle the sorghum IP premium. | Add `allowedCropIds: ['sorghum']` to `ip_sorghum` and run `specialtyProgrammeAcceptsCrop(programmeId, lot.productId)` for every programme (not only flowers) before settlement. | Positive: a corn lot labelled with `ip_sorghum` is refused (`UNIT_MISMATCH_CODE`/`CROP_SCOPE`); a sorghum lot settles the premium. Negative: a sorghum lot with matching documents still settles. |
| F-02 | High | `src/farmbench/catalog/data/markets/markets.json` omits `sorghum` from the `crop_ids` of `coop_contract`, `direct_csa` and `food_hub`. Only `spot_elevator` and the `ip_sorghum` specialty programme accept a sorghum lot; the prompt's co-op/CSA/food-hub outlets refuse it. | Add `sorghum` to the `crop_ids` of the three grain-direct channels, preserving the 450¢/bu reference and existing premium/discount bands. | Positive: `sell_direct` to `direct_csa` and `food_hub` accepts a sorghum lot and pays standing-scaled terms; negative: an unlisted crop is still refused. |
| F-03 | Medium | `src/farmbench/engine/timing-curves.ts#CONTRACT_DISCOUNTED_CROPS` omits `sorghum`, so `contractSettlementMode('sorghum', false)` returns `'contract'` and an unsigned sorghum lot never takes the `CONTRACT_FALLBACK_FACTOR = 0.8` fallback. | Add `'sorghum'` to `CONTRACT_DISCOUNTED_CROPS` (it flows into `CONTRACT_FALLBACK_AUTHORISED_CROPS` unless strict-gated). | Positive: an uncontracted sorghum harvest settles at 0.8× the spot band; a signed `ip_sorghum` contract settles at full band. Negative: `contractSettlementMode('corn', false)` is unchanged. |
| F-04 | Medium | `src/farmbench/tools/harvest-gates.ts#harvestWindowBlock` only gates `dry_bean`, `sugar_beet` and `year_offset ≥ 1`; sorghum's dated Sep 15–Oct 31 window has no settlement consequence. | Include `sorghum` in the dated-window gate, or add an explicit window haircut in `engine/crop-completion-harvest.ts` and keep `get_crop_guide`'s output consistent. | Positive: a mature sorghum stand cut Sep 10 or Nov 10 is blocked or haircut; negative: a Sep 20 cut passes. |
| F-05 | Medium | `src/farmbench/engine/nutrient-demand.ts` sorghum `targetYield: 120` exceeds the catalog `yield_ceiling` of 110 bu/ac, and `nitrogenKgHa: 145` exceeds the 100 lb/ac reference (≈112 kg/ha), so a plan sized to the published reference can show a permanent sufficiency gap. | Set the sorghum uptake baseline targetYield to 110 and reconcile `nitrogenKgHa` with the 100 lb/ac reference; assert the baseline does not exceed `yield_ceiling`. | Positive: `cropUptakeBaseline('sorghum').targetYield <= 110` and N demand matches the 100 lb/ac recommendation; negative: an over-application is still disclosed. |
| F-06 | Medium | Whole-field planting uses `calibratedPlantingYieldFactor` (sorghum table has no early tier, returns 1 before day 172), while zoned planting uses `plantingDateYieldFactor` (0.003/day early). The same early planting day settles differently by field shape. | Align `CALIBRATED_PLANTING_WINDOWS.sorghum` with the catalog window and add early-loss tiers, or route both paths through one planting-date authority. | Positive: pre-optimal planting yields the same `plantingFitness` whole-field and zoned; negative: planting at/after the optimum returns 1. |
| F-07 | High | `src/farmbench/engine/calibrated-finance.ts#RMA_CROP_PROFILES` has no `sorghum` entry, so `tools/registry/insurance.ts` refuses sorghum enrollment with `UNSUPPORTED_CROP` and `policy.finalPlantingDay` is never set. The day-170 prevented-planting calendar in `timing-curves.ts#FINAL_PLANTING_DAYS` is therefore never used by the insurance claim path. | Add a provisional sorghum profile to `RMA_CROP_PROFILES` (projected/harvest price from the 450¢/bu catalog reference, APH from the 110 bu/ac ceiling, `finalPlantingDay: 170`, prevented-planting factor 0.55–0.6) so enrollment and prevented-planting claims work. | Positive: enrolling a sorghum policy succeeds and a prevented-planting claim is refused when the event starts after day 170; negative: a claim before day 170 settles. |
| F-08 | Low | `src/farmbench/engine/markets.ts#DEFAULT_PRICE_PROFILES.sorghum.basePriceCents` is 500 while the catalog publishes 450¢/bu. Live runs override it from the catalog, so the two agree at runtime, but a no-catalog fallback prices sorghum at corn's 500¢/bu. | Set the sorghum fallback profile to 450 (and keep `BASE_PRICES_CENTS` derived from it). | Positive: no-catalog market state prices sorghum at 450; negative: catalog override still wins when supplied. |

## Notes

- All eight findings are source-verified; none are runtime-probed.
- The post-remediation items named in the prompt were re-verified and are not re-filed:
  `waterStressKyDiagnostics` is live in observation/view/tool paths; `MULCH_BONUS_CROPS`
  includes `sorghum`; grain-handling profiles resolve to the sorghum row; the explicit
  0.65 Ky is the consumed drought hedge (not a missing-entry fallback); caller-controlled
  sale pricing is fixed by `settledLotPriceCents`.
- Advisory-only helpers documented in lat.md (`waterStressFactor`, `lodgingLossFactor`,
  `advanceStandDayWithClimate`) are not counted as open findings; live paths are
  `etDeficitYieldFactor`, `lodgingStressFactor` and `advanceCropStandTick`.
- The published sorghum magnitudes carry `confidence: low` provenance and should stay
  labelled provisional.

## Implementation status

Re-verified and implemented 2027-01-02 on the shared working tree. All eight findings
are fixed and covered by regression tests in
`tests/unit/entity-readiness/crops-sorghum-impl.test.ts` (11 tests, 36 assertions).

| Id | Severity | Status | Files and symbols changed | Test / evidence | Behaviour change |
|---|---|---|---|---|---|
| F-01 | High | Implemented and verified | `src/farmbench/catalog/data/specialty/specialty_programmes.json` — `ip_sorghum.allowedCropIds = ["sorghum"]`. The per-programme `specialtyProgrammeAcceptsCrop` gate at `tools/registry/markets-specialty.ts:1782` was already in place in the current tree, so the missing `allowedCropIds` was the only gap. | `SOR-IMP-01` — programme accepts sorghum, refuses corn/soybean; a corn lot labelled `ip_sorghum` is refused with `UNIT_MISMATCH` at `settle_specialty_contract`. | A non-sorghum lot can no longer settle the sorghum IP premium. |
| F-02 | High | Implemented and verified | `src/farmbench/catalog/data/markets/markets.json` — added `sorghum` to `crop_ids` of `coop_contract`, `direct_csa`, `food_hub`. | `SOR-IMP-02` — all four grain-direct channels list sorghum. | Sorghum lots can sell through the co-op, CSA and food-hub channels. |
| F-03 | Medium | Implemented and verified | `src/farmbench/engine/timing-curves.ts` — added `'sorghum'` to `CONTRACT_DISCOUNTED_CROPS`. | `SOR-IMP-03` — `contractSettlementMode('sorghum', false) === 'spot_fallback'`, `decision.factor === 0.8`, signed returns `'contract'`; corn unchanged. | Uncontracted sorghum settles at the published 0.8× fallback. |
| F-04 | Medium | Implemented and verified | `src/farmbench/engine/harvest-gate-rules.ts` — `harvestWindowBlock` now includes `sorghum` in the dated-window gate (doc comment updated). | `SOR-IMP-04` — Sep 15–Oct 31 (run days 199–245) enforced; day 198 and 246 blocked, 200 and 245 allowed. | A mature sorghum stand can no longer be cut outside the catalog window. |
| F-05 | Medium | Implemented and verified | `src/farmbench/engine/nutrient-demand.ts` — `UPTAKE_BASELINES.sorghum.targetYield` 120 → 110, `nitrogenKgHa` 145 → 112 (the 100 lb/ac catalog reference); shape comment updated. | `SOR-IMP-05` — baseline target 110, N 112; `cropNutrientYieldScale` at 110 bu/ac is 1.0. | The baseline no longer exceeds the 110 bu/ac ceiling or the 100 lb/ac N reference. |
| F-06 | Medium | Implemented and verified | `src/farmbench/engine/timing-curves.ts` — `CALIBRATED_PLANTING_WINDOWS.sorghum` gained `earlyLossPerDay: 0.003`; both field shapes already route through the single `plantingDateFitnessFactor` authority. | `SOR-IMP-06` — pre-optimal day 120 `plantingDateFitnessFactor === 0.925`, day 145/150 === 1, day 172 < 1. | Whole-field and zoned plantings take the identical early-planting penalty. |
| F-07 | High | Implemented and verified | `src/farmbench/engine/calibrated-finance.ts` — added provisional `RMA_CROP_PROFILES.sorghum` (450¢/bu price, APH 110, `finalPlantingDay: 170`, `preventedPlantingFactor: 0.6`, provisional premium ladder). | `SOR-IMP-07` — profile published; `enroll_insurance` accepts a sorghum policy (APH 110, finalPlantingDay 170); a prevented-planting claim before day 170 settles and after day 170 returns `DEADLINE_PASSED`. | Sorghum is now insurable and its day-170 prevented-planting calendar is live. |
| F-08 | Low | Implemented and verified | No code change needed in this pass: `src/farmbench/engine/markets.ts` already derives `DEFAULT_PRICE_PROFILES.sorghum.basePriceCents` from the catalog (`catalogProfileBasePriceCents('sorghum')` = 450). | `SOR-IMP-08` — `DEFAULT_PRICE_PROFILES.sorghum.basePriceCents === 450`. | None (already correct in the current tree). |

### Verification commands

- `bun test tests/unit/entity-readiness/crops-sorghum-impl.test.ts` — 11 pass, 0 fail.
- `bun test tests/unit/entity-readiness/crops-sorghum.test.ts` — 21 pass, 3 pre-existing
  failures unrelated to these findings (pumpkin water-stress entry, storage-sensitive
  readout drift, corn early-planting tier — all present in HEAD before this pass).
- `bun test tests/unit/catalog/markets.test.ts tests/contract-sale-gate.test.ts` —
  market-catalog tests pass; one pre-existing `contract-sale-gate` failure
  (`bale_straw` residue 150 vs 0) unrelated to this pass.
- `bunx biome check` on the five touched source files and the new test file — clean.
