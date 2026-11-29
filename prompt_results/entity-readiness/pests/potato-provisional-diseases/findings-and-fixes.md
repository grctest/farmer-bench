# Findings and fixes — Potato PVY and blackleg (provisional) (`potato_pvy / potato_blackleg`)

**Verdict:** Partially functional. **Technical support:** partial. **Economics:** not demonstrated.

Persona/frame (analytical only, no runtime result): fixed seed **1001**, ruleset `standard`, canonical `buildStartingState` opening scenario, horizon **365 days / one crop year**; a second season is assessed by source arithmetic only. No dispatcher probe, `bun test`, full check chain, or live model provider was run (the prompt permits a probe only with explicit operator authorization, which was not given). Evidence labels: **source-verified** = direct read of current `src/`, `lat.md/`, `README.md`, `CHANGELOG.md`; **committed-artifact** = dated checked-in claim, not proof of today's behaviour; **runtime-probed** = none in this pack; **historical** = predecessor pack retained for finding ids only. Source-derived arithmetic may establish an impossibility; it cannot establish runtime success.

Severity scale: Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), Low (localized schema/document/helper drift).

Every finding below is **source-verified** against current `src/farmbench` unless its evidence line says `committed-artifact` or `historical`. Each has an exact file/symbol fix and a positive/negative regression pair.

### F06 — High — Provisional potato diseases have no live pressure or grade channel

**Evidence:** **source-verified.** `pests.ts:187-191` states that PVY/blackleg expose advisory pressure only and that "grade effects ... need a dedicated persisted pressure channel and are not claimed". `profileForCropState:294-295` excludes `provisional: true` profiles from settlement; `crop-completion-harvest.ts:885-921` has a potato branch only for `potato_late_blight` via `potatoBlightProtectantWindow`. No code path writes a PVY/blackleg pressure to potato state.

**Exact fix:** Add a persisted per-profile pressure channel (e.g. `field.cropQuality.pestPressures[profileId]`) with a potato grade branch, or keep the current honest "advisory only" label and exclude these profiles from the agentic-readiness claim.

**Positive regression:** A PVY-only outbreak lowers the potato lot grade through a persisted profile-specific channel.

**Negative regression:** A PVY outbreak produces no grade or yield effect; only the late-blight card appears at harvest.

### F01 — High — `settledPestProfileId` is read but never written in production

**Evidence:** **source-verified.** `crop-completion.ts:99` declares the optional field; `crop-completion-harvest.ts:1062-1071` re-selects a profile from current disease pressure unless `field.cropQuality.settledPestProfileId` is present. A source-wide search finds writers only in `tests/unit/engine/finaleng-pest-economics.test.ts:188` and `tests/unit/final-pest-economy.test.ts:143`; no `src/` assignment exists. `lat.md/precision-agronomy.md:49` claims settlement books using the state-derived id (**committed-artifact**), which is ahead of source.

**Exact fix:** Add a nightly writer beside the `infectionPressure` telemetry at `agronomy.ts:1453-1455` (or in `advanceFieldCrop`) that stores `profileForCropState(cropId, components, {stage}).id` on `field.cropQuality.settledPestProfileId` when a profile is selected; make harvest consume it without re-selecting.

**Positive regression:** A field scouted under the audited profile carries the id into the next harvest and `lot.pestEconomics.profileId` equals the id written at night.

**Negative regression:** A real 365-day season leaves the field undefined; harvest silently re-selects by current disease pressure and the advertised state-derived authority is dead.

### F02 — High — Published per-acre treatment cost is advisory, not the posted charge

**Evidence:** **source-verified.** `PEST_PROFILES.*.treatmentCostCentsPerAcre` is consumed only inside `pests.ts` (`#pestTreatmentDecision:603`, `#pestLossBand:778`, `#pestSettlementEconomics:423-442`). No spray handler reads it: `spray_field` (`tools/registry/field-work.ts:213-274`) books product/rate terms, and the weed ladder charges `WEED_TOOL_ECONOMICS` (`application-constraints.ts:1428-1438`) via `agronomy.ts#weedCompletionCharges:411-438`. `lot.pestEconomics` (`crop-completion-harvest.ts:1208`) is a report field; it is not a cash posting.

