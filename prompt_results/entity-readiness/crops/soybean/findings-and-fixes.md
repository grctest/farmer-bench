# Findings and fixes — `soybean`

Ranking: Critical = core-loop blocker / state corruption / harness crash / money mint; High = advertised capability dead or materially misleading / economically exploitable / major compliance gap; Medium = partial mechanic, hidden state or material agent friction; Low = localized schema/document/helper drift.

Counts: **Critical 0 · High 2 · Medium 3 · Low 2**. All findings are **source-verified**; runtime is **not re-probed**.

---

## SB-01 — High — The 40 lb/ac soybean legume N credit never reaches soil or a following crop

**Evidence.** `catalog/data/crops/soybean.json:63` publishes `nitrogen_credit_lb_ac: 40`; its only consumer is `engine/crop-completion.ts:771`, inside the `isCoverTermination` branch (`crop-completion.ts:764-787`), which is true only for `cover_mix` or a crop with `yield_ceiling === null && base_price === null`. Soybean has ceiling 70 and price 1,150, so the branch is unreachable for it. `engine/crop-zones.ts#legumeNCreditForCrop:981` has **zero callers** (grep across `src/`). `engine/nutrient-recommendations.ts:104-111` publishes `SOYBEAN_NITROGEN_CREDIT_LB_AC = 40` and a 30–50 band but explicitly states the credit is already embedded in corn-after-soybean MRTN and "must not be subtracted twice"; `legumeNitrogenCreditLbAc` (`nutrient-recommendations.ts:183-192`) returns 0 for soybean. The only soybean rotation effect that reaches settlement is the +2% quality bonus (`crop-quality.ts:354-356` → `agronomy.ts:1314`). Consequently a following corn crop gets no N-credit fertilizer reduction, and the "minimal starter N after the 40 lb/ac credit" plan in stage 13 is not achievable.

**Fix.** In `engine/crop-completion.ts#applyHarvestCompletion`, add a soybean-harvest branch that converts `crop.nitrogen_credit_lb_ac` to kg/ha (`× 1.12085`) and credits `field.soil.nitrogenKgHa` plus half to `nitrateNitrogenKgHa` on the harvested field (as the cover-termination branch already does at `:771-783`), with a single idempotent ledger entry keyed by field/year; alternatively wire `crop-zones.ts#legumeNCreditForCrop` into the plant/fertilize settlement for a following `corn`/`barley`/`oats` crop with an explicit `nitrogenCreditApplied` seam so it cannot double-count against `CORN_MRTN_BANDS.soybean`. Do not apply the credit to a consecutive soybean crop.

**Positive regression.** Plant soybean, harvest a mature graded lot, then plant corn on the same field: soil N increases by ~44.8 kg/ha (40 lb/ac) once, the corn fertilizer need falls, and NAV/ledger show one credit line. `legumeNCreditForCrop('soybean') === 40` reaches live settlement.

**Negative regression.** Corn-after-corn and consecutive soybean show **no** credit; re-running the same harvest work order (idempotency key) does not double-credit; over-fertilized soybean (heavy N) still suppresses nodulation via `cropNitrogenFixationFraction` rather than granting a free credit.

---

## SB-02 — High — Settlement penalizes the catalog-advertised soybean optimum planting window

**Evidence.** `crops/soybean.json:22-31` sets the optimal window May 20–Jun 5; `tools/registry/observability.ts#getCropGuide` exposes only a generic bulletin (`:825-876`) and no catalog window. `timing-curves.ts#PLANTING_SLOPES.soybean` sets `optimalDay: 131` (May 11) with 0.007/day late loss (`:41-46`), while `CALIBRATED_PLANTING_WINDOWS.soybean` sets `optimalStartDay: 115`/`optimalEndDay: 135` (Apr 25–May 15) with `−0.4%/day` from May 21 (DOY 141) and `−1.2%/day` from Jun 6 (DOY 157) (`:287-295`). Settlement uses the calibrated factor for soybean (`crop-completion.ts:496-502`), so a Jun 1 plant inside the catalog optimum loses ~12% `plantingFitness` before stress, while a May 10 plant (catalog window start) is inside the calibrated optimum. An agent following the published guide is systematically penalized.

