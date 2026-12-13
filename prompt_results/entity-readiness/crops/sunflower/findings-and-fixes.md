# Findings and fixes - sunflower

All findings are **source-verified** against the current `/workspace/farmer-bench` tree. No runtime probe was performed. Severity: Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), Low (localized schema/document/helper drift).

Counts: 0 Critical, 3 High, 6 Medium, 4 Low.

---

## SUF-01 - 15% severe-moisture gate is enforced at `sell_spot` but skipped at specialty, direct and elevator outlets for pound-denominated oilseed lots

- **Severity:** High
- **Location:** `src/farmbench/tools/registry/markets-tool-sell-spot.ts:474-518` (correct oilseed branch); `src/farmbench/engine/elevator.ts:453-511` (`assertLotSaleable`); `src/farmbench/engine/market-sale-paths.ts:474-560` (`settledLotPriceCents`) with `#lotQualityPricingInputs:182-229`; `src/farmbench/engine/market-system.ts:1634` (Night elevator moisture gate).
- **Claim vs current source:** The sunflower profile publishes `elevator_severe_moisture_pct: 15`. `sell_spot` correctly converts a pound oilseed lot to bushel-equivalents (`quantityBu = quantity / oilseedLbPerBushel`) and rejects above the severe gate. But `assertLotSaleable` - the gate used by `settle_elevator`, direct channels and specialty settlement - returns `null` immediately when `lot.unit !== 'bu'`; `settledLotPriceCents` reads `severeMoisturePct` yet `lotQualityPricingInputs` never supplies it (only `dry_bean` gets a default); and the Night elevator gate requires `unit === 'bu'`. So three of the four sale outlets and the Night close never see sunflower's severe gate.
- **Why it matters:** A 25-30% moisture sunflower lot is rejected at spot but accepted at direct/specialty/elevator with only the flat `high moisture` (12%) grade haircut, so the gate is inconsistent across outlets and a wet lot can avoid the drying decision by choosing another outlet. Because on-farm drying is unavailable (SUF-02), the intended "cannot sell until dried" workflow is also unsatisfiable.
- **Exact fix:** In `elevator.ts#assertLotSaleable`, replace the blanket non-bu short-circuit with an oilseed branch: when `isOilseedWeightLot(lot)`, resolve the profile's `elevator_severe_moisture_pct` and apply `elevatorMoistureDisposition` (the gate is a percentage, so no quantity conversion is needed). In `market-sale-paths.ts#lotQualityPricingInputs`, add `severeMoisturePct` from the same grain-handling profile `oilseedLbPerBushel` reads. In `market-system.ts:1634`, allow `isOilseedWeightLot(lot)` alongside `unit === 'bu'`.
- **Positive regression:** harvest sunflower at 20% moisture; `sell_spot` (already) and `sell_specialty`, `sell_direct` and `settle_elevator` all return `ELEVATOR_REJECTED` with `enablingTool: manage_storage`, `action: dry_batch`; after a successful dry to 9% the same lot sells at every outlet.
- **Negative regression:** a 9% dry sunflower lot sells unchanged at every outlet, and a 14.9% lot is not rejected (gate is strictly above 15%).

---

## SUF-02 - `dry_batch` refuses non-bushel lots, so wet sunflower has no drying remedy

- **Severity:** High
- **Location:** `src/farmbench/tools/registry/storage.ts:1172-1185`; `src/farmbench/engine/drying.ts:783-802` (`dryGrainLot`).
- **Claim vs current source:** The prompt requires drying or reconditioning "if a path exists" and the design documents moisture settlement and safe-storage handling for sunflower. The tool guard returns `NON_GRAIN_LOT` with "only bushel grain lots can be dried" for any `unit !== 'bu'`, and the engine writer throws `RangeError('only bushel grain lots can be dried')`. Sunflower is minted in `lb`.
- **Why it matters:** A wet sunflower lot can never be brought to the 8-10% safe band. The wet clock, self-heating and mycotoxin paths have no remedy, and a severe-moisture gate (SUF-01 fix) would make the lot permanently unsellable. Aeration can lower equilibrium but is not a moisture-removing batch.
- **Exact fix:** Convert a pound oilseed lot to bushel-equivalent at `oilseedLbPerBushel(lot.productId)` before calling the dryer, and convert the dried result back to pounds (mirroring `grainNightShrinkLoss` in `drying.ts`). Concretely, in `dryGrainLot` replace the `unit !== 'bu'` throw with an oilseed normalization (dry-matter conservation is unit-free), and in the storage tool guard admit `isOilseedWeightLot(lot)` with the same conversion for `planDryerBatch` capacity. Keep the cap in bushel-equivalents so `MAX_DRYER_BUSHELS_PER_CALL` still bounds a call.
- **Positive regression:** store a 20% sunflower lot (26,400 lb for 1,200 bu-equivalent at 30 lb/bu), `dry_batch` to 9%; the lot stays in `lb`, quantity falls by the dry-matter-preserving formula, moisture reads 9%, and the wet clock clears.
- **Negative regression:** a 9% lot is a no-op with no charge, and the dry batch cannot accept more bushel-equivalents than `MAX_DRYER_BUSHELS_PER_CALL`.

