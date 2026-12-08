# Findings and fixes - corn-early entity readiness

**Scope:** `corn_early` ("Corn (early hybrid)") under `prompts/plan-prompt/crops-02-corn-early.md`.
**Evidence:** source-only. No runtime probe. Every location below was read in the current tree.

Severity scale used: Critical (core-loop blocker, state corruption, harness crash, money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localized schema/document/helper drift).

---

## F-01 - Co-op, direct/CSA and food-hub channels reject `corn_early`, while haul ranking offers them

- **Severity:** High
- **Location:** `src/farmbench/catalog/data/markets/markets.json` channels `coop_contract` (:44-51), `direct_csa` (:77-87), `food_hub` (:151-165); enforcement `src/farmbench/tools/registry/market-channels.ts:455-494`; contract buyer check `src/farmbench/tools/registry/markets.ts:424-440`; inconsistent ranking `src/farmbench/tools/registry/logistics.ts:480-488`.
- **What the prompt claims:** Stage 10 names the channels `spot_elevator`, a co-op contract, `direct_csa`, `food_hub`, and `ip_corn`, and asks that every outlet apply the same gates.
- **What current source does:** `spot_elevator` lists `corn_early` (:21-22). `coop_contract`, `direct_csa` and `food_hub` list `corn` but not `corn_early`. `sell_direct` refuses `direct_csa`/`food_hub` with `VALIDATION_ERROR` "channel does not accept this crop" (`market-channels.ts:479-494`); `sign_marketing_contract` with the co-op buyer refuses "buyer does not offer a contract for this crop" (`markets.ts:424-440`). `settle_elevator` can still deliver to a `coop_contract` destination because it does not consult the channel crop list (`logistics.ts:1504-1532`), and `rankHaulDestinations` includes all three channels for `corn_early` via `marketCrop(crop)` (`logistics.ts:480-488`).
- **Why it matters:** Three of the four named marketing strategies are unreachable for the entity; an agent can even haul grain to a buyer that will then refuse the sale. It narrows economic strategies and creates a contradictory observation.
- **Fix:** Add `corn_early` to the `crop_ids` of `coop_contract`, `direct_csa` and `food_hub` in `catalog/data/markets/markets.json` (or, if exclusion is intended, make `rankHaulDestinations` use the same strict crop list and document the exclusion). Keep `marketCrop()` aliasing out of the channel-acceptance check unless the catalog is intentionally crop-grouped.
- **Positive regression:** `sell_direct` to `direct_csa` with a `corn_early` lot succeeds and posts a balanced ledger entry; `rankHaulDestinations('corn_early')` no longer lists a channel that refuses it.
- **Negative regression:** A channel that genuinely excludes a crop (e.g. `florist_direct` with corn) still refuses, and no corn alias leaks into an unrelated channel.
- **Re-verified:** `markets.json` lists `corn_early` only under `spot_elevator` (`:20-35`); the strict crop check is `market-channels.ts:486-499`; the haul filter still accepts `marketCrop(crop)` at `logistics.ts:480-488` (source-verified).

---

## F-02 - No `corn_early` replant trigger: crusting cannot thin the stand and `get_replant_advice` is unsupported