**Fix.** Make the catalog the single authority: set `CALIBRATED_PLANTING_WINDOWS.soybean.optimalStartDay/optimalEndDay` to Jan DOY 140–156 (May 20–Jun 5) and shift `lateTiers` to start after 156 (e.g. 157–166 at 0.004 and >166 at 0.012), and align `PLANTING_SLOPES.soybean.optimalDay` to 148. Alternatively have `plantingFitness` read `withinPlantingWindow`/`optimal_window` from `findCropDefinition` so the three tables cannot diverge. Publish the resolved window in `get_crop_guide`.

**Positive regression.** A Jun 1 soybean planting earns no calibrated late penalty (fitness 1) and stays `covered` below day 166; a May 20 planting earns full fitness.

**Negative regression.** A Jul 1 planting still takes the −1.2%/day tier and `finalPlantingCoverage === 'void_uninsured'` with `FINAL_PLANTING_VOID_FACTOR = 0.7`; a May 1 planting is not misclassified as late.

---

## SB-03 — Medium — `get_crop_guide` does not expose soybean-specific window, ceiling, price or pollination

**Evidence.** `tools/registry/observability.ts:783-878` resolves only `ZONE_GDD_TARGETS[crop]` and a generic 6-stage bulletin; it never calls `findCropDefinition`. The stage-1 requirement (window, stages, forecast, 70 bu/ac, 1,150¢/bu, `pollination_effect: light`, specialty SKU) is not met for soybean even though the data exists in `soybean.json` and `SPECIALTY_PROGRAMME_TERMS`.

**Fix.** In `observability.ts#getCropGuide`, resolve `findCropDefinition(sessionCatalog, crop)` (pass `context.catalog` already provided by `invokeTool`) and return `planting.window`, `planting.optimal_window`, `harvest.window`, `yield_ceiling`, `base_price`, `flags`, `pollination_effect`, `nitrogen_credit_lb_ac`, and `varietiesForCrop(crop)`; return `UNKNOWN_ID` for an unrecognised crop instead of silently using corn.

**Positive regression.** `get_crop_guide({crop:'soybean'})` returns 70 bu/ac, 1,150¢/bu, May 10–Jun 25 / May 20–Jun 5, `light`, and the high-oleic/IP programme premium.

**Negative regression.** `get_crop_guide({crop:'not_a_crop'})` returns `UNKNOWN_ID`; `get_crop_guide()` default remains corn with no crash.

---

## SB-04 — Medium — Light pollination dependence is not observable and pollinator spray is advisory-only

**Evidence.** Soybean is `[0.25 hives/ac, 0.25 sensitivity]` (`bees.ts:462`), so `pollinationFactor` spans 0.9625–1.0375 (`bees.ts:498-523`) and is applied at flowering (`agronomy.ts:722-737`) and harvest (`crop-completion.ts:1129-1131`); a bloom insecticide with foraging colonies multiplies quality by 0.88 (`crop-completion.ts:1090-1106`; `crop-quality.ts#beeHazardYieldFactor:841-847`). But `engine/observe.ts#buildObservation` contains no pollination field and `get_field_status`/`get_crop_guide` publish none. `tool-domains.md:29` pins `BLOCKING_LABEL_REASONS` to `PHI/REI/PLANT_BACK/BUFFER`, so pollinator adjacency cannot block a flowering spray order.

**Fix.** Add `pollinationFactor`, `requiredHivesPerAcre(crop)` and a `bloomSprayHiveRisk` alert to `FieldObservation` in `engine/observe.ts#buildObservation` and to `observability.ts#getFieldStatus` whenever `stand.stage === 'flowering'` for a `pollination_dependent` crop; add an advisory (not hard-block) code `POLLINATOR_ADJACENCY` to `applySprayLabelChecks` naming the conflicting apiary contract and `manage_bees`/`spray_field` enabling tools.