---

## SUF-03 - Haul/elevator path counts sunflower pounds as bushels

- **Severity:** High
- **Location:** `src/farmbench/tools/registry/markets-tool-sell-spot.ts:344-380` (scheduleHaul call); `src/farmbench/tools/registry/logistics.ts:608-800` (`scheduleHaulBooking`); `src/farmbench/engine/crop-haul.ts:391-460` (`haulLoadGate`), `:471-760` (`applyHaulWorkOrder`); `src/farmbench/engine/elevator.ts:206-277` (drying/shrink), `:170-190` (queue).
- **Claim vs current source:** `sell_spot` passes the lot quantity (pounds) as the `bushels` argument. `scheduleHaulBooking` stores `unit: 'bu'` scheduled items and a `haul_grain` effect `{ bushels }`, and checks receiving capacity in bushels. `applyHaulWorkOrder` charges `ELEVATOR_HANDLING_CENTS_PER_BU` per pound and mints an elevator lot that still says `unit: 'lb'`. `settle_elevator` passes the pound quantity into `elevatorDryingFeeCents` (cents/bu/point) and the queue model, and `haulLoadGate` weighs pounds at `DEFAULT_BUSHEL_WEIGHT_LB` 56. Note that `sell_spot`'s own drying-fee and shrink lines already convert to bushel-equivalents correctly; the defect is the haul booking/completion and the separate elevator settlement.
- **Why it matters:** At the 30 lb/bu midpoint the handling, drying and queue figures are ~30x too large; receiving capacity and truck payload are ~30x too tight, so a normal 40-acre harvest can be rejected `SLOT_FULL`/`PAYLOAD_EXCEEDED` or overcharged. The dedicated `haul_load` tool refuses lb lots, so this path is only reachable through `sell_spot scheduleHaul:true`.
- **Exact fix:** Normalize once at the booking boundary. In `sell_spot`, convert the pound quantity to bushel-equivalents with `oilseedLbPerBushel` before `scheduleHaulBooking` and keep the lot in pounds for the sale; or make `scheduleHaulBooking` accept an explicit `unit` and convert internally. In `applyHaulWorkOrder`, compute the handling fee on bushel-equivalents (`hauledBushels / oilseedLbPerBushel` for lb lots) and store the received lot's bushel-equivalent in the ticket fields while preserving `unit`. In `settle_elevator`, derive a `bushelEquivalent` for drying/queue/capacity math (`quantity / oilseedLbPerBushel`) and keep the per-pound price multiplication unchanged.
- **Positive regression:** book and complete a haul of a 30,000 lb sunflower lot; the handling fee equals `round(30,000/30) x 3 = 3,000 c`, the received lot is 30,000 lb, and a later `sell_spot` settles at c/lb x lb.
- **Negative regression:** a 30,000 lb corn lot (56 lb/bu) pays the same fee it paid before the change, and `haul_load` still refuses ornamental bunches.

---

## SUF-04 - Zoned harvest settlement omits pollination value factor and sunflower Sclerotinia branch

