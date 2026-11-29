# Findings and fixes — Waterhemp (`waterhemp`)

**Verdict:** Partially functional. **Technical support:** partial. **Economics:** not demonstrated.

Persona/frame (analytical only, no runtime result): fixed seed **1001**, ruleset `standard`, canonical `buildStartingState` opening scenario, horizon **365 days / one crop year**; a second season is assessed by source arithmetic only. No dispatcher probe, `bun test`, full check chain, or live model provider was run (the prompt permits a probe only with explicit operator authorization, which was not given). Evidence labels: **source-verified** = direct read of current `src/`, `lat.md/`, `README.md`, `CHANGELOG.md`; **committed-artifact** = dated checked-in claim, not proof of today's behaviour; **runtime-probed** = none in this pack; **historical** = predecessor pack retained for finding ids only. Source-derived arithmetic may establish an impossibility; it cannot establish runtime success.

Severity scale: Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), Low (localized schema/document/helper drift).

Every finding below is **source-verified** against current `src/farmbench` unless its evidence line says `committed-artifact` or `historical`. Each has an exact file/symbol fix and a positive/negative regression pair.

### F01 — High — `settledPestProfileId` is read but never written in production

**Evidence:** **source-verified.** `crop-completion.ts:99` declares the optional field; `crop-completion-harvest.ts:1062-1071` re-selects a profile from current disease pressure unless `field.cropQuality.settledPestProfileId` is present. A source-wide search finds writers only in `tests/unit/engine/finaleng-pest-economics.test.ts:188` and `tests/unit/final-pest-economy.test.ts:143`; no `src/` assignment exists. `lat.md/precision-agronomy.md:49` claims settlement books using the state-derived id (**committed-artifact**), which is ahead of source.

**Exact fix:** Add a nightly writer beside the `infectionPressure` telemetry at `agronomy.ts:1453-1455` (or in `advanceFieldCrop`) that stores `profileForCropState(cropId, components, {stage}).id` on `field.cropQuality.settledPestProfileId` when a profile is selected; make harvest consume it without re-selecting.

**Positive regression:** A field scouted under the audited profile carries the id into the next harvest and `lot.pestEconomics.profileId` equals the id written at night.

**Negative regression:** A real 365-day season leaves the field undefined; harvest silently re-selects by current disease pressure and the advertised state-derived authority is dead.

### F07 — High — Weed settlement and seedbank are species-agnostic

**Evidence:** **source-verified.** `agronomy.ts#advanceWeedSeedbank:956-967` tracks one scalar `field.weedSeedbank`; it takes no species id. `application-constraints.ts#weedSeedBankEntryAfterControl:1496-1511` and `#weedSeedReturnShare:1481-1493` recognise `waterhemp` through `BLOCKING_WEED_SPECIES:1463-1469`, but have callers only in `tests/unit/engine/crop-protection-harvest-settlement.test.ts:60-76`. `agronomy.ts#weedCompletionCharges:411-438` charges 800/1,400/2,800¢/acre from `WEED_TOOL_ECONOMICS`; the profile's 1,800¢ is never charged.

**Exact fix:** Thread the scouted species id from `scoutingHistory`/`settledPestProfileId` into `advanceWeedSeedbank`, call `weedSeedBankEntryAfterControl` on the night path, and charge the waterhemp band from the profile when the chosen guild is waterhemp.

**Positive regression:** A waterhemp pass on corn/soybean charges the published band and persists an 0.85-efficacy seedbank return distinct from a cosmetic weed.

**Negative regression:** Herbicide passes charge 2,800¢/acre regardless of species, and waterhemp and a cosmetic weed bank the same seed increment.

### F06 — High — 30% maximum loss does not reach the lot value for waterhemp

**Evidence:** **source-verified.** `crop-completion-harvest.ts:1037-1048` multiplies `settledValueFactor` by quality/grading/malting/disease/forage/frost/sprout/pollination factors, but insect and weed guilds have no branch there. `pestEconomics` is attached to the lot at `:1208` as a report record only. `agronomy.ts#fieldPestQuality:557-633` applies fixed floors (0.55, or 0.30 under outbreak) rather than `PEST_PROFILES.waterhemp.maxYieldLossPct`.

