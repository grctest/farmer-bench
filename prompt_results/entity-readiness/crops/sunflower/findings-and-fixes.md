# Findings and fixes — sunflower audit

Re-derived on 2026-12-29 from the current tree for
`prompts/plan-prompt/crops-07-sunflower.md`. Evidence class: `source-verified`
for every finding. No runtime probe was executed. Severity: Critical (core-loop
blocker / state corruption / harness crash / money mint), High (advertised
capability dead, materially misleading, economically exploitable or major
compliance gap), Medium (partial mechanic, hidden state, material friction),
Low (localized schema/document/helper drift).

## Summary

| Id | Severity | Area | Finding |
|---|---|---|---|
| F-01 | High | Specialty identity | `sunflower_oil` oil/FFA thresholds are catalog prose, not a gate |
| F-02 | High | Sale / moisture | Shared severe-moisture gate is bushel-only; lb sunflower lots skip it at direct/specialty/settle_elevator |
| F-03 | High | Pollination | No hired-hive / rent-in path; `fs25_boosted` boost only reachable with an owned apiary |
| F-04 | Medium | Elevator settlement | `settle_elevator` applies per-bushel drying fee to pounds (and is unreachable for lb lots) |
| F-05 | Medium | Harvest calendar | Oct 1–Nov 10 harvest window is advisory for year-0 crops (sunflower not blocked) |
| F-06 | Medium | Nutrition calibration | Sunflower uptake baseline targets 2,500 lb/ac above the 2,200 lb/ac ceiling |
| F-07 | Medium | Pollination observability | Hive requirement/shortfall only published at `flowering`, too late to arrange before bloom |
| F-08 | Medium | Nutrition guidance | No sunflower N recommendation band/split; `get_small_grain_n_guidance` rejects sunflower |
| F-09 | Low | Specialty scope | `sunflower_oil` lacks `allowedCropIds` |
| F-10 | Low | Dead exports | `advanceStandDayWithClimate` (test-only) and `weatherYearFor` have zero production callers |
| F-11 | Low | Planting curve | `calibratedPlantingCropForCrop` omits sunflower (slope curve is used) |
| F-12 | Medium | Water stress | Catalog `water_sensitivity_peak: 'seed fill'` is not mapped in `WATER_STRESS_KY` |

Previously noted caveats that are **resolved in current source** (do not
re-report as open): the 0.9 final-stand fraction is applied to sunflower yield
(`crop-completion.ts#applyPlantCompletion`), pollination response is live in
`bees.ts` and `crop-completion-harvest.ts`, `waterStressKyDiagnostics` is
called by observation/views/tools, caller sale pricing is fixed by
`settledLotPriceCents`, `MULCH_BONUS_CROPS` is consumed at harvest, and grain
handling resolves to the sunflower oilseed profile.

---

## F-01 (High) — sunflower_oil oil/FFA thresholds are prose only

**Evidence.** `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS`
lists `oil_spec` in `sunflower_oil.documents` and states "oil below 40% or FFA
above 2% forfeits the premium". `specialtyIdentityGates` in the same file
computes `approvedSku, isolation, cleanout, offType, refuge, audit` only — no
oil or FFA gate. `SpecialtyIdentityRecord` has no `oilPct`/`ffaPct` field.
`file_specialty_document` (`tools/registry/markets-specialty.ts`) accepts the
document label with no numeric payload. Therefore a caller can file the
document and be paid the 120¢/bu (4¢/lb) premium without a lab measurement.

**Fix.** Add `oilPct?: number; ffaPct?: number` to
`SpecialtyIdentityRecord`; derive them from a persisted sample/lab record
(`sample_lot` / lab result), never a caller boolean. In
`specialtyIdentityGates`, add an `oilSpec` gate when
`terms.documents.includes('oil_spec')`: `oilPct >= 40 && ffaPct <= 2`; fail
closed (`IDENTITY_GATES_FAILED`) when missing. Extend `sample_lot` to persist
the measured oil/FFA values for a sunflower lot.