- **Severity:** Medium
- **Location:** `src/farmbench/engine/crop-zone-commit.ts:250-690` (`settleZonedHarvest`), especially `:640-660` (`valueFactor`).
- **Claim vs current source:** The whole-field path (`crop-completion-harvest.ts:1029`, `:1199`, `:1254`) applies the shared dry-bean/sunflower Sclerotinia branch and multiplies `harvestPollination` into the settled value factor. The zoned settlement - the path the default opening uses - branches only for `winter_wheat`/`barley` and composes `valueFactor = quality x disease x sprout x overN x contract`, with no pollination term.
- **Why it matters:** On the default zoned opening, a hive investment is unrewarded at harvest and a missed protectant window is unpriced, so the two traits that define sunflower are silently weaker than documented. This is the same class of whole-field/zoned drift that was previously fixed for moisture and nutrients.
- **Exact fix:** In `settleZonedHarvest`, mirror the whole-field branch: add the `dry_bean`/`sunflower` Sclerotinia block (using `CROP_SPRAY_WINDOWS.dry_bean`, `sclerotiniaDiseasePressure`, `sclerotiniaTimingGrade`) and multiply `canonicalPollinationFactor` (same effective hive count incl. `rentedHivesForField`, same local weather) into `valueFactor`. Keep both paths reading the same helpers.
- **Positive regression:** with 20 hives on a flowering 40-acre zoned sunflower field, the zoned lot's value factor equals the whole-field path's for the same stand; a protectant sprayed inside the window removes the same efficacy share of Sclerotinia loss on both paths.
- **Negative regression:** a zone with no hives and no disease keeps its current factor (no double count), and a non-flowering stand is not pollination-priced.

---

## SUF-05 - No `REPLANT_TRIGGERS.sunflower`, so the crusting/replant work order cannot fire

- **Severity:** Medium
- **Location:** `src/farmbench/engine/timing-curves.ts:522-580`; `src/farmbench/engine/crop-completion.ts:768-771`.
- **Claim vs current source:** `REPLANT_TRIGGERS` lists eight crops and not sunflower; `hasReplantTriggerForCrop('sunflower')` is false; the replant effect requires `cropStand.replantRecommended === true`.
- **Why it matters:** A crust-killed sunflower stand never gets a replant recommendation or rescue economics; the agent must discover the loss and re-plant from scratch, and `get_replant_advice` has nothing to price.
- **Exact fix:** Add `sunflower: { thresholdPlantsPerAcre, targetPlantsPerAcre, deadlineDay }` derived from 22,000 seeds/ac x 0.9 stand (target 19,800), a ~60% thin-stand threshold (11,880) and a deadline inside the day-165 final planting date (e.g. 150). Update the zoned and whole-field crusting paths to use it (they already call `replantTriggered`).
- **Positive regression:** a crusted sunflower stand at 8,000 plants/ac on day 130 sets `replantRecommended`, and a replant order rebinds seed/labour/machine to produce a new stand.
- **Negative regression:** a healthy 19,000 plants/ac stand on day 130 is not flagged, and a thin stand after day 150 is not flagged (window closed).

---

## SUF-06 - Published 0.9 final-stand fraction is not applied to sunflower yield

- **Severity:** Medium
- **Location:** `src/farmbench/engine/crop-completion.ts:1002-1010`.
- **Claim vs current source:** `sunflower.json` publishes `typical_final_stand_fraction: 0.9`; the settlement applies the fraction only when `crop.id === 'canola'`.
- **Why it matters:** Realized sunflower yield is priced on 100% of planted seeds - about 11% above its own catalog stand assumption - making the crop easier than intended and inconsistent with canola's treatment.
- **Exact fix:** Generalize the branch to every crop with a non-null `typical_final_stand_fraction` (or add `sunflower` explicitly) in the `finalStandFraction` expression; keep canola's value unchanged.
- **Positive regression:** planting at 22,000 seeds/ac yields a ceiling reflecting 19,800 plants/ac (0.9).
- **Negative regression:** corn/soybean (null or 1 fraction) keep identical yield.

---

## SUF-07 - `sunflower_oil` oil/FFA quality spec is declared but not gated

- **Severity:** Medium
- **Location:** `src/farmbench/engine/specialty-contracts.ts:849-880` (programme terms); `:1194-1265` (`specialtyIdentityGates`); `src/farmbench/tools/registry/markets-specialty.ts:1100-1240`.
- **Claim vs current source:** The programme requires an `oil_spec` document and states oil below 40% or FFA above 2% forfeits the premium, but no code reads an oil or FFA value, and `specialtyIdentityGates` checks only approved SKU, isolation, cleanout, off-type, refuge and audit.
- **Why it matters:** A lot can earn the provisional 120 c/bu-basis oil premium on identity paperwork alone, which is exactly the "quality gates" the prompt says the programme must carry.
- **Exact fix:** Add an `oilSpecMet` gate to `specialtyIdentityGates` fed by persisted lot evidence (`oilPct >= 40 && ffaPct <= 2`, with the values from a lab record on the lot or seed chain, never a caller argument), include `oil_spec` in the document check, and refuse with `IDENTITY_GATES_FAILED` when missing. Tag the defaults `estimate/low`.
- **Positive regression:** a lot with oil 42% and FFA 1.5% and all other gates passes and earns the premium.
- **Negative regression:** oil 38% or FFA 2.5% fails with `oilSpecMet: false`, and a caller-supplied `oilPct` argument is ignored/echoed.