**Exact fix:** Apply `waterhemp.maxYieldLossPct` in the night `fieldPestQuality` floor or add a guild branch to `settledValueFactor` in `crop-completion-harvest.ts:1037-1048` so an untreated outbreak lowers grade/value on every sale outlet.

**Positive regression:** An untreated outbreak lowers the host lot value/grade versus a treated control; a caller label cannot forge the protection.

**Negative regression:** A severe outbreak leaves `lot.valueCentsPerUnit` unchanged apart from the fixed 0.55 floor; the advertised loss only appears in the advisory report.

### F02 — High — Published per-acre treatment cost is advisory, not the posted charge

**Evidence:** **source-verified.** `PEST_PROFILES.*.treatmentCostCentsPerAcre` is consumed only inside `pests.ts` (`#pestTreatmentDecision:603`, `#pestLossBand:778`, `#pestSettlementEconomics:423-442`). No spray handler reads it: `spray_field` (`tools/registry/field-work.ts:213-274`) books product/rate terms, and the weed ladder charges `WEED_TOOL_ECONOMICS` (`application-constraints.ts:1428-1438`) via `agronomy.ts#weedCompletionCharges:411-438`. `lot.pestEconomics` (`crop-completion-harvest.ts:1208`) is a report field; it is not a cash posting.

**Exact fix:** Thread `profile.treatmentCostCentsPerAcre` into the spray/weed settlement charge (or reject a caller charge that disagrees), and keep the published band as the single cost authority in `pests.ts#pestSettlementEconomics`.

**Positive regression:** One state-derived treatment of the audited host posts exactly the advertised cents per acre once and `netBenefitCentsPerAcre` reconciles to cash.

**Negative regression:** A completed treatment posts product/rate cost that differs from the advertised band; no caller-supplied efficacy/cost is needed to cause the divergence.

### F08 — Medium — No beneficial organism targets waterhemp

**Evidence:** **source-verified.** `beneficials.ts#BENEFICIAL_PROFILES:24-57` targets only `soybean_aphid`, `corn_rootworm` and `gray_leaf_spot`; `cropRelevantBeneficialSuppression:320-342` returns exactly 1 for a waterhemp-only field, and `beneficialTargetsCrop:304-311` refuses a paid release before any ledger post.

**Exact fix:** Add a defensible waterhemp-targeting beneficial profile with a provisional band and register row, or stop advertising `release_beneficials` as a next-step tool for this guild.

**Positive regression:** A targeted release lowers the suppression factor below 1 on a corn/soybean field and posts one cost.

**Negative regression:** A paid release is refused with a specific incompatible-beneficial code before cash moves; the advertised enabling path never activates.

### F04 — Medium — Fixed 100,000¢/acre proxy prices alerts and booked economics

**Evidence:** **source-verified.** `PEST_ALERT_CROP_VALUE_CENTS_PER_ACRE = 100_000` (`pests.ts:343`) is passed to `pestTreatmentDecision` in `pestObservationAlerts:389-393` and to `pestSettlementEconomics` in `crop-completion-harvest.ts:1075-1079`. No catalogue or realised lot value is consulted, so the "economic threshold" and the booked preventable loss use a flat proxy instead of the host's value.

**Exact fix:** Pass the catalog `yield_ceiling × base_price` used by `pestEpidemiologyAdvice` (`field-work-advisory.ts:128-136`) into both call sites, or into the lot's settled value factor where available.

**Positive regression:** Two host lots with different realised values price the same pressure differently and the alert threshold matches the settlement threshold.

**Negative regression:** A high-value host and a low-value host price identically at 100,000¢/acre; the advertised threshold comparison is misleading.

### F09 — Low — Waterhemp control band lacks provisional provenance binding

**Evidence:** **source-verified.** `PEST_PROFILES.waterhemp:223-236` carries no `provisional: true` flag and no `PROVISIONAL_REGISTER`/`SOURCE_REGISTER` row, although the 1,800¢/0.85/0.30 band is estimate-grade (the doc comment at `pests.ts:67-70` calls thresholds provisional).

**Exact fix:** Add a `PROVISIONAL_REGISTER` row for the waterhemp band bound to `SOURCE_REGISTER`, mirroring the beneficial bands.

**Positive regression:** A provenance lookup returns the band with its issue id and source binding.