**Regression — positive.** A `sunflower_oil` lot with persisted oil 42% and
FFA 1.5% passes `IDENTITY_GATES_FAILED`/`specialtyIdentityGates` and settles
the IP premium. **Negative.** A lot with oil 38% or FFA 3% (or a missing lab
result) fails the gate and receives no premium; the lot id is unchanged and
can still be sold via `sell_spot` at commodity.

---

## F-02 (High) — Shared severe-moisture gate skips lb sunflower lots

**Evidence.** `src/farmbench/engine/elevator.ts#assertLotSaleable` returns
`null` at the first guard when `lot.unit !== 'bu'` (line 443). That helper is
the shared sale gate for `sell_direct` (`tools/registry/market-channels.ts`),
`sell_specialty` (`markers-specialty.ts`), and `settle_elevator`
(`tools/registry/logistics.ts`). Sunflower lots are `unit: 'lb'`, so a 25%
moisture sunflower lot is not rejected and pays no scale shrink/drying at
those outlets. Only `sell_spot` has its own oilseed check
(`quantityBu = quantity / oilseedLbPerBu` then
`elevatorMoistureDisposition`). The repo test
`tests/unit/entity-readiness/crops-sunflower.test.ts` only exercises
`sell_spot` for the 20% rejection.

**Fix.** Have `assertLotSaleable` resolve the oilseed profile via
`grainHandlingCropIdFor`/`oilseedLbPerBushel` so a non-`bu` oilseed lot is
subject to the 15% severe gate. For outlets that accept direct field
moisture, apply the catalog scale shrink/drying or an equivalent documented
moisture dock before settlement (shared helper with `sell_spot`); otherwise
refuse wet lots with `ELEVATOR_REJECTED` and enabling `manage_storage` /
`dry_batch`. Ensure all four outlets (spot, direct, specialty, elevator
settle) share one gate.

**Regression — positive.** A 20% moisture 3,000 lb sunflower lot is refused
at `sell_direct`, `sell_specialty` and `settle_elevator` with
`ELEVATOR_REJECTED`, `enablingTool: manage_storage`, and state unchanged.
**Negative.** An 8% lot settles normally with no shrink and full proceeds.

---

## F-03 (High) — No hired-hive / rent-in pollination service

**Evidence.** `src/farmbench/engine/pollination-crops.ts#CROP_POLLINATION`
maps `sunflower: [0.5, 0.5]`; `bees.ts#pollinationFactor` needs
`effectiveHives > 0`. `rentedHivesForField` and
`activePollinationContractColonyIds` read `state.apiaryContracts`, but
`pollinationOffers` in
`src/farmbench/tools/livestock/registry-apiary-contracts.ts` returns offers
only when the farm already has its own live colonies (`maxHives > 0`) and the
code explicitly says "the farm is the beekeeper in this market: it rents its
own colonies out." No tool or catalog channel offers a rent-in / external
pollination service. `get_crop_guide` still advertises "place hives at bloom
with manage_bees or book a pollination contract" (`oilseedPollination`), and
`get_field_status` points at `manage_bees`, which cannot add hives for a
sunflower-only farm. The prompt's `fs25_boosted` decision and its cost/benefit
test are therefore unreachable without an apiary enterprise.

**Fix.** Add an external pollination-service channel (e.g. an apiary-contract
`direction: 'rent-in'` offer produced from a beekeeper neighbour, with a
per-hive fee, a field binding and bloom window) that debits cash and makes
`rentedHivesForField` count those hives; surface its cost and per-acre hive
need in `get_crop_guide` and `get_field_status`. If the design intentionally
requires an owned apiary, correct the guide/status copy and the prompt
expectation instead.

**Regression — positive.** A sunflower-only farm accepts a 0.5 hive/ac
rent-in offer before bloom; `pollinationFactor` rises above 1 at flowering
and is applied at harvest, with the fee on the ledger. **Negative.** Without
hives the harvest pollination factor stays at the low bound (0.925) and
`shortfallPct` / `pollinationDeficit` is published with an enabling tool.

