# Verification record - Fusarium head blight (`fusarium_head_blight`)

Persona/frame (analytical, not a runtime result): fixed seed **1001**, ruleset `standard`, canonical `buildStartingState` opening, horizon **365 days / 1 crop year** (a 730-day second year is assessed only by source arithmetic). Runtime **not re-probed**: no dispatcher probe, `bun test`, check chain or live model provider was run. Evidence labels: **source-verified** from current `src/`; **committed-artifact** from dated docs/CHANGELOG; **historical** only as prior context, never as current status.

## Symbols checked by direct read

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| PEST_PROFILES / profileForCropState | src/farmbench/engine/pests.ts#PEST_PROFILES:98-254; src/farmbench/engine/pests.ts#profileForCropState:264-311 | source-verified | read in full |
| degree-day / wetness / infection math | src/farmbench/engine/pests.ts#pestDegreeDaysForDay:445-467; src/farmbench/engine/pests.ts#leafWetnessHours:473-498; src/farmbench/engine/pests.ts#diseaseInfectionPressure:504-540; crop-zones.ts:1486-1510 | source-verified | read in full |
| advisory helpers and their callers | src/farmbench/engine/pests.ts#pestDegreeDayPressure:543-564; src/farmbench/engine/pests.ts#pestDailyGrowth:682-731; src/farmbench/engine/pests.ts#pestLossBand:755-807; src/farmbench/engine/pests.ts#pestTreatmentDecision:583-639; src/farmbench/engine/pests.ts#projectResistanceTrajectory:815-850; agronomy.ts:333-338; src/farmbench/tools/registry/field-work-advisory.ts#pestProfileForCrop:88-104, #pestEpidemiologyAdvice:107-180; field-work.ts:410-460 | source-verified | caller grep + read |
| live settlement | src/farmbench/engine/pests.ts#advancePestPressure:23-52; agronomy.ts:513-535; src/farmbench/engine/crop-completion.ts:1942-2083,2185-2202,2331; src/farmbench/engine/pests.ts#pestSettlementEconomics:423-442; crop-completion.ts:2195-2202,2331 | source-verified | read/grep |
| resistance, beneficials, wildlife, weed tools | src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray:1516-1548; agronomy.ts:340-404; spatial-nutrients-spray-health.ts:861; src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES:24-57, #cropRelevantBeneficialSuppression:320-342, #beneficialSuppression:345-368, #beneficialFieldFactor:268-288; src/farmbench/engine/wildlife.ts#wildlifeFieldFactor:430-462; src/farmbench/engine/application-constraints.ts#weedToolDecision:733, #WEED_TOOL_ECONOMICS:1428-1458; crop-operations.ts:1284; field-work.ts:585 | source-verified | read/grep |
| tool registry and plumbing | src/farmbench/tools/registry/field-work.ts#spray_field:142; #scout_field:356; #release_beneficials:1208; src/farmbench/tools/registry.ts#TOOL_REGISTRY:578-632, #uniqueness:635-644, #availableToolsForState:714-733, #providerVisibleTools:736-738, #exportToolSchemas:802-830; src/farmbench/runner/dispatcher.ts#invokeTool:832; tool-validation.ts#validateToolArgs:39; tools/registry-types.ts#normalizeToolArgKeys:325 | source-verified | read |
| invariants / tick / scoring | src/farmbench/engine/state/invariants.ts#assertStateInvariants; tick.ts#runTick; scoring.ts#scoreFarmRun | source-verified | grep |
| CHANGELOG corroboration | CHANGELOG.md:5 (committed-artifact: profile-authoritative pest settlement and alerts) | committed-artifact | read; not used as source authority |

## Non-claims

- No `bun test`, full check chain, dispatcher probe or live model provider was run; all results are source-verified or committed-artifact.
- No claim is made that a dispatcher path succeeds, that a fixed-seed run is profitable, or that a helper is dead when a live caller was found.
- Committed artifacts and prior audit folders are dated evidence only and were not used to establish current status.
- No source, test, config, catalog, golden artifact, `lat.md/` file or other audit folder was modified.