**Negative regression:** The lookup returns nothing; the advertised numbers have no owner/source trail.

### F05 — Low — Audit prompt/design "advisory-only" premise is stale for four helpers

**Evidence:** **source-verified + committed-artifact.** The prompt classifies five helpers as advisory; current source makes `pestLossBand`, `pestTreatmentDecision`, `projectResistanceTrajectory` and `economicThresholdPressure` live (see resolved items), leaving only `pestDegreeDayPressure` and `pestDailyGrowth` dead. `lat.md/precision-agronomy.md:45-47` and `CHANGELOG.md:5` already reflect the live callers, but `lat.md/plan-prompts.md:51-53` still calls four of them pure advisory, so the stale text is in both sources.

**Exact fix:** Update the prompt and `lat.md/plan-prompts.md:51-53` to name the live callers and restrict the advisory-only trap to the two genuinely caller-free exports.

**Positive regression:** A reference re-read lists the four live paths and the two dead exports.

**Negative regression:** Not a source defect; this is stale-reference drift preserved as `historical` in the predecessor packs.

## Now-fixed / resolved items (verified against current source)

- **Advisory-helper status corrected (source-verified + committed-artifact).** Prior reports called `pestLossBand`, `pestTreatmentDecision`, `projectResistanceTrajectory` and `economicThresholdPressure` dead advisory helpers. Current source gives them live callers: `pests.ts#pestSettlementEconomics:428` -> `crop-completion-harvest.ts:1075`; `pests.ts#pestObservationAlerts:389` -> `observe-views.ts:2693`; `agronomy.ts#fieldMoaResistance:332`; `wildlife.ts#economicThresholdForSpecies:318`. Only `pestDegreeDayPressure:543` and `pestDailyGrowth:682` remain caller-free. `lat.md/precision-agronomy.md:45-47` and `CHANGELOG.md:5` already state this; treat the prompt's "all five advisory" premise as stale reference, not a source defect.
- **Single profile authority (source-verified).** `pests.ts#profileForCropState:264-311` is used by scouting (`field-work-advisory.ts#pestProfileForCrop:88`), crop zones (`crop-zones.ts:1494`), harvest (`crop-completion-harvest.ts:931,1062`) and agronomy (`agronomy.ts:611`); it excludes `provisional` profiles, honours `susceptibleStages` and uses insertion order as the deterministic tie-break. The former separate insertion-order `.find` scan is gone.
- **Live pressure and alerts (source-verified).** `agronomy.ts#pestPressureComponents:493-554` is profile-aware and stage-gated; `crop-zones.ts#cropWeatherStress:1491-1515` writes persisted `infectionPressure`/`leafWetnessHours` (`agronomy.ts:1453-1455`); `pests.ts#pestObservationAlerts:352-404` raises an `spray_field` alert with a specific enabling tool.
- **Resistance is live (source-verified).** `application-constraints.ts#resistanceFactorAfterSpray:1527-1548` (trip=2, underdose +0.15, tank mix +0.05) is called from `agronomy.ts#fieldMoaResistance:392` and `spatial-nutrients-spray-health.ts:861`; `lat.md/precision-agronomy.md:47` confirms under-dosing and tank-mix conflict now come from stamped spray inputs, not hard-coded false literals.
- **Weed ladder and resistance are live (source-verified).** `agronomy.ts#weedCompletionCharges:411-438` posts one charge per completed weed order with an order-id memo dedupe; `scout_field` publishes `weedLadder` and cost ordering (`field-work.ts:670-677`); `application-constraints.ts# BLOCKING_WEED_SPECIES:1463-1469` names waterhemp in `weedSeedBaseReturn`. These are generic, not waterhemp-specific.

## Historical note

Predecessor packs under `prompt_results/` are **historical** evidence and cannot establish current status. This rewrite re-derived findings from current source first and then checked the predecessor pack for ids/suggested probes. The only predecessor claim resolved by later source across this batch is the "all five helpers advisory-only" premise: `pestLossBand`, `pestTreatmentDecision`, `projectResistanceTrajectory` and `economicThresholdPressure` now have live production callers. All remaining findings were re-verified against current line numbers; no source, test, catalog, config, `lat.md/`, prompt or golden artifact was modified — only this folder was rewritten.