---

## F-04 (Medium) — settle_elevator mixes pounds and per-bushel drying fee

**Evidence.** `src/farmbench/tools/registry/logistics.ts#settle_elevator`
passes `lot.quantity` (pounds for sunflower) to
`rankHaulDestinations` (line 1671) and to `wetLotSettlementAdjustment`
(line 1793), whose `grossFeeCents = quantity * feeRate * points` assumes a
bushel quantity. The catalog drying rate is 4–8¢/bu/point, so a pound lot is
overcharged by ~30× at the 30 lb/bu basis. `sell_spot` correctly converts
`quantityBu = quantity / oilseedLbPerBu` before the same helper. In addition
`haul_load` refuses non-`bu` lots (`logistics.ts` line 1043), so
`settle_elevator` (which requires `lot.storageStructureId === 'elevator'`) is
currently unreachable for sunflower.

**Fix.** In `settle_elevator` (and `rankHaulDestinations`), resolve
`isOilseedWeightLot(lot)` / `oilseedLbPerBushel` and compute per-bushel rates
from `quantity / lbPerBu`, then convert `paidQuantityBu` back to pounds for
cash. Either allow `haul_load` to move an oilseed lb lot to elevator storage
or make the `sell_spot` elevator route the documented sole path and remove the
unreachable promise.

**Regression — positive.** A 30,000 lb sunflower lot at 15% moisture (5 pts
over the 10% gate) is billed 5 × 6¢/bu on 1,000 bu = 30,000¢, not 30,000 ×
… = 900,000¢. **Negative.** A dry 8% lot is not charged a drying fee; a
bushel corn lot keeps its existing per-bushel math unchanged.

---

## F-05 (Medium) — Harvest window not enforced for year-0 sunflower

**Evidence.** `catalog/data/crops/sunflower.json` has
`harvest { kind: 'date_range', window: Oct 1–Nov 10, year_offset: 0 }`.
`src/farmbench/tools/harvest-gates.ts#harvestWindowBlock` returns `null`
unless `year_offset >= 1` or the crop is `dry_bean`/`sugar_beet` (lines
69–76). `createHarvestWorkOrder` relies on that block (line 280), so a
mature sunflower can be harvested at any date in the 365-day horizon. Early
harvest is still blocked by the maturity gate (`ZONE_NOT_MATURE`); late
harvest is priced by `daysDelayed` shatter/bird losses, not by a window
refusal. The exact Oct 1–Nov 10 window is published in the guide/status but
has no enforcement consequence.

**Fix.** Extend `harvestWindowBlock` to enforce year-0 date-range windows
(e.g. refuse with `OUTSIDE_HARVEST_WINDOW` and a documented `lateHarvest`
override, or apply a window-close haircut) for sunflower; alternatively mark
the window explicitly advisory in the catalog and guide. Add a regression
pinning the chosen behaviour.

**Regression — positive.** A Nov 12 harvest of a mature sunflower is refused
or takes the documented late-window penalty and returns an enabling tool.
**Negative.** An Oct 20 harvest within the window settles with no window
penalty.

---

## F-06 (Medium) — Uptake baseline above the catalog yield ceiling

**Evidence.** `src/farmbench/engine/nutrient-demand.ts#UPTAKE_BASELINES`
sets `sunflower: { targetYield: 2500, targetYieldUnit: 'lb/ac', nitrogen 112,
P2O5 42, K2O 126 }`, while the catalog ceiling is 2,200 lb/ac
(`catalog/data/crops/sunflower.json`). `cropNutrientYieldScale` prorates the
total by `actualYieldPotential / targetYield`, so the 2,200 lot is scaled to
0.88 and cannot overdraw — the defect is a calibration/consistency mismatch,
not a soil-pool overdraw. It also makes the 50 lb/ac reference and the total
uptake baseline harder to reconcile.

