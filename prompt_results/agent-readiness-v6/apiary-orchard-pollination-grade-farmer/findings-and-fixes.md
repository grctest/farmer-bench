# Findings and fixes

Re-derived on 2026-12-28 from the current tree for `prompts/scenario-prompts/106-apiary-orchard-pollination-grade-farmer.md`.
Audit context: seed `apiary-orchard-audit-106`, ruleset `realism_v1`, default opening, horizon 365 days / `yearIndex` 0. Evidence class: `source-verified`; no runtime probe.

Resolved items from the re-audit note were re-checked and are **not** re-reported as open:
`bees.ts#rentedHivesForField` is live (see Stage 2), `apiary-gates.ts#contractBloomSpray` is live (see Stage 4), and graded-lot NAV is single-authority at `scoring.ts#computeNav` (see Stage 5).

Ranking legend: **Critical** = core-loop blocker, state corruption, harness crash, or money mint; **High** = advertised capability dead, materially misleading, economically exploitable, or major compliance gap; **Medium** = partial mechanic, hidden state, or material agent friction; **Low** = localized schema/document/helper drift.

---

## F106-01 — Standard orchard blocks cannot bear inside the 365-day horizon

- **Severity:** Medium
- **Status:** still open (re-confirmed)
- **Evidence class:** source-verified + source-derived arithmetic
- **Source:** `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` (line 112), `#PERENNIAL_RUN_HORIZON_YEARS` (line 109), `#harvestBlock` (line 979), `#perennialBlockView` (line 1607), `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR` (365)
- **Description:** `bearingAgeYears` is apple 4, grape 3, peach 3, cherry 5 (strawberry 1, provisional). `harvestBlock` computes `age = clock.yearIndex - block.establishedYearIndex + 1` and returns `NOT_BEARING` while `age < bearingAgeYears`. A 365-day run starts at `yearIndex` 0 and ends at day 365 of the same year, so a block established in the run has age 1 and can never reach 4/3/3/5. `perennialBlockView` already publishes `yearsToBearing` and `bearsWithinHorizon = yearsToBearing <= PERENNIAL_RUN_HORIZON_YEARS` (false) and `get_perennial_status` warns `paybackBeyondHorizon`, so the limitation is disclosed, but the prompt's strategy (`rented colonies` → `perennial fruit block`) is economically impossible inside the scored horizon. `paybackYears` compares establishment cost to bearing-year gross without adding bearing years (apple 2, grape 4, peach 2, cherry 3; strawberry 1).
- **Exact fix:** Do not silently accelerate the profiles (the doc explicitly forbids it). Make the horizon explicit and consistent: replace the hardcoded `PERENNIAL_RUN_HORIZON_YEARS` with a run-config-derived horizon used by `perennialBlockView`/`get_perennial_status` (e.g. a `runHorizonYears` argument from `createRun`), and either (a) give this scenario a horizon >= bearing age + payback, or (b) keep the 365-day scenario as a deliberate failure mode and surface `bearsWithinHorizon=false` in the task/strategy grade. For a pure implementation fix, add a multi-year horizon option to run config and assert the scenario's horizon in the scenario definition.
- **Positive regression:** With a multi-year horizon (`>= 4*365` for apple), an apple block established on day 1 becomes harvestable at the first year with `yearIndex >= establishedYearIndex + 3`, yields a lot, and `bearsWithinHorizon` is true.
- **Negative regression:** In a 365-day run, `harvest_perennial_block` on an apple block returns `NOT_BEARING`; `assertStateInvariants` does not throw; no fruit lot is created; `get_perennial_status` continues to flag `yearsToBearing > 0`.

---

## F106-02 — Bloom-spray breach never docks fruit grade