**Positive regression.** At flowering with 0 hives, `get_field_status` shows the ~3.75% pollination shortfall and the next enabling tool; with a placed hive the readout improves and realized set rises.

**Negative regression.** A non-pollination-dependent crop shows no pollination alert; a spray order on a crop with no foraging hives is not blocked.

---

## SB-05 — Medium — The advertised 0.8 contract fallback is unreachable for soybean; traceability holds are advisory

**Evidence.** `timing-curves.ts#CONTRACT_FALLBACK_FACTOR = 0.8` (`:822`) is applied only when `contractSettlementMode` returns `spot_fallback`, which requires membership in `CONTRACT_GATED_CROPS = {potato, sugar_beet, pumpkin}` (`:798-818`); soybean is never gated, so `crop-completion.ts:952-955` always uses factor 1. A failed IP soybean lot instead falls to `failedLotPriceCents = commodity − 40¢` (`specialty-contracts.ts:293-337`). Traceability credit is a scoring input with no producer (`scoring.md:19`).

**Fix.** Either add soybean to a documented IP-backed contract gate with a 0.8 fallback when no signed IP/forward contract exists at harvest, or correct the soybean spec to state that unsellable IP beans use the published 40¢ failed-lot discount and sample-grade haircut (and delete/rename the 0.8 claim for this entity). Give traceability holds a real writer in `specialty-contracts.ts` and a reader in `settledLotPriceCents`.

**Positive regression.** An IP soybean lot that fails cleanout/off-type gates settles at commodity − 40¢ and cannot earn the 75¢ premium; a signed, conforming high-oleic lot earns the premium.

**Negative regression.** A commodity (non-IP) soybean lot is never haircut by 0.8 absent a failed gate; a caller-supplied `passedSpec` label cannot bypass `specialtyIdentityGates`.

---

## SB-06 — Low — Soybean typical-harvest-moisture bands disagree across catalogs

**Evidence.** `grain-handling.json:31` publishes 13–18% typical harvest moisture and `soybean.json` harvest window Sep 25–Nov 15, but `calibrated-weather.ts#CALIBRATED_DRYDOWN.soybean.typicalHarvestMoisturePct` is 11–16% (`:409-414`). The settlement path uses the calibrated EMC/shatter curve (`harvest-moisture.ts:239-284`), while the agent reads the grain profile. Immature-bean dockage cited in stage 8 has no named soybean settlement variable.

**Fix.** Reconcile `CALIBRATED_DRYDOWN.soybean.typicalHarvestMoisturePct` to the grain-handling 13–18% band (or document why 11–16% is the field target) and publish the resolved band in `get_crop_guide` (SB-03). If immature-bean dockage is intended, add a `daysBeforeMaturity` dockage term in `crop-completion.ts#applyHarvestCompletion`.

**Positive regression.** Agent-visible typical moisture and the EMC/shatter input band agree; an early Sep 25 harvest shows an immature-bean dockage line.

**Negative regression.** A Nov 15 wet harvest still hits the 18% severe gate and sample/rrisk path unchanged.

---

## SB-07 — Low — Documentation/helper drift around dry-run domains and stage names

**Evidence.** `lat.md/tool-domains.md:17` says `DRY_RUN_DOMAINS` limits wrapping to machinery, labor, markets and finance, but `tools/registry.ts:198-209` also wraps leases, field_work, livestock, apiary, operations and scheduler. The prompt's stage-7 stage name "pod fill" maps to code stage `'grain_fill'` (`phenology.ts:41,292`), which is benign but undocumented for this entity.

**Fix.** Update the lat.md doc (by the lat tooling owner, not this audit) to match `registry.ts#DRY_RUN_DOMAINS`, or narrow the code set if the broader wrap was unintended; add a `pod fill ↔ grain_fill` alias to `get_crop_guide` bulletin text.

**Positive regression.** A `dry_run` preview succeeds for a soybean `spray_field` (field_work) and is correctly rejected for `get_field_status`; the guide shows both stage names.

**Negative regression.** A tool outside the declared domains still rejects `dry_run` with `VALIDATION_ERROR` (`tool-validation.ts:43-52`).