**Fix.** Set the baseline `targetYield` to the catalog 2,200 lb/ac (or
document the generic 2,500 calibration and emit the baseline target in
`get_nutrient_status`), and keep the N/P/K baseline totals consistent with the
published 50 lb/ac reference.

**Regression — positive.** A 2,200 lb/ac potential lot has yieldScale 1.0 and
the scaled N/P/K totals match the published removal; the 50 lb/ac reference is
consistent. **Negative.** A stand below the ceiling is prorated; a stand above
the ceiling cannot scale above 1.0.

---

## F-07 (Medium) — Hive requirement is hidden until flowering

**Evidence.** `src/farmbench/tools/registry/observability.ts` emits the
`pollination` / `pollinationDeficit` block only when
`stand.stage === 'flowering'` (the guard also requires
`pollinationSensitivity(stand.cropId) > 0`). The `get_field_status` read
therefore gives no hive requirement or shortfall while the crop is
`planted`/`emergence`/`vegetative`, even though the apiary contract must be
accepted before bloom (`accept_contract` rejects once the window has
started). `get_crop_guide` publishes a prose bullet only, with no
`requiredHivesPerAcre` and no predicted flower date per field.

**Fix.** Publish the per-field hive requirement (`requiredHivesPerAcre`,
`requiredHives`, `hivesEffective`, projected shortfall, predicted flowering
day and a pre-bloom enabling window) for any pollination-dependent stand from
planting onward, reusing `pollinationHiveDeficit` and
`predictedFloweringDayFor`. Keep the realized `pollinationFactor` block at
flowering.

**Regression — positive.** A vegetative sunflower field returns
`pollinationRequirement: { requiredHivesPerAcre: 0.5, requiredHives: N,
predictedFloweringDay }` and `enablingTool: manage_bees`. **Negative.** A
non-pollinated crop (corn) has no requirement block.

---

## F-08 (Medium) — No sunflower N recommendation band / split

**Evidence.** `src/farmbench/engine/nutrient-recommendations.ts#smallGrainNitrogenRecommendation`
accepts only `SMALL_GRAIN_N_CROPS` (`oats, barley, winter_wheat, sorghum`)
and `get_small_grain_n_guidance` returns `UNKNOWN_CROP` for sunflower. The
catalog `nitrogen_reference_lb_ac: 50` is published read-only by
`get_crop_guide` and `get_nutrient_status` (`nitrogenRecommendationLbAc`) —
not silently replaced by a row-crop default, but no band, split or timing
advice is produced.

**Fix.** Generalize the recommendation helper to any crop with a finite
`nitrogen_reference_lb_ac` (or add a sunflower row with a pre-plant/top-dress
split tied to the beta uptake curve) and expose it through a crop-neutral
`get_n_guidance` read while keeping the small-grain alias.

**Regression — positive.** `get_nutrient_status` / guidance for sunflower
publishes the 50 lb/ac reference with a split and a band; a rate above the
band is echoed in `ignoredArgs`. **Negative.** A crop with
`nitrogen_reference_lb_ac: null` gets `null` guidance, not a fabricated rate.

---

## F-09 (Low) — sunflower_oil lacks allowedCropIds

**Evidence.** In `src/farmbench/engine/specialty-contracts.ts`, the
`sunflower_oil` programme has no `allowedCropIds`, while e.g.
`food_grade_dry_bean` sets `['dry_bean']`. `specialtyProgrammeAcceptsCrop`
returns `true` when the field is absent. The flower-only unit guard does not
apply to the oil programme, so a lot with a persisted `sunflower_oil` field
identity and a non-sunflower product could pass the crop-scope check.

**Fix.** Add `allowedCropIds: ['sunflower']` to the `sunflower_oil` terms.

**Regression — positive.** A `sunflower` lot passes the scope check; **negative.**
A non-sunflower lot labelled `sunflower_oil` is refused with
`UNIT_MISMATCH` / `SPECIALTY_PROGRAMME_REQUIRED`.