**Exact fix:** Thread `profile.treatmentCostCentsPerAcre` into the spray/weed settlement charge (or reject a caller charge that disagrees), and keep the published band as the single cost authority in `pests.ts#pestSettlementEconomics`.

**Positive regression:** One state-derived treatment of the audited host posts exactly the advertised cents per acre once and `netBenefitCentsPerAcre` reconciles to cash.

**Negative regression:** A completed treatment posts product/rate cost that differs from the advertised band; no caller-supplied efficacy/cost is needed to cause the divergence.

### F07 — Medium — First-match late-blight path shadows both provisional profiles

**Evidence:** **source-verified.** `PEST_PROFILES` insertion order places `potato_late_blight:172-186` before `potato_pvy:192-206` and `potato_blackleg:207-222`; `profileForCropState:287-310` selects the first highest-pressure match and `pestProfileForCrop` passes `includeProvisional: true` but no profile filter. `field-work.ts:490-497` calls it with the three equal components produced by `pestPressureComponents:549-553`, so late blight wins. The prompt treats this shadowing as expected; it is recorded as a limitation, not a source defect.

**Exact fix:** Add a profile-id override to the advisory path so a caller can inspect PVY or blackleg explicitly without changing first-match settlement authority.

**Positive regression:** A scout that names `potato_blackleg` receives its 360-degree-day/14 h wetness card.

**Negative regression:** Both provisional profiles remain invisible to every shipped scouting and alert caller.

### F04 — Medium — Fixed 100,000¢/acre proxy prices alerts and booked economics

**Evidence:** **source-verified.** `PEST_ALERT_CROP_VALUE_CENTS_PER_ACRE = 100_000` (`pests.ts:343`) is passed to `pestTreatmentDecision` in `pestObservationAlerts:389-393` and to `pestSettlementEconomics` in `crop-completion-harvest.ts:1075-1079`. No catalogue or realised lot value is consulted, so the "economic threshold" and the booked preventable loss use a flat proxy instead of the host's value.

**Exact fix:** Pass the catalog `yield_ceiling × base_price` used by `pestEpidemiologyAdvice` (`field-work-advisory.ts:128-136`) into both call sites, or into the lot's settled value factor where available.

**Positive regression:** Two host lots with different realised values price the same pressure differently and the alert threshold matches the settlement threshold.

**Negative regression:** A high-value host and a low-value host price identically at 100,000¢/acre; the advertised threshold comparison is misleading.

### F08 — Medium — No beneficial targets the provisional potato guilds

**Evidence:** **source-verified.** `BENEFICIAL_PROFILES` (`beneficials.ts:24-57`) targets aphid, rootworm and gray leaf spot only; `cropRelevantPestIds('potato')` yields the three potato disease profiles but none intersects those targets, so `beneficialTargetsCrop:304-311` refuses a paid release before charge.

**Exact fix:** Add a provisional potato-disease beneficial target or suppress the release suggestion for potato disease alerts.

**Positive regression:** A targeted release lowers suppression below 1 for a named potato disease.

**Negative regression:** The release tool returns an incompatible-target code before any ledger post.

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
- **Distinct provisional profiles are source-verified.** `potato_pvy:192-206` (10/30 C, 420 DD, 3,800¢, 0.55, 0.30, `provisional: true`) and `potato_blackleg:207-222` (7.2/27 C, 360 DD, 14 h wetness, 3,200¢, 0.50, 0.28, `provisional: true`) resolve as two keys; no single collapsed profile was found.
- **Honest gap label (source-verified + committed-artifact).** `pests.ts:187-191` says grade effects need a dedicated persisted pressure channel and are not claimed; `lat.md/precision-agronomy.md:45` documents exclusion of provisional profiles from settlement. Counting these profiles as settled loss is wrong; reporting the gap is correct.

## Historical note

Predecessor packs under `prompt_results/` are **historical** evidence and cannot establish current status. This rewrite re-derived findings from current source first and then checked the predecessor pack for ids/suggested probes. The only predecessor claim resolved by later source across this batch is the "all five helpers advisory-only" premise: `pestLossBand`, `pestTreatmentDecision`, `projectResistanceTrajectory` and `economicThresholdPressure` now have live production callers. All remaining findings were re-verified against current line numbers; no source, test, catalog, config, `lat.md/`, prompt or golden artifact was modified — only this folder was rewritten.