- **Severity:** Medium
- **Location:** `src/farmbench/engine/timing-curves.ts:522-580` `REPLANT_TRIGGERS` (no `corn_early` key); `src/farmbench/engine/crop-zones.ts:1587-1612` `cropWeatherStress`; `src/farmbench/tools/registry/observability.ts:2696-2750` `get_replant_advice`; `src/farmbench/engine/crop-completion.ts:1029-1034` (only canola gets a target population).
- **What the prompt claims:** Stage 6: "Too-early cold soil means crusting, stand kill and replant cost"; stage 5 lists replant among the recoverable outcomes; section 4 cites `replantTriggered`.
- **What current source does:** `cropWeatherStress` computes `crustLossFraction`, but `priorEmerged` requires `stand.targetPlantsPerAcre ?? replantTargetForCrop(cropId)`. For `corn_early` both are normally undefined, so `emergedPlants` stays undefined, `crustEmergenceFactor` returns 1 and `replantRecommended` is false. `hasReplantTriggerForCrop('corn_early')` is false, so `get_replant_advice` reports `cropId: null`, `targetPlantsPerAcre: null`. `corn` has a trigger (`:523-527`).
- **Why it matters:** The crusting/replant mechanic - explicitly advertised for the short-season hybrid - is inert unless the agent manually passes `targetPopulationPerAcre`. A crusted stand keeps full physical quality and no replant advice.
- **Fix:** Add a `corn_early` row to `REPLANT_TRIGGERS` (threshold/target derived from 33,500 seeds/ac x 0.955 and the hybrid's earlier deadline, e.g. before day 145 like corn) and set the planting target population from `seedPopulationForCrop(crop).finalStandSeedsPerAcre` for crops with a trigger (generalising `crop-completion.ts:1029-1034`).
- **Positive regression:** A `corn_early` stand planted Apr 20 that takes 60 mm rain before emergence records `emergedPlantsPerAcre < 18,000`, sets `replantRecommended`, and `get_replant_advice` returns a supported crop with a target and feasibility.
- **Negative regression:** A timely stand with a full population never flags replant, and `corn`'s existing trigger values are unchanged.
- **Re-verified:** `REPLANT_TRIGGERS` still has no `corn_early` key (`timing-curves.ts:522-580`); the emerged baseline stays undefined at `crop-zones.ts:1587-1612` (source-verified).

---

## F-03 - The prompt's "explicitly non-RMA" final-planting claim is contradicted by a shipped RMA profile (prior CE-03)

- **Severity:** Medium
- **Location:** `src/farmbench/engine/calibrated-finance.ts:134-160` (`RMA_CROP_PROFILES.corn_early`: projected 462c, harvest 475c, APH 187.2, premiums, `finalPlantingDay: 155`, `preventedPlantingFactor: 0.55`); `src/farmbench/engine/timing-curves.ts:981-990`; `src/farmbench/engine/insurance-engine.ts:203`, `:283`; `src/farmbench/tools/registry/insurance.ts:230-245`.
- **What the prompt claims:** Stage 6: "final planting day is 155 and is explicitly non-RMA"; stage 12: "Confirm the non-RMA final-planting status does not create a gap..."
- **What current source does:** `corn_early` is an RMA crop with a full provisional profile, a 155 final-planting day, prevented-planting factor 0.55 and revenue-protection prices. `FINAL_PLANTING_DAYS` merges it from `RMA_CROP_PROFILES`, and `finalPlantingCoverage`/`FINAL_PLANTING_VOID_FACTOR` price late planting identically to other RMA crops.
- **Why it matters:** The prompt's premise is wrong: there is no non-RMA insurance gap; the hybrid is insured. A benchmark farmer reading the prompt would mis-plan prevented planting and the void deadline. The day-155 number itself is correct.
- **Fix:** Correct the prompt/documentation to say `corn_early` is provisional-RMA at day 155, or, if non-RMA is the intended design, remove `corn_early` from `RMA_CROP_PROFILES` and add it to `NON_RMA_FINAL_PLANTING_DAYS` in `timing-curves.ts:956-971` and adjust `insurance` availability. Current source behaviour should not be changed without a product decision.
- **Positive regression:** Documentation and `get_crop_guide.finalPlantingDay` agree, and a prevented-planting claim on `corn_early` either settles under a policy (RMA design) or is refused with a clear non-RMA code (non-RMA design).
- **Negative regression:** `corn`'s RMA profile and every other RMA crop's final-planting day are unchanged.
- **Re-verified:** `RMA_CROP_PROFILES.corn_early` at `calibrated-finance.ts:148`; `FINAL_PLANTING_DAYS` merges it at `timing-curves.ts:981-990` (source-verified).

---

## F-04 - `typical_final_stand_fraction` (0.955) is not applied to realized `corn_early` population

- **Severity:** Medium
- **Location:** `src/farmbench/engine/crop-completion.ts:1003-1010` (`finalStandFraction` only for canola); catalog `src/farmbench/catalog/data/crops/corn_early.json:39`; band read `src/farmbench/catalog/seed-populations.ts:253-260`.
- **What the prompt claims:** Stage 5: "33,500 seeds/ac with a 0.955 final-stand fraction".
- **What current source does:** Planting computes `yieldPopulationFactor = planterPopulationFactor * finalStandFraction`, and `finalStandFraction` is `1` for every crop except canola. The 0.955 value is validated in `seedPopulationForCrop` and displayed, but not applied to `corn_early`'s yield potential or emerged population.
- **Why it matters:** Realized population is overstated by ~4.5% for `corn_early` (and every non-canola crop), so yield and the replant/emergence baseline are optimistic.
- **Fix:** Apply `crop.planting.typical_final_stand_fraction` in `applyPlantCompletion` for all crops with a published fraction (replace the canola-only branch with `crop.planting.typical_final_stand_fraction ?? 1`), and seed `targetPlantsPerAcre` from the same value.
- **Positive regression:** Planting `corn_early` at 33,500 seeds/ac yields a stand whose population factor and `emergedPlantsPerAcre` reflect 31,992.5 plants/ac.
- **Negative regression:** A crop with a null fraction (or a deliberately different one) keeps its current factor; canola's 0.65 result is unchanged.
- **Re-verified:** `crop-completion.ts:1006-1010` still applies the fraction only for canola (source-verified). This is the same shared defect as corn CR-F05.

---

## F-05 - `get_crop_guide` does not resolve `corn_early`'s inherited grain-handling profile or list `ip_corn`

- **Severity:** Medium
- **Location:** `src/farmbench/tools/registry/observability.ts:1730-1735` (handling-profile lookup without alias), `:1771-1777` (programme filter `terms.programmeId.includes(catalogCrop.id)`), `:1795-1799` (safe storage / test weight), `:1787` (final planting day).
- **What the prompt claims:** Stage 1: `get_crop_guide` exposes the hybrid's window, stages and forecast, and the `ip_corn` programme resolves to an approved seed-corn SKU.
- **What current source does:** The handling lookup matches `profile.crop_id === catalogCrop.id`, so `corn_early` gets `handlingProfile: null`, `safeStorageMoisturePct` falls back to `ZONE_SAFE_MOISTURE_PCT` 15.5 and `testWeight: null`. The programme filter `'ip_corn'.includes('corn_early')` is false, so `ip_corn` is omitted even though `isApprovedSeedSku('ip_corn','seed-corn_early')` is true.
- **Why it matters:** The agent cannot discover the inherited corn storage profile or the IP programme from the guide; it must already know the aliases.
- **Fix:** Use `marketCrop(catalogCrop.id)` / `grainHandlingCropIdFor` in the handling-profile lookup, and match programmes by crop aliasing (e.g. a `programmeAcceptsCrop` helper) instead of substring `includes`.
- **Positive regression:** `get_crop_guide(crop: 'corn_early')` returns the corn handling profile (13-15% safe, 56 lb/bu) and lists `ip_corn` with its 50c/bu premium.
- **Negative regression:** `get_crop_guide(crop: 'corn')` and other crops return the same data as today, and `ip_soybean` does not appear for corn.
- **Re-verified:** handling lookup without alias at `observability.ts:1730-1735`; programme filter still substring-based at `:1771-1772` (source-verified).

---

## F-06 - BIN_FULL harvest notice names an unregistered tool `sell_grain`

- **Severity:** Medium
- **Location:** `src/farmbench/engine/crop-completion-harvest.ts:481-490` (`enablingTool: 'sell_grain'`); no such tool in `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (grep across `src/` finds only this literal and the test assertion `tests/unit/entity-readiness/equipment-corn-header-8row.test.ts:680`).
- **What the prompt claims:** Section 3 gate "Observable and recoverable": rejection codes disclose the next enabling tool.
- **What current source does:** The notice is constructed inline and appended to `state.notices` without `noticeEnablingTool` validation, so it bypasses the phantom-tool check and tells a text-only agent to call a tool that does not exist.
- **Why it matters:** A full bin is a real harvest blocker; the advertised recovery path fails with `UNKNOWN_TOOL`, costing rounds and leaving the order queued.
- **Fix:** In `crop-completion-harvest.ts`, change the message and `enablingTool` to a registered outlet (`sell_spot` for grain, or `sell_product` when a buyer requires it) and route the notice through `noticeEnablingTool`/`resolveEnablingTool`.
- **Positive regression:** A BIN_FULL notice resolves to a registered tool, and `enablingToolCoverageReport` reports zero unresolved hints.
- **Negative regression:** The order still queues with the stand intact and no cash changes; other notices are unchanged.
- **Re-verified:** the message and `enablingTool: 'sell_grain'` are at `crop-completion-harvest.ts:488-489`; no `sell_grain` tool is registered (source-verified).

---

## F-07 - The -4% early-hybrid seed premium is not effective at the 1c/seed price floor

- **Severity:** Medium
- **Location:** `src/farmbench/tools/registry/inputs.ts:243-259` (`Math.max(1, applyPremiumMultiplier(base, premiumPct - discountPct))`); `src/farmbench/catalog/data/products/seed.json` (`seed-corn` and `seed-corn_early` both 1c/seed); `src/farmbench/engine/varieties.ts:43-52` (9,408c/ac); planting cost `src/farmbench/tools/registry-work-order-planting.ts:1029-1048`, `:2130-2153`.
- **What the prompt claims:** Stage 10: "Confirm the -4% seed premium is a real upfront cost in the ledger".
- **What current source does:** A 1-cent base multiplied by 0.96 rounds to 1 and is then floored at 1, so the ordered seed SKU costs the same as corn. At planting, a purchased seed lot is consumed at its inventory book value, so the 9,408c/ac engine variety figure is bypassed. The discount only appears if a >1c base price or the fallback variety cost is used.
- **Why it matters:** One of the three advertised variety traits never reaches cash, weakening the economic trade-off the entity is supposed to embody.
- **Fix:** Either publish a sub-cent-capable seed price basis (e.g. cents per 1,000 seeds) so the premium is representable, or carry the variety premium onto the seed lot book value at purchase (`input-market.ts` / `registry/inputs.ts`) instead of clamping at the 1-cent price floor.
- **Positive regression:** Ordering `seed-corn_early::corn_early_95rm` costs 4% less per acre than `seed-corn::corn-95rm` at the same seed count, and the planting ledger shows that basis.
- **Negative regression:** An unvaried seed order still costs the catalog floor, and a positive premium still cannot fall below 1 cent/unit.
- **Re-verified:** `Math.max(1, applyPremiumMultiplier(...))` at `inputs.ts:254-260` (source-verified).

---

## F-08 - GDD accrues on untrafficable fields, contrary to the documented design

- **Severity:** Medium
- **Location:** `src/farmbench/engine/agronomy.ts:1321-1336` (`quarterlyCropGdd` call has no trafficability argument), `:1401-1416` (trafficability computed separately), `:1989-2049` (`advanceFieldCrop`); design intent `lat.md/crops.md:29`.
- **What the prompt claims / design intent:** "GDD accrues only while the seedbed is trafficable and the thermal gate is open, so a cold or waterlogged field loses growing days rather than silently banking heat units."
- **What current source does:** Thermal time is computed from soil temperature and weather every tick regardless of `field.trafficable`; trafficability only gates work orders and is used for the soil/water settle. A saturated field therefore keeps advancing toward maturity (until a drown kill at emergence/vegetative).
- **Why it matters:** A waterlogged `corn_early` field can bank GDD instead of losing days, contradicting the published model and making waterlogging less costly than documented.
- **Fix:** In `engine/agronomy.ts`, zero or scale `cropGdd` when `!trafficable` for the field tick (or add an explicit `trafficable` input to `quarterlyCropGdd`/`advanceFieldCrop`) and publish the lost growing days in field status.
- **Positive regression:** A field above the wet threshold accrues zero (or a documented reduced) GDD for the tick and `get_field_status` shows the lost days.
- **Negative regression:** A dry, trafficable field's GDD and hash are unchanged; work-order trafficability refusals behave as before.
- **Re-verified:** `quarterlyCropGdd` has no trafficability parameter (`agronomy.ts:1126-1134`) and the tick call passes none (`:1321-1336`) (source-verified). The corn stage-04 trace made the opposite claim and was corrected in the same pass.

---

## F-09 - `advanceStandDayWithClimate` is a test-only helper, not the production stand advance

- **Severity:** Low
- **Location:** `src/farmbench/engine/phenology.ts:1129-1197`; only caller `tests/unit/engine/phenology.test.ts:375-403`.
- **What the prompt claims:** Stage 7 asks to verify `advanceStandDayWithClimate` actually advances the stand with the 1,250-GDD requirement.
- **What current source does:** No `src/` caller. The production path is `quarterlyCropGdd` (`agronomy.ts:1126-1181`) + `advanceFieldCrop` (`crop-completion.ts:1773`) + `advanceCropStandTick` (`phenology.ts:616`).
- **Why it matters:** Low; the capability exists via another path, but the prompt's citation is misleading.
- **Fix:** Correct the prompt to cite `advanceCropStandTick`/`quarterlyCropGdd`, or add a production caller if the climate-aware helper is the intended authority.
- **Positive regression:** N/A for code; the corrected citation resolves to a live function.
- **Negative regression:** No behavior change expected.
- **Re-verified:** `advanceStandDayWithClimate` is defined at `phenology.ts:1129` with no `src/` caller (source-verified).

---

## F-10 - The catalog harvest window is advisory-only for `corn_early`

- **Severity:** Low
- **Location:** `src/farmbench/tools/registry-work-order-harvest.ts:322-370` (window enforced only for dry bean, sugar beet and year-offset harvests); `src/farmbench/tools/work-order-planning.ts:265` `outsideCatalogWindowWarning` (non-blocking) used at `registry-work-order-harvest.ts:629`.
- **What the prompt claims:** Stage 8: "The harvest window is Sep 5 - Oct 15" with penalties for early/late harvest.
- **What current source does:** `corn_early` can be harvested after maturity on any day; the window is a warning. Early/late costs are priced indirectly by moisture, shatter, delay and lodging, not by window membership.
- **Why it matters:** The "exact harvest window" is descriptive; an agent cannot be penalised for harvesting outside it beyond the natural loss arithmetic.
- **Fix:** If a window gate is intended, extend the `datedHarvest` branch to `corn_early` with an explicit `OUTSIDE_HARVEST_WINDOW` code and an enabling `end_day`; otherwise correct the prompt/docs to say the window is advisory.
- **Positive regression:** Harvesting on Sep 1 (after maturity) returns the explicit window refusal (if gated) or the documented advisory warning only.
- **Negative regression:** Full-season corn keeps its current behaviour, and a harvest inside the window is unchanged.
- **Re-verified:** the window gate covers only `dry_bean`, `sugar_beet` and year-offset harvests (`registry-work-order-harvest.ts:322-370`) (source-verified).

---

## F-11 [INVALIDATED] - Prompt cites `applyCombineLoss`, which does not exist (prior CR-F01)

> **Invalidated (enhancement pass):** `applyCombineLoss` now exists at `src/farmbench/engine/machinery-system.ts:1449` and is consumed at `:669`; the prompt citation resolves in current source. The finding described an older tree.

- **Severity:** Low
- **Location:** `src/farmbench/engine/harvest.ts:355` `combineLossFromSettings`; consumer `src/farmbench/engine/crop-completion-harvest.ts:832-856`.
- **What the prompt claims:** Section 4 cites `applyCombineLoss` as a live helper.
- **What current source does:** No symbol `applyCombineLoss` exists; combine loss is computed by `combineLossFromSettings` and applied in harvest settlement.
- **Why it matters:** Low; the capability is present, only the citation is stale.
- **Fix:** Update the prompt citation; no code change.
- **Positive regression:** The cited symbol resolves and the combine-loss path is traceable.
- **Negative regression:** None.

---

## F-12 - Rotation pathogen memory does not treat `corn` and `corn_early` as one host

- **Severity:** Low
- **Location:** `src/farmbench/engine/crop-quality.ts:1612-1640` `ROTATION_PATHOGEN_HOST_GROUPS`, `:1693-1697` `isHost`, `:1749-1759` `diseaseIntervalInoculum`.
- **What the prompt claims:** Stage 2/13: a preceding `corn` crop is penalised and pathogen pressure is durable.
- **What current source does:** There is no corn host group, so `corn_early` after `corn` (or the reverse) has no same-host rotation pressure; only `continuousCornYieldFactor` (yield.ts:46-86) catches the succession.
- **Why it matters:** The rotation-quality memory understates corn-on-corn pressure for the hybrid.
- **Fix:** Add `corn: 'corn', corn_early: 'corn'` to `ROTATION_PATHOGEN_HOST_GROUPS` (or a shared `corn_race` group) and verify the interval logic still honours `ROTATION_INTERVAL_YEARS` 1.
- **Positive regression:** A field history of `corn` followed by `corn_early` produces a positive `refinedRotationQualityFactor` pressure.
- **Negative regression:** A `corn_early` after soybean keeps the legume bonus and no corn pressure.
- **Re-verified:** `ROTATION_PATHOGEN_HOST_GROUPS` (`crop-quality.ts:1612-1640`) has no `corn`/`corn_early` entry (source-verified).

---

## F-13 - Prompt points at four `lat.md` documents that do not exist

- **Severity:** Low
- **Location:** `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/navigation.md` - all absent from `lat.md/`.
- **What the prompt claims:** Section 1 says to treat these as the current implementation map.
- **What current source does:** The files are gone (likely renamed or folded into other docs during the refactor).
- **Why it matters:** Low; an auditor following the prompt spends reads on missing files. Current docs (`tools.md`, `tool-catalog.md`, etc.) cover the same ground.
- **Fix:** Update the prompt to name the current documents.
- **Positive regression:** Every prompt-cited doc path exists.
- **Negative regression:** None.
- **Re-verified:** all four documents are still absent from `lat.md/` (glob `lat.md/*.md`) (source-verified).

---

## F-14 - Frost hardiness table makes `corn_early` tender at planting while `corn` is ungated

- **Severity:** Low
- **Location:** `src/farmbench/engine/water-rights.ts:1163-1204` `FROST_CROP_HARDINESS_C` / `FROST_TENDER_CROPS`; `src/farmbench/engine/weather.ts:48-55` mirrors a five-crop tender list.
- **What the prompt claims:** Stage 4: the hybrid's selling point is frost escape and the frost-flexibility claim must be tested.
- **What current source does:** `corn_early` has a +2 C tender entry; `corn` has none, so only the early hybrid's spring planting is frost-gated. (Autumn kill in agronomy uses hardiness 0 for both, so the earlier maturity still escapes.)
- **Why it matters:** The asymmetry is counter-intuitive: the "frost-flexible" hybrid is the one blocked by a spring frost forecast.
- **Fix:** Add `corn: 2` to the hardiness table (making both consistent) or remove `corn_early` if corn planting is not meant to be frost-gated; document the spring-vs-autumn distinction.
- **Positive regression:** A frost forecast blocks both corn ids with the same override path.
- **Negative regression:** A warm forecast plants normally and the autumn frost-kill path is unchanged.
- **Re-verified:** `corn_early: 2` at `water-rights.ts:1167`; `corn` is absent from `FROST_CROP_HARDINESS_C` (`:1163-1182`) (source-verified).

---

## F-15 - `corn_early` uptake baseline targets 200 bu/ac above its 195 ceiling

- **Severity:** Low
- **Location:** `src/farmbench/engine/nutrient-demand.ts:160-166` (`targetYield: 200`).
- **What the prompt claims:** Stage 3: the 195 ceiling must not silently reduce the 150 lb/ac recommendation.
- **What current source does:** The baseline duplicates corn's 200-bu target; per-bushel uptake is scaled against 200 while the crop can reach at most 195 before multipliers.
- **Why it matters:** Low; per-bushel nutrient demand is understated by ~2.5%.
- **Fix:** Set the `corn_early` baseline target to its catalog ceiling (195) or document that the baseline is a shared corn curve.
- **Positive regression:** Nutrient removal per bushel reconciles with the catalog ceiling.
- **Negative regression:** Corn's baseline is unchanged.
- **Re-verified:** `corn_early.targetYield` is 200 bu/ac at `nutrient-demand.ts:160-161` (source-verified).

---

## F-16 - `grainMoistureBandsForCrop` does not resolve the `corn_early -> corn` handling profile

- **Severity:** Low
- **Location:** `src/farmbench/engine/crop-quality.ts:2586-2603` (direct `candidate.crop_id === cropId`); contrast `src/farmbench/engine/drying.ts:108-110`.
- **What the prompt claims:** Stage 11: the corn handling profile is actually resolved for `corn_early`.
- **What current source does:** The function returns the fallback (grade ceiling 15.5, safe max null, drying gate null) for `corn_early`. Current callers only use the result for sorghum/barley, so the live impact is small - but the function is a public grain-profile authority.
- **Why it matters:** A future consumer (e.g. a new bin or drying path) would silently treat the hybrid as unprofiled.
- **Fix:** Resolve through `marketCrop(cropId)` (or `grainHandlingCropIdFor`) exactly like `grainTestWeightBand`.
- **Positive regression:** `grainMoistureBandsForCrop('corn_early')` returns 13-15% safe and the 15% drying gate.
- **Negative regression:** Other crops return the same values as today.
- **Re-verified:** `grainMoistureBandsForCrop` matches `candidate.crop_id === cropId` directly at `crop-quality.ts:2591-2596` (source-verified).

---

## F-17 - Prompt says `MULCH_BONUS_CROPS` is consumed at harvest; it is consumed at planting

- **Severity:** Low
- **Location:** `src/farmbench/engine/timing-curves.ts:1141-1150`; consumed at `src/farmbench/engine/crop-completion.ts:966-1000` (`applyPlantCompletion`), plus the advisory `mulchCarryStateForField` at `:1186-1217`.
- **What the prompt claims:** "Current implementation notes" resolved bullet: "`MULCH_BONUS_CROPS` is in `timing-curves.ts` and consumed at harvest".
- **What current source does:** The +2.5% establishment bonus is priced when the next crop is planted, based on the prior mulch/till ordinals; no harvest settlement reads it.
- **Why it matters:** Low; the capability is live, the citation is wrong.
- **Fix:** Correct the note to "consumed at planting completion"; no code change.
- **Positive regression:** A mulch-before-till sequence on `corn_early` raises establishment at planting.
- **Negative regression:** Till-before-mulch earns no bonus.
- **Re-verified:** `MULCH_BONUS_CROPS` at `timing-curves.ts:1141-1150`; consumed in `applyPlantCompletion` at `crop-completion.ts:980` (source-verified).

---

## F-18 - The 195 bu/ac "ceiling" is a base potential, not a hard bound

- **Severity:** Low
- **Location:** `src/farmbench/engine/crop-completion.ts:1035-1056` (base `catalogMaxYield: crop.yield_ceiling?.quantity`, then multiplied by `managementZoneYieldFactor`, seedbed, setup, `(1 + establishmentBonus)`, plow, variety); `src/farmbench/engine/soil.ts:1562-1581` (zone factor up to 200%); `src/farmbench/engine/scenario.ts:326-372` (opening zones 100 ± 8-20).
- **What the prompt claims:** Stage 9: "The 195 bu/ac ceiling must bound the lot".
- **What current source does:** `yieldPotential` multiplies the ceiling by several factors, at least one of which (zone potential) can exceed 1, so a lot may exceed 195. It does not inherit corn's 220 base.
- **Why it matters:** Low; the ceiling is nominal, and the same is true for every crop. But it weakens the claim that the hybrid's lower ceiling is a real economic constraint.
- **Fix:** If a hard cap is intended, clamp `yieldPotential` to the catalog ceiling at harvest; otherwise document the ceiling as a base potential.
- **Positive regression:** A high-potential zone cannot produce more than the published ceiling (if capped).
- **Negative regression:** Normal zones are unchanged.
- **Re-verified:** the catalog ceiling is the base, then multiplied by zone/seedbed/setup/establishment/plow/variety factors at `crop-completion.ts:1035-1056` (source-verified).

---

## F-19 - The prompt's "53 L/ha of planting operations" is a provenance-only FS25 reference, not the live rate

- **Severity:** Low
- **Location:** `src/farmbench/catalog/data/crops/corn_early.json:41-43` (`fs25_reference_seed_rate`); `src/farmbench/tools/registry/observability.ts:1744-1749` (explicitly labelled provenance-only); live rate `src/farmbench/catalog/data/crops/corn_early.json:35` (33,500 seeds/ac) via `effectivePlantingSeedRate`.
- **What the prompt claims:** Stage 5: "33,500 seeds/ac ... and 53 L/ha of planting operations".
- **What current source does:** 53 L/ha is published only as provenance and is not used for population, seed cost or machine work.
- **Why it matters:** Low; an agent reasoning about planting cost from 53 L/ha would be wrong.
- **Fix:** Correct the prompt to describe 53 L/ha as a provenance reference, or wire it as the volumetric seed rate if that is intended.
- **Positive regression:** The prompt's planting figures match the live seed rate.
- **Negative regression:** The provenance field remains readable.
- **Re-verified:** the rate is returned only as `seedRateAdvisory` with `advisoryOnly: true` at `registry-work-order-planting.ts:1668-1676` (source-verified).

---

## New findings (enhancement pass)

## NEW-01 - Green-snap loss is defined but never consumed for `corn_early`

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/timing-curves.ts:266` (`greenSnapFactor`); the corn-early prompt names green snap at V8-V12 among the bad-season losses that must price the crop (`prompts/plan-prompt/crops-02-corn-early.md:53`).
- **Why:** a repository-wide search finds only the definition plus `scripts/calibration-report.ts:79,628`. The agronomy wind path prices lodging through `lodgingPercentFromWeather`/`lodgingStressFactor` and hail through `hailDamageFactor`, but a V8-V12 windstorm cannot thin a `corn_early` stand through green snap. The original report did not list it.
- **Exact fix:** in `src/farmbench/engine/agronomy.ts` fold `greenSnapFactor(localWeather.windMs * 3.6, stage === 'vegetative')` into the stand's daily physical-quality product and record a `GREEN_SNAP` telemetry field. This is the same fix as corn `CR-F01` - apply it once in the shared agronomy helper (canonical ID: corn CR-F01), not per crop.
- **Positive regression scenario:** 120 km/h wind during V8-V12 lowers `cumulativeQuality` and harvested yield versus a no-wind run for both `corn` and `corn_early`.
- **Negative regression scenario:** the same wind at flowering/maturity or below 90 km/h leaves quality unchanged (`greenSnapFactor` returns 1).

## Summary table

| ID | Severity | Title |
|---|---|---|
| F-01 | High | Co-op/direct/CSA/food-hub channels reject `corn_early` while haul ranking offers them |
| F-02 | Medium | No `corn_early` replant trigger; crusting is inert |
| F-03 | Medium | RMA profile contradicts the prompt's non-RMA claim (prior CE-03) |
| F-04 | Medium | 0.955 final-stand fraction not applied outside canola |
| F-05 | Medium | Crop guide misses the inherited handling profile and `ip_corn` |
| F-06 | Medium | BIN_FULL notice names unregistered `sell_grain` |
| F-07 | Medium | -4% seed premium ineffective at the 1c/seed floor |
| F-08 | Medium | GDD accrues on untrafficable fields contrary to docs |
| F-09 | Low | `advanceStandDayWithClimate` is test-only |
| F-10 | Low | Harvest window advisory-only for `corn_early` |
| F-11 | Low | [INVALIDATED] `applyCombineLoss` citation missing (prior CR-F01) - symbol now exists |
| F-12 | Low | Rotation host memory does not unify `corn`/`corn_early` |
| F-13 | Low | Four prompt-cited `lat.md` documents are absent |
| F-14 | Low | Frost hardiness asymmetry between `corn_early` and `corn` |
| F-15 | Low | Uptake baseline target 200 exceeds the 195 ceiling |
| F-16 | Low | `grainMoistureBandsForCrop` does not alias to corn |
| F-17 | Low | Mulch bonus citation says harvest; live at planting |
| F-18 | Low | 195 ceiling is not a hard bound |
| F-19 | Low | 53 L/ha is provenance-only |
| NEW-01 | Medium | Green-snap loss unwired for `corn_early` (canonical: corn CR-F01) |

## Enhancement pass summary

Re-verified against current source; no runtime probe was authorised or performed.

| ID | Disposition | Evidence |
|---|---|---|
| F-01 | Confirmed | `markets.json:20-35`; `market-channels.ts:486-499`; `logistics.ts:480-488` |
| F-02 | Confirmed | `timing-curves.ts:522-580`; `crop-zones.ts:1587-1612` |
| F-03 | Confirmed | `calibrated-finance.ts:148`; `timing-curves.ts:981-990` |
| F-04 | Confirmed | `crop-completion.ts:1006-1010` |
| F-05 | Confirmed | `observability.ts:1730-1735`, `:1771-1772` |
| F-06 | Confirmed | `crop-completion-harvest.ts:488-489` |
| F-07 | Confirmed | `inputs.ts:254-260` |
| F-08 | Confirmed | `agronomy.ts:1126-1134`, `:1321-1336` |
| F-09 | Confirmed | `phenology.ts:1129`; no `src/` caller |
| F-10 | Confirmed | `registry-work-order-harvest.ts:322-370` |
| F-11 | Invalidated | `applyCombineLoss` exists at `machinery-system.ts:1449`, called `:669` |
| F-12 | Confirmed | `crop-quality.ts:1612-1640` |
| F-13 | Confirmed | four docs absent from `lat.md/` |
| F-14 | Confirmed | `water-rights.ts:1163-1182` |
| F-15 | Confirmed | `nutrient-demand.ts:160-161` |
| F-16 | Confirmed | `crop-quality.ts:2591-2596` |
| F-17 | Confirmed | `timing-curves.ts:1141-1150`; `crop-completion.ts:980` |
| F-18 | Confirmed | `crop-completion.ts:1035-1056` |
| F-19 | Confirmed | `registry-work-order-planting.ts:1668-1676` |
| NEW-01 | New | `timing-curves.ts:266`; no production caller |

Counts: 18 confirmed, 0 corrected, 1 invalidated, 1 new. The overall verdict is unchanged (Partially functional).

Fixes reviewed: all proposed fixes remain valid as written. F-04 shares its target branch with corn CR-F05 and NEW-01 shares its helper with corn CR-F01 - apply each once in the shared code, not per crop. F-01's channel-list fix and F-03's RMA decision are product choices, not code corrections.