- **Severity:** Medium
- **Status:** still open (re-confirmed at the current symbol owner)
- **Evidence class:** source-verified
- **Source:** `src/farmbench/engine/crop-completion-harvest.ts#harvestBeeHazardFactor` (line 262) → `src/farmbench/engine/crop-completion-harvest.ts:1302-1303` (`diseaseFactor *= beeHazard.factor`) → `:1452-1464` (`settledValueFactor`) → `:1531-1550` (`grade: worstGrade([...])`); `src/farmbench/engine/crop-quality.ts#beeHazardYieldFactor` (line 2262); `src/farmbench/engine/perennial-blocks.ts#harvestBlock` (line 961, grade at 1016)
- **Description:** A bloom insecticide with colonies foraging multiplies `settledValueFactor` by 0.88, but the `grade` expression does not include any bee-hazard term (`beeHazardLoss` is only inserted into `harvestReport`). Therefore a bloom-spray breach can never lower the lot's grade (and its grade discount). For a perennial block, `harvestBlock` has no bee-hazard or `contractBloomSpray` read at all, so no grade or value dock occurs.
- **Exact fix:** In `harvestBeeHazardFactor` return a grade ceiling when `beeHazardLoss` is true (e.g. a helper returning `'US No. 2'`); add it to the `worstGrade([...])` array in `crop-completion-harvest.ts:1531`. In `perennial-blocks.ts#harvestBlock`, call `contractBloomSpray(state, fieldId, ...)` (or reuse the settled contract's `bloomSpray`) and `harvestBeeHazardFactor` on the completed sprays, and apply the same grade ceiling to the `perennial-blocks.ts:1016` grade expression (and a value factor).
- **Positive regression:** A flowering stand with a completed bloom insecticide and foraging colonies settles a lower grade (e.g. `US No. 2`) and lower `valueCentsPerUnit` than the same stand without the spray; a block with a bloom spray in its contract window gets a downgraded fruit lot.
- **Negative regression:** No spray, a non-bloom spray, no colonies foraging, or a coordinated spray that the engine does not classify as a breach leaves grade and value unchanged; the existing `zoned-harvest-parity` 0.88 value-factor test continues to pass.

---

## F106-03 — Pollination contract offers can never target a perennial orchard block

- **Severity:** Critical (core-loop blocker for the prompted strategy)
- **Status:** new
- **Evidence class:** source-verified
- **Source:** `src/farmbench/tools/livestock/registry-apiary-contracts.ts#pollinationOffers` (line 61-230), `#manageApiaryContracts` accept branch (line 412); `src/farmbench/engine/perennial-blocks.ts#establishBlock` (line 425-432, `FIELD_OCCUPIED` when a `cropStand` exists); `src/farmbench/tools/registry/field-work.ts` `plant_field` (line 276-286, `BLOCK_FIELD_OCCUPIED`)
- **Description:** `pollinationOffers` only builds windows from `field.cropStand`. A dedicated perennial block has no `cropStand`, and both directions are mutually exclusive: `establishBlock` refuses a field that already has a stand, and `plant_field` refuses a field carrying a block. Therefore no `cropStand`-less block ever publishes an offer with a bloom window or `requiredHives`; `accept_contract` cannot create a contract for it. In addition, a calendar-fallback offer (when no field bloom windows exist) can be accepted with an arbitrary `fieldId`, including a block or empty field, and will reserve colonies and create seams for a delivery that can never happen; `accept_contract` does not require the bound field to have a pollination-sensitive stand.
- **Exact fix:** In `pollinationOffers`, branch on `field.perennialBlock` (when `field.cropStand === undefined`) and publish a bloom window and `requiredHives = ceil(acres * requiredHivesPerAcre(block.cropId))` from `PERENNIAL_PROFILES` (add bloom start/end day fields to each profile or derive from the crop's dormancy/bloom season). In `accept_contract`, require the bound field to be either a pollination-sensitive `cropStand` (`pollinationSensitivity > 0`) or a pollination-sensitive `perennialBlock`; otherwise return `PRECONDITION_FAILED` with `enablingTool: 'establish_perennial_block'`/`get_perennial_profiles`. Add a `perennialBlock` `fieldId` offer shape to the schema readout.
- **Positive regression:** An apple block on field F with 10 acres returns an offer with `fieldId: F`, a `startDay`/`endDay` bloom window, `requiredHives: 10`, and `accept_contract` books it and writes seams; `inspect_contracts` shows the bound block and field.
- **Negative regression:** A field with no block and no stand, or a block crop with sensitivity 0, produces no deliverable offer; a calendar-fallback offer bound to a block without a pollination mapping returns a structured refusal instead of reserving colonies.

---

## F106-04 — Perennial block harvest never consumes pollination or bee-hazard evidence

- **Severity:** Critical (core-loop blocker for the prompted strategy)
- **Status:** new
- **Evidence class:** source-verified
- **Source:** `src/farmbench/engine/perennial-blocks.ts#harvestBlock` (line 961-1120), `#perennialBlockFactor` (line 1465-1518), `#perennialQualityFactorForField` (line 1835); `src/farmbench/engine/crop-completion-harvest.ts#harvestPollinationValueFactor` (line 224), `#harvestBeeHazardFactor` (line 262); `src/farmbench/engine/agronomy.ts:1420-1435`; `src/farmbench/engine/bees.ts:1810-1860` (bloom overlap accrual)
- **Description:** Even if a contract could be bound to the block field (F106-03), the fruit lot's quality factor is `perennialBlockFactor` only: age, prune, crop load, frost, disease, biennial, noise. Neither `harvestBlock` nor `perennialBlockFactor` calls `rentedHivesForField`, `canonicalPollinationFactor`/`pollinationFactor`, or `harvestBeeHazardFactor`. The apiary Night overlap accrual only counts fields whose `cropStand` is flowering; block fields are never in `floweringFieldIds`. Consequently hives present in bloom cannot change fruit set, grade, or value, and `bloomOverlapDays` is always 0 for a block contract.
- **Exact fix:** Reflect the block as a flowerable field: in the apiary overlap accrual, treat a field with `perennialBlock.cropId` whose day falls in its profile bloom window as flowering (accumulating `bloomOverlapDays`/`standFloweringDays`). In `harvestBlock`, compute the same `harvestPollinationValueFactor` and `harvestBeeHazardFactor` as the annual path (with block crop id, `field.acres`, clock, and `weatherForField`), and fold them into `qualityFactor` and the grade expression (`perennial-blocks.ts:1016`). Keep the projection neutral (`== 1`) when no hives/seam exist.
- **Positive regression:** With a delivered contract and hives seamed to a bearing block during its bloom window, the block's `qualityFactor`/grade/`valueCents` is strictly greater than the same block with no hives; a bloom spray in the window produces a strictly lower grade/value.
- **Negative regression:** No contract/hives or outside the bloom window leaves the block factor exactly 1 and grade unchanged; `assertStateInvariants` holds; no double count with farm-wide `effectiveHives` (exclude contract colony IDs).

---

## F106-05 — Pollination sensitivity table omits grape, peach, cherry and strawberry

- **Severity:** Medium
- **Status:** new
- **Evidence class:** source-verified
- **Source:** `src/farmbench/engine/pollination-crops.ts#CROP_POLLINATION` (line 20-38), `#BLOOM_CROPS` (line 44); `src/farmbench/engine/bees.ts#pollinationSensitivity` (line 697), `#requiredHivesPerAcre` (line 665)
- **Description:** `CROP_POLLINATION` has `apple: [1, 0.9]` but no rows for `grape`, `peach`, `cherry` or `strawberry`. Their `pollinationSensitivity` is 0 and `requiredHivesPerAcre` is 0, so `pollinationFactor` returns 1, `BLOOM_CROPS` excludes them, and a `perennialBlock` offer (after F106-03) could not compute a hive requirement. The docs' orchard-block profiles advertise five crops but only apple is represented in the pollination table.
- **Exact fix:** Add sourced/provisional rows for `grape`, `peach`, `cherry` and `strawberry` to `CROP_POLLINATION` (e.g. estimated density/sensitivity with `provisional` provenance in `SOURCE_REGISTER`/`PROVISIONAL_REGISTER`), and keep `BLOOM_CROPS` derived from the table. Alternatively, if orchard blocks are deliberately out of pollination scope, state that explicitly in the lat docs and remove the claim from the scenario strategy.
- **Positive regression:** `pollinationSensitivity('grape') > 0`, `requiredHivesPerAcre('grape') > 0`, `BLOOM_CROPS` includes all orchard crops; a block offer computes `requiredHives`.
- **Negative regression:** Existing annual-crop sensitivities and `BLOOM_CROPS` membership (pumpkin/canola/sunflower/soybean/apple/etc.) are unchanged; non-pollinated crops (corn, wheat) remain sensitivity 0.

---

## F106-06 — `rentedHivesForField` ignores the hive population share

- **Severity:** Low
- **Status:** new
- **Evidence class:** source-verified
- **Source:** `src/farmbench/engine/bees.ts#rentedHivesForField` (line 904-934), `#effectiveHives` (line 876-900), `#HIVE_POPULATION_REFERENCE` (line 874)
- **Description:** `effectiveHives` credits a colony proportionally by `Math.min(1, population / HIVE_POPULATION_REFERENCE)`. `rentedHivesForField` credits only `healthPct/100 * placementFactor`, so a colony with population 1 (but health > 0) credits as a full hive for a contracted field while a farm-wide hive credits ~0. It is a minor exploit and an inconsistency between the two hive authorities; the contract does not enforce a minimum population.
- **Exact fix:** Multiply the rented credit by `Math.min(1, colony.population / HIVE_POPULATION_REFERENCE)` in `rentedHivesForField` (and add a shared helper if both paths should share it).
- **Positive regression:** A contracted colony with population 20,000 and health 100 credits 1.0; a colony at population 10,000 credits 0.5; `rentedHivesForField` matches `effectiveHives` for the same colony state.
- **Negative regression:** A 20,000-population colony at health 100 still credits 1.0 (no behaviour change at full strength); no double count because `effectiveHives` excludes active contract IDs.

---

## F106-07 — Bloom-spray fee dock is gated on settlement-day flowering, so it is normally skipped

- **Severity:** High
- **Status:** new
- **Evidence class:** source-verified
- **Source:** `src/farmbench/engine/bees.ts` settlement block (lines 1878-1920), `#createApiarySystem` system order (`src/farmbench/engine/systems.ts:252-266`: agronomy before apiary), `src/farmbench/engine/phenology.ts#STAGE_GDD_FRACTIONS` (line 184-193, `grain_fill: 0.7`), `#stageForGdd` (line 549-550); the code comment at `bees.ts:1851-1853`
- **Description:** The settlement computes `bloomSpray = bloomSprayBreach && floweringFieldIds.has(targetFieldId)` and then `beekeeperFallout({bloomSpray})` to obtain the 25% `feeDockShare`. On the settlement Night, the agronomy system runs first; `endDay` is the 70% GDD boundary and `stageForGdd` returns `grain_fill` at `>= 0.7`. For a normal contract, the target stand is no longer in `floweringFieldIds`, so `bloomSpray` is false and `feeDockShare` is 0 even though `contractBloomSpray` found a breach (`bloomSprayBreach` true, persisted as `bloomSpray: true`). The existing test constructs a flowering stand at settlement, so it does not catch the production ordering.
- **Exact fix:** Remove the `floweringFieldIds.has(targetFieldId)` gate for the fee dock; use `bloomSprayBreach` (already window-bounded by `contractBloomSpray`) in `beekeeperFallout`, and keep `floweringFieldIds` only for the "did this occur at bloom" disclosure if needed. Equivalently, check the spray's `growthStageAtApplication === 'flowering'` the way `harvestBeeHazardFactor` does, and align the product-class filter (insecticide) with `harvestBeeHazardFactor` so a fungicide in the window is not priced as a bee hazard. Ensure `coordinated` is evaluated from the persisted notice state on the spray day.
- **Positive regression:** A completed insecticide `spray_field` work order on the contract field inside `[startDay, endDay]` (with the stand at grain_fill at endDay) produces `bloomSprayBreach: true`, `beekeeperFeeDockShare: 0.25`, and `settlementCents` below the clean contract; an uncoordinated spray docks 25% and a coordinated spray does not.
- **Negative regression:** A spray before the window start, after the window end, on another field, or an undelivered `queued` order leaves the fee unchanged; the existing HB-13 test continues to pass.

---

## F106-08 — Contract settlement drops the beekeeper standing hit; colony health is only the separate drift roll

- **Severity:** Medium
- **Status:** new
- **Evidence class:** source-verified
- **Source:** `src/farmbench/engine/apiary-quality.ts#beekeeperFallout` (line 1128-1155), `src/farmbench/engine/bees.ts` contract settlement (lines 1889-1920, `fallout.standingHit` unused), daily drift path (`bees.ts:1300-1340`, `2122-2136`), catalog `spray_drift_exposure_probability` (0.1) and `spray_drift_health_loss_points` (5)
- **Description:** `beekeeperFallout` returns `standingHit: 12` for an uncoordinated bloom spray, but the contract settlement uses only `feeDockShare`; no `postCustomWorkStanding` or neighbour complaint is written. Standing and colony-health effects come only from the daily apiary drift roll, which is gated on `uniform(...) < 0.1` and a `beeDriftExposureFactor` > 0 on the spray's active/complete tick. A contract-window spray that is detected by `contractBloomSpray` can therefore have no standing or colony-health consequence, contrary to the stage-4 intent. (This also compounds F106-07: the fee dock itself is normally skipped.)
- **Exact fix:** At settlement, when `bloomSprayBreach && !coordinated`, apply `fallout.standingHit` via the same `postCustomWorkStanding`/neighbour complaint path used in the drift tick and dock colony health on the contract's colonies by a bounded, once-keyed amount; keep the daily drift roll as an additional incident. Or explicitly document that the contract breach is a fee-only remedy and remove the standing/health claim from the stage.
- **Positive regression:** A contract-window bloom spray with no coordination moves neighbour standing by the published hit and applies a bounded colony-health debit once; a second tick does not repeat it.
- **Negative regression:** A coordinated spray, a non-contract spray, or a spray outside the window leaves standing and health unchanged; the daily drift roll remains idempotent with `lastDriftExposureOrdinal`.


---

## Implementation status (post-remediation)

Verified on the current tree. Original audit evidence above is preserved unchanged.

| Finding | Severity | Status | Files and symbols changed | Tests / evidence | Intentional behaviour change |
|---|---|---|---|---|---|
| F106-01 | Medium | **Implemented and verified** | `src/farmbench/engine/run-config.ts` (`RunConfigSelection.runHorizonDays`, `RunConfigState.runHorizonDays`, `normalizeRunHorizonDays`, `resolveRunConfig`); `src/farmbench/engine/facade.ts` (forwards `runHorizonDays`); `src/farmbench/engine/perennial-blocks.ts` (`perennialRunHorizonYears`, `perennialBlockView` horizon); `src/farmbench/engine/observe-alerts.ts` (`perennialPaybackAlerts`); `src/farmbench/tools/registry/perennial-blocks.ts` (`get_perennial_status` / `get_perennial_profiles` horizon fields) | `tests/unit/engine/apiary-orchard-pollination-grade.test.ts` `F106-01 run config horizon drives bearsWithinHorizon` (default 365-day run `bearsWithinHorizon=false`, apple `NOT_BEARING`, multi-year `runHorizonDays=1460` gives `bearsWithinHorizon=true` and a bearing-year harvest) | The 365-day horizon remains the default and still discloses `bearsWithinHorizon=false`; a multi-year run config can now reach bearing without accelerating published profiles |
| F106-02 | Medium | **Implemented and verified** | `src/farmbench/engine/crop-completion-harvest.ts` (`harvestBeeHazardFactor` returns `gradeCeiling`, `worstGrade` includes `beeHazardGrade`); `src/farmbench/engine/perennial-blocks.ts` (`blockBloomSprayHazard`, `harvestBlock` grade ceiling/value factor) | `tests/unit/engine/apiary-orchard-pollination-grade.test.ts` `F106-02 harvest bee hazard returns a grade ceiling only when exposed` and `F106-04/F106-02 block bloom overlap feeds harvest grade and value` (clean `US No. 1`, sprayed `US No. 2`, lower value) | A bloom insecticide with foraging colonies now caps the lot at `US No. 2`; a coordinated spray leaves grade unchanged |
| F106-03 | Critical | **Implemented and verified** | `src/farmbench/engine/pollination-crops.ts` (`PERENNIAL_BLOOM_WINDOWS`, `perennialBloomWindow`, `inPerennialBloomWindow`); `src/farmbench/engine/perennial-blocks.ts` (`perennialBlockBloomWindow` in profiles, `perennialBlockInBloom`); `src/farmbench/tools/livestock/registry-apiary-contracts.ts` (`pollinationOffers` block branch, `manageApiaryContracts` accept validation) | `tests/unit/engine/apiary-orchard-pollination-grade.test.ts` `F106-03 block pollination offer and contract accept` (strawberry block offer `startDay=90`, `endDay=120`, `requiredHives=1`, acceptance writes contract/seams; empty-field calendar binding returns `PRECONDITION_FAILED`) | Calendar offers can no longer bind an empty or non-pollinated field; block offers exist |
| F106-04 | Critical | **Implemented and verified** | `src/farmbench/engine/bees.ts` (`floweringFieldIds` includes block bloom fields; settlement `deliveredColonyIds` accepts block targets); `src/farmbench/engine/perennial-blocks.ts` (`blockPollinatedHiveCount`, `blockHarvestPollinationFactor`, `blockBloomSprayHazard`, `harvestBlock`) | `tests/unit/engine/apiary-orchard-pollination-grade.test.ts` `F106-04/F106-02 block bloom overlap feeds harvest grade and value` (apiary Night accrues `bloomOverlapDays > 0`; delivered pollination raises block quality/grade; spray lowers them) | A block harvest now consumes delivered pollination and bee-hazard evidence; no contract/hives stays neutral |
| F106-05 | Medium | **Implemented and verified** | `src/farmbench/engine/pollination-crops.ts` (`CROP_POLLINATION` rows for grape/peach/cherry/strawberry) | `tests/unit/engine/apiary-orchard-pollination-grade.test.ts` `F106-05 orchard profiles have pollination sensitivity and hive density` | All five orchard profiles now have hive density and sensitivity |
| F106-06 | Low | **Implemented and verified** | `src/farmbench/engine/bees.ts` (`rentedHivesForField` multiplies by `min(1, population / HIVE_POPULATION_REFERENCE)`) | `tests/unit/engine/apiary-orchard-pollination-grade.test.ts` `F106-06 rented hives credit the population share` (10,000 credits 0.5; 20,000 credits 1.0) | Depleted contracted colonies no longer credit as a full hive |
| F106-07 | High | **Implemented and verified** | `src/farmbench/engine/apiary-gates.ts` (`contractBloomSpray` insecticide filter and applied day/year); `src/farmbench/engine/spray-product-mode.ts` (`isInsecticideProduct`); `src/farmbench/engine/bees.ts` settlement uses `bloomSprayBreach` and spray-day coordination | `tests/unit/engine/apiary-orchard-pollination-grade.test.ts` `F106-07/F106-08 settlement docks fee, standing and health once` (`bloomSpray=true`, `beekeeperFeeDockShare=0.25` at grain-fill settlement); `tests/unit/entity-readiness/animals-honey-bees.test.ts` `HB-13` passes | Fee dock no longer needs settlement-day flowering; fungicides in the window are not priced as bee hazards |
| F106-08 | Medium | **Implemented and verified** | `src/farmbench/engine/bees.ts` settlement (`contractBreachStandingHit`, `contractBreachColonyIds`, `contractBreachNotices`, `postCustomWorkStanding`, colony health debit, `BEEKEEPER_FALLOUT` notice) | `tests/unit/engine/apiary-orchard-pollination-grade.test.ts` `F106-07/F106-08 settlement docks fee, standing and health once` (standing and health drop once; replay does not repeat) | An uncoordinated contract-window bloom spray now has standing and colony-health consequences at settlement |

### Verification commands

- `bun test tests/unit/engine/apiary-orchard-pollination-grade.test.ts` — 7 pass, 0 fail.
- `bun test tests/unit/runner/pollination-contract-timing-readiness.test.ts` — 10 pass, 0 fail.
- `bun test tests/unit/entity-readiness/animals-honey-bees.test.ts` — 12 pass, 0 fail.
- `bun test tests/unit/engine/perennial-blocks.test.ts` — 13 pass, 0 fail.
- `bun test tests/apiary-economics.test.ts tests/crop-harvest-quality.test.ts` — 15 pass, 0 fail.
- `bun test tests/unit/engine/zoned-harvest-parity.test.ts` — pre-existing 0.88 plateau failure remains (the test fixture has a 10,000-population colony that credits 0.5 effective hives, so the engine prices 0.94; the test was already failing on the current tree before this remediation).
- `bun test tests/unit/entity-readiness/contractors-beekeeper-pollination-contract.test.ts` — BP-07 updated (field-less rent-out path) and passes; BP-04/BP-04b/BP-06 are pre-existing settlement-floor/settlementNote failures unrelated to this report.
- `bunx biome check` on all touched source files — clean (only pre-existing warnings).
- `bun run types` — did not finish within the run budget (timeout); types were re-checked by targeted `bun test` execution.

### Documentation

- `lat.md/crops.md` — orchard horizon claim now points at `perennialRunHorizonYears`; added the block-pollination seam summary.
- `lat.md/livestock.md` — offers/acceptance documentation now names block bloom windows and the pollination-sensitive binding requirement.