---

## F-10 (Low) — Zero-caller exports

**Evidence.** `src/farmbench/engine/phenology.ts#advanceStandDayWithClimate`
is referenced only by `tests/unit/engine/phenology.test.ts`; the live
daily authority is `advanceCropStandTick` (called from `agronomy`,
`crop-zones`, `crop-completion`). `src/farmbench/engine/weather.ts#weatherYearFor`
has zero references anywhere in `src/` (its only occurrence is its own
declaration).

**Fix.** For `advanceStandDayWithClimate`, either document it as a test-only
wrapper or delete/relocate it to a test helper. For `weatherYearFor`, wire the
intended caller (or remove the export) and update the prompt citations if it
is not meant to be current.

**Regression — positive.** A structural test asserts the chosen exported
surface has a production or test caller. **Negative.** An unused-export check
flags an unclaimed newly added export.

---

## F-11 (Low) — calibratedPlantingYieldFactor does not cover sunflower

**Evidence.** `src/farmbench/engine/timing-curves.ts#calibratedPlantingCropForCrop`
returns `null` for sunflower, so `applyPlantCompletion` uses the slope table
(`PLANTING_SLOPES.sunflower: optimalDay 140, early 0.002, late 0.005,
minSoilTempC 8`) rather than the tiered `CALIBRATED_PLANTING_WINDOWS`. The
prompt asks to verify both; the live one is the slope. Behaviour is present
but the calibrated tier model is not applied to sunflower.

**Fix.** If the tiered late-planting model is required for sunflower, add a
`sunflower` row to `CALIBRATED_PLANTING_WINDOWS`; otherwise document the
slope basis as the current authority in the guide/catalog.

**Regression — positive.** `plantingDateYieldFactor('sunflower', 141)` is
1.0 and a June 15 planting is penalised by 0.005/day. **Negative.** A crop
without a slope keeps a neutral factor.

---

## F-12 (Medium) — Catalog water peak not mapped in WATER_STRESS_KY

**Evidence.** `catalog/data/crops/sunflower.json` declares
`water_sensitivity_peak: 'seed fill'`. `src/farmbench/engine/yield.ts#WATER_STRESS_KY`
sets `sunflower: { overall: 0.85, flowering: 1.15 }`, and
`waterStressStageFor('sunflower', 'grain_fill')` returns `undefined`, so
`kyForCropStage` falls back to the overall 0.85 in grain fill. The agent is
therefore shown a 1.15 flowering Ky and a 0.85 seed-fill fallback while the
catalog advertises seed fill as the sensitive peak. The
`get_field_status` readout publishes `waterStressKy` / `kyStageFallback`,
which makes the mismatch visible.

**Fix.** Align the stage map with the catalog peak: either map
`grain_fill` → a high Ky (and document flowering as a secondary peak) or
correct the catalog's `water_sensitivity_peak` to the mapped stage. Add a
regression asserting the catalog phrase and the live Ky stage map agree.

**Regression — positive.** At `grain_fill` the diagnostic returns the
seed-fill Ky and `kyStageFallback: false`. **Negative.** A stage with no
mapped band returns the overall fallback with `kyStageFallback: true`.

---

## Notes on evidence and outstanding risk

- All items are `source-verified` from the current tree. No `runtime-probed`
  claim is made; a fixed-seed 365-day dispatcher run (seed 1, ruleset
  `standard`, default opening scenario, 365-day horizon) remains the next
  verification step if the operator authorises it.
- The prompt's "current implementation notes" caveats were re-checked against
  source: the 0.9 final-stand fraction now applies to sunflower yield (so that
  caveat is stale/resolved), while the 2,500 lb/ac uptake baseline remains
  (F-06).


---

## Implementation status (post-audit)