---

## SUF-08 - No hive-rental path for a grower without an apiary; owned hives are not field-scoped

- **Severity:** Medium
- **Location:** `src/farmbench/tools/livestock/registry-apiary-contracts.ts:59-180` (`pollinationOffers`); `src/farmbench/engine/bees.ts:793-837` (`effectiveHives`, `rentedHivesForField`).
- **Claim vs current source:** The prompt requires the agent to see an option to arrange a hive near the field. `pollinationOffers` returns no offers when `maxHives === 0` (no live colonies), and there is no contractor or purchase-of-service action for hives. `effectiveHives` counts all farm colonies for every field; only contracted (rented) colonies are mapped to a field through `apiarySeams`.
- **Why it matters:** A sunflower-only agent cannot buy pollination at all, and an agent that owns bees gets the same hive credit on every field regardless of placement, so the "hive density near this field" decision is only partially modelled.
- **Exact fix:** Add a hive-rental service (e.g. an apiary contractor booking that debits cash and credits the pollination hive count for the field) or allow accepting pollination offers as the crop owner with NPC colonies. For owned hives, scope `effectiveHives` to colonies whose placement/field assignment matches the field (or publish a placement penalty for colonies far away).
- **Positive regression:** a grower with no apiary can pay for 20 hives at bloom and sees the pollination factor rise; a hive placed on field A no longer lifts field B's factor.
- **Negative regression:** without hives or payment the factor is neutral, and the apiary owner's own colonies still count once.

---

## SUF-09 - Sunflower has no Sclerotinia spray-window alert or pressure readout

- **Severity:** Medium
- **Location:** `src/farmbench/engine/pests.ts:1250-1291` (`CROP_SPRAY_WINDOWS`, `cropSprayWindowFor`); `src/farmbench/tools/registry/observability.ts` (`sclerotiniaPressure` only for `dry_bean`).
- **Claim vs current source:** The harvest settlement uses `CROP_SPRAY_WINDOWS.dry_bean` for sunflower's protectant window, but the alert path looks up the crop id and finds no sunflower rule; the field-status pressure field is gated to dry bean.
- **Why it matters:** The agent is not warned before the window opens and cannot see the pressure that will decide its grade, while dry bean can.
- **Exact fix:** Add a `sunflower` row to `CROP_SPRAY_WINDOWS` (same profile and day offsets as dry bean) and extend the `sclerotiniaPressure` readout to `dry_bean` or `sunflower`. Keep the harvest branch reading the same rule.
- **Positive regression:** a wet flowering sunflower field raises a `spray_field` alert inside the window and publishes a non-null pressure.
- **Negative regression:** a non-flowering sunflower field raises no alert and publishes null.

---

## SUF-10 - Water-stress Ky stage map omits the catalog "seed fill" peak

- **Severity:** Low
- **Location:** `src/farmbench/engine/yield.ts:195-203` (`WATER_STRESS_KY.sunflower`), `:259-267` (`waterStressStageFor`); `catalog/data/crops/sunflower.json` (`water_sensitivity_peak: "seed fill"`).
- **Claim vs current source:** The stage map only resolves `flowering -> 'flowering'`; `grain_fill` (seed fill) falls back to `overall 0.85` even though the catalog declares seed fill the peak.
- **Why it matters:** The crop's declared most-sensitive stage never receives the higher Ky, understating drought loss during seed fill.
- **Exact fix:** Add `if (cropId === 'sunflower' && stage === 'grain_fill') return 'grain_fill'` and publish `WATER_STRESS_KY.sunflower.grain_fill` (a calibrated value between 0.85 and 1.15, provisional until reviewed).
- **Positive regression:** an ET deficit at `grain_fill` reduces yield more than the same deficit at `vegetative`.
- **Negative regression:** a non-deficit day stays at factor 1, and other crops' stage maps are unchanged.