Implemented and verified against the current tree. Regression coverage lives in
`tests/unit/entity-readiness/crops-sunflower-impl.test.ts` (20 tests) plus the
updated shared gate test in `tests/unit/entity-readiness/crops-sunflower.test.ts`.

| Id | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| F-01 | High | Implemented and verified | `src/farmbench/engine/specialty-contracts.ts` (`SUNFLOWER_OIL_MIN_PCT`, `SUNFLOWER_FFA_MAX_PCT`, `SpecialtyIdentityRecord.oilPct/ffaPct`, `specialtyIdentityGates.oilSpec`, `specialtyIdentityFailures`, `SPECIALTY_GATE_ENABLING_TOOLS`), `src/farmbench/engine/specialty-identity.ts` (`deriveIdentityRecord` passes persisted oil/FFA), `src/farmbench/tools/registry/markets-specialty.ts` (`sample_lot` accepts and persists `oilPct`/`ffaPct`) | `bun test tests/unit/entity-readiness/crops-sunflower-impl.test.ts` — F-01 positive (42/1.5 passes, allMet) and negative (38 oil, 3 FFA, missing lab record fail closed) |
| F-02 | High | Implemented and verified | Shared gate already resolves lb grain-weight lots in `src/farmbench/engine/elevator.ts#assertLotSaleable` (`isGrainWeightLot`); all four outlets (`sell_spot`, `sell_direct`, `sell_specialty`, `settle_elevator`) call it. Updated stale `crops-sunflower.test.ts` SF-02 lots to be at the elevator so the new physical-delivery gate does not short-circuit the moisture assertion | `bun test tests/unit/entity-readiness/crops-sunflower-impl.test.ts` — F-02 positive (20% lb rejected) and negative (8% lb passes); `bun test tests/unit/entity-readiness/crops-sunflower.test.ts -t SF-02` — 3 pass |
| F-03 | High | Implemented and verified | `src/farmbench/engine/apiary-contracts.ts` (`pollinationOffers` emits `direction: 'rent-in'` offer when owned hives fall short), `src/farmbench/tools/livestock/registry-apiary-contracts.ts` (`accept_contract` books external `rentedInHives`, no colony reservation, fee posted), `src/farmbench/engine/bees.ts` (`ApiaryPollinationContract.rentedInHives`, `rentedHivesForField` counts external hives, rent-in settlement delivery/expense), `src/farmbench/engine/state/invariants-livestock.ts` (invariant accepts rent-in contract with `rentedInHives > 0`), `lat.md/livestock.md` updated | `bun test tests/unit/entity-readiness/crops-sunflower-impl.test.ts` — F-03 positive (100 ac sunflower-only farm gets a rent-in offer, books 50 hives, `rentedHivesForField === 50`, pollination factor rises above zero-hive baseline) and negative |
| F-04 | Medium | Implemented and verified | `src/farmbench/tools/registry/logistics.ts` (`settle_elevator` converts lb lots to catalog bushels for ranking/queue/wet settlement/ticket, `haul_load` accepts lb grain-weight lots; `rankHaulDestinations` and `destinationRealizedPriceCents` quote on the bushel basis), `src/farmbench/engine/crop-haul.ts` (`applyHaulWorkOrder` converts hauled bushels back to lot units) | `bun test ...crops-sunflower-impl.test.ts` — F-04 positive (30,000 lb at 15% moisture bills 30,000c drying on 1,000 bu, not 900,000c) and negative (`haul_load` no longer returns `VALIDATION_ERROR` for lb) |
| F-05 | Medium | Implemented and verified | `src/farmbench/engine/harvest-gate-rules.ts#harvestWindowBlock` now enforces the dated window for `sunflower` | `bun test ...crops-sunflower-impl.test.ts` — F-05 positive (Nov 20 refused `OUTSIDE_HARVEST_WINDOW`) and negative (in-window day allowed) |
| F-06 | Medium | Implemented and verified | `src/farmbench/engine/nutrient-demand.ts#UPTAKE_BASELINES.sunflower.targetYield` 2500 -> 2200 (matches catalog ceiling) | `bun test ...crops-sunflower-impl.test.ts` — F-06 `cropNutrientYieldScale` = 1.0 at 2200 lb/ac |
| F-07 | Medium | Implemented and verified | `src/farmbench/tools/registry/observability.ts` (`pollinationPlanning` now publishes `requiredHives`, `hivesEffective`, `shortfallHives`, `deficit`, predicted flowering day and `manage_bees` enabling tool from planting onward) | `bun test ...crops-sunflower-impl.test.ts` — F-07 positive (vegetative sunflower field publishes requiredHives 50) and negative (corn has none) |
| F-08 | Medium | Implemented and verified | `src/farmbench/engine/nutrient-recommendations.ts` (`sunflower` added to `SMALL_GRAIN_N_CROPS` with pre-plant/top-dress split), `src/farmbench/tools/registry/observability.ts` description updated | `bun test ...crops-sunflower-impl.test.ts` — F-08 positive (50 lb/ac reference + split; `get_nitrogen_guidance` OK) and negative (null reference returns null) |
| F-09 | Low | Implemented and verified | `src/farmbench/catalog/data/specialty/specialty_programmes.json` — `sunflower_oil.allowedCropIds: ["sunflower"]` | `bun test ...crops-sunflower-impl.test.ts` — F-09 accepts sunflower, rejects corn |
| F-10 | Low | Implemented and verified | Resolved in the shared tree before this pass: `weather.ts` no longer exports `weatherYearFor`; `advanceStandDayWithClimate` has a production caller in `observe-views.ts` | `bun test ...crops-sunflower-impl.test.ts` — F-10 asserts the export surface |
| F-11 | Low | Implemented and verified | `src/farmbench/engine/timing-curves.ts` — `sunflower` added to `CalibratedPlantingCropId`/`CALIBRATED_PLANTING_WINDOWS` and `calibratedPlantingCropForCrop` | `bun test ...crops-sunflower-impl.test.ts` — F-11 day 141 = 1.0, day 166 penalised |
| F-12 | Medium | Implemented and verified | `src/farmbench/engine/yield.ts` — `WATER_STRESS_KY.sunflower['seed fill']` added and `waterStressStageFor('sunflower','grain_fill')` maps to it | `bun test ...crops-sunflower-impl.test.ts` — F-12 grain_fill returns seed-fill Ky with `kyStageFallback: false`; emergence falls back to 0.85 |