---

## SUF-11 - Nutrient uptake baseline targets 2,500 lb/ac above the 2,200 lb/ac yield ceiling

- **Severity:** Low
- **Location:** `src/farmbench/engine/nutrient-demand.ts:211-217` (`CROP_UPTAKE_BASELINES.sunflower`).
- **Claim vs current source:** `targetYield: 2500` with `targetYieldUnit: 'lb/ac'`, while `sunflower.json` caps yield at 2,200 lb/ac and `yieldPotential` uses that ceiling.
- **Why it matters:** `cropNutrientYieldScale` divides realized potential by 2,500, so a perfect stand only reaches 0.88 of the gross demand baseline and nutrient demand is understated by ~12%.
- **Exact fix:** Set `targetYield` to 2,200 (or document why gross uptake uses a higher target and scale N/P/K accordingly). Keep the target unit `lb/ac`.
- **Positive regression:** a ceiling-yield stand receives the full baseline demand; sufficiency readings at 50 lb/ac N match the reference band better.
- **Negative regression:** other crops' baselines are untouched, and a zero-yield stand still draws zero.

---

## SUF-12 - `get_field_status` has no generic next-enabling-tool for the annual crop lifecycle

- **Severity:** Low
- **Location:** `src/farmbench/tools/registry/observability.ts:497-1222` (`getFieldStatus`).
- **Claim vs current source:** The prompt requires the field read to publish the next enabling tool. Only block-specific hints exist (`flowerCutting.enablingTool`, `contractSettlement.enablingTool`, `pollination.enablingTool`, `plowRequiredAlert`, weed alerts); there is no crop-lifecycle `nextTool`.
- **Why it matters:** A text-only agent must infer the next action (spray, fertilise, harvest, bees) from stage and alerts; other tools in the repo already publish explicit enabling hints.
- **Exact fix:** Add a derived `nextTool` per field row from the persisted stand: `plant_field` when bare, `spray_field`/`fertilise_field`/`manage_bees`/`harvest_field`/`terminate_crop` by stage and open alerts, each validated through `validateRegisteredToolReference`.
- **Positive regression:** a mature sunflower row returns `nextTool: 'harvest_field'`; a flowering row with a pollination deficit returns `manage_bees`.
- **Negative regression:** a bare field returns `plant_field`, and no hint names an unregistered tool.

---

## SUF-13 - Three provisional seed-cost authorities disagree by ~3-4x

- **Severity:** Low
- **Location:** `src/farmbench/catalog/data/products/seed.json:102` (`seed-sunflower`); `src/farmbench/engine/varieties.ts:136-160`; `src/farmbench/catalog/economics.ts` (`FLOOR_PRICED_SEED_COST_SHARE`).
- **Claim vs current source:** The SKU prices 1 c/seed (22,000 c/ac at 22,000 seeds/ac), the engine variety rows price 6,200/7,400 c/ac, and the 10%-of-gross floor is ~5,500 c/ac at the $550/ac ceiling. All are `estimate/low`.
- **Why it matters:** The purchase path charges the SKU, so the seed bill is $220/ac - 40% of gross - while advisory reads quote ~$60-74/ac; the profitability picture depends on which authority is believed.
- **Exact fix:** Calibrate one authority (a bulk bag price per acre or per seed) and make the variety and economics rows read it; until calibrated, publish the SKU's per-acre cost in the crop guide beside the variety cost so the disagreement is visible.
- **Positive regression:** a planting order for 22,000 seeds/ac charges exactly the published per-acre seed cost, and the guide quotes the same number.
- **Negative regression:** an unpriced seed still falls back to the 10% floor rather than zero.

---

## Positive regression scenarios (shared)

- A full sunflower year on a fixed seed completes: plant -> grow -> harvest in pounds -> store -> sell, with the ledger balanced and NAV reconciling.
- Replaying the same seed and calls produces identical state hashes (seed-addressed RNG, canonical hashing).
- A second sunflower crop on the same field in year 3 after the two-year interval harvests a distinct `-Y3` lot without an inventory id collision.

## Negative regression scenarios (shared)

- A caller price on any sunflower sale never changes cash.
- An ornamental bunch still cannot enter `oil_crush` or an elevator.
- Removing the sunflower catalog row fails catalog load rather than silently defaulting.