### Verification commands and results

- `bun test tests/unit/entity-readiness/crops-sunflower-impl.test.ts` — 20 pass, 0 fail.
- `bun test tests/unit/entity-readiness/crops-sunflower.test.ts -t SF-02` — 3 pass, 0 fail (stale lots repositioned to the elevator to reach the moisture gate under the shared physical-delivery rule).
- `bun test tests/unit/entity-readiness/crops-sunflower.test.ts` — 32 pass, 1 fail: the one failure is the legacy SF-01 bit-identical assertion, changed by shared-tree night-storage accounting stamps outside this report's findings; SF-02 and SF-04 pass after stale setup updates.
- `bunx biome format --write` on the touched files; `bunx biome check` on the touched files → 0 errors, 4 pre-existing shadow warnings.
- `bunx lat check` — repo-wide pre-existing paragraph-length errors (329) unrelated to this change; `lat.md/livestock.md` updated for the rent-in path.

### Intentional behaviour changes

- Sunflower lots now require a persisted oil/FFA lab measurement on `sample_lot` to settle the `sunflower_oil` IP premium (fails closed otherwise).
- A pollination-sensitive field short of the published hive density now advertises a paid rent-in offer; accepted rent-in contracts carry external hives and expense settlement rather than free internal pollination.
- Elevator settlement and hauling now accept pounds-denominated grain/oilseed lots on the catalog bushel basis.
- Sunflower harvest is refused outside the catalog Oct 1–Nov 10 window, matching the other dated-window crops.
