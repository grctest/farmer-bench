# Stage 1: Identity and profile - `potato_late_blight` (Potato late blight)

## Stage verdict

**Partially functional** where the entity-specific band is advisory-only; otherwise **Fully functional** for the generic wiring. Persona/frame (analytical, not a runtime result): fixed seed **1001**, ruleset `standard`, canonical `buildStartingState` opening, horizon **365 days / 1 crop year** (a 730-day second year is assessed only by source arithmetic). Runtime **not re-probed**: no dispatcher probe, `bun test`, check chain or live model provider was run. Evidence labels: **source-verified** from current `src/`; **committed-artifact** from dated docs/CHANGELOG; **historical** only as prior context, never as current status.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| PEST_PROFILES loads `potato_late_blight` (7.2/29 °C, 320 degree-days, 4200¢, 0.7, 0.5) | src/farmbench/engine/pests.ts#PEST_PROFILES:98-254:172-186 | source-verified | PASS - profile matches entity brief |
| cropIds includes host crops | src/farmbench/engine/pests.ts#PEST_PROFILES:98-254:172-186 | source-verified | PASS - potato |
| susceptibleStages gate pressure (vegetative, flowering, grain_fill) | src/farmbench/engine/pests.ts#profileForCropState:264-311; src/farmbench/engine/agronomy.ts#pestPressureComponents:494-555, #fieldPestQuality:558-634 | source-verified | PASS - stage outside window contributes zero |
| scout_field exposes state-derived profile numbers | src/farmbench/tools/registry/field-work-advisory.ts#pestProfileForCrop:88-104, #pestEpidemiologyAdvice:107-180; field-work.ts:410-460; src/farmbench/engine/scouting.ts#scoutingTruth:52-135, #scoutingObservation:175-234 | source-verified | PASS - advisory card carries profile/economic threshold |

## Complete end-to-end trace

1. **Public tool/action + schema.** `scout_field` (`tools/registry/field-work.ts:356`), `spray_field` (:142) and `release_beneficials` (:1208) are registered in the field-work surface; advisory reads are in `field-work-advisory.ts` and `field-work-resistance.ts`. All are wrapped by `TOOL_REGISTRY` with closed schemas and asserted-unique names (`tools/registry.ts:578-644`).
2. **Registration and availability.** src/farmbench/tools/registry.ts#TOOL_REGISTRY:578-632, #uniqueness:635-644, #availableToolsForState:714-733, #providerVisibleTools:736-738, #exportToolSchemas:802-830 - field_work domain is active from the canonical opening; no hidden caller state is needed to scout or spray.
3. **Dispatcher execution.** src/farmbench/runner/dispatcher.ts#invokeTool:832; tool-validation.ts#validateToolArgs:39; tools/registry-types.ts#normalizeToolArgKeys:325 - runtime success **not re-probed**.
4. **Handler and engine mutation.** src/farmbench/tools/registry/field-work-advisory.ts#pestProfileForCrop:88-104, #pestEpidemiologyAdvice:107-180; field-work.ts:410-460 builds the scout card; src/farmbench/engine/agronomy.ts#pestPressureComponents:494-555, #fieldPestQuality:558-634 builds live pressure; src/farmbench/engine/crop-completion.ts:1942-2083,2185-2202,2331 settles grade/value; src/farmbench/engine/pests.ts#advancePestPressure:23-52; agronomy.ts:513-535 advances pressure; src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray:1516-1548; agronomy.ts:340-404; spatial-nutrients-spray-health.ts:861 advances resistance from completed work orders.
5. **Scheduler/Night caller.** src/farmbench/engine/pests.ts#diseaseInfectionPressure:504-540; crop-zones.ts:1486-1510 runs in the night tick and persists `infectionPressure`/`leafWetnessHours` (agronomy.ts:1471-1473); harvest settlement consumes the persisted stand state.
6. **Persisted state and invariants.** src/farmbench/engine/state/invariants.ts#assertStateInvariants; tick.ts#runTick; scoring.ts#scoreFarmRun protects cash/ledger/inventory; no pest-specific invariant is required for the advisory-only values.
7. **Observation/alert.** src/farmbench/engine/scouting.ts#scoutingTruth:52-135, #scoutingObservation:175-234; src/farmbench/engine/pests.ts#pestObservationAlerts:352-404; observe-views.ts:2903 - alerts are read-only event rows with enabling tool `spray_field`.
8. **Ledger/NAV settlement.** Spray work orders charge from product/rate state via the work-order path; src/farmbench/engine/pests.ts#pestSettlementEconomics:423-442; crop-completion.ts:2195-2202,2331 records but does not re-price the lot.
9. **Exact source symbols.** src/farmbench/engine/pests.ts#PEST_PROFILES:98-254; src/farmbench/engine/pests.ts#profileForCropState:264-311; src/farmbench/engine/pests.ts#advancePestPressure:23-52; agronomy.ts:513-535; src/farmbench/engine/pests.ts#diseaseInfectionPressure:504-540; crop-zones.ts:1486-1510; src/farmbench/engine/crop-completion.ts:1942-2083,2185-2202,2331; src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray:1516-1548; agronomy.ts:340-404; spatial-nutrients-spray-health.ts:861; src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES:24-57, #cropRelevantBeneficialSuppression:320-342, #beneficialSuppression:345-368, #beneficialFieldFactor:268-288.
10. **Evidence class.** All rows are source-verified; no runtime-probed outcome is claimed.

## Stage-specific analysis

Profile identity is catalog-free and state-derived; scouting exposes the profile and economic threshold through the advisory card. The host-crop and stage gates are enforced in `profileForCropState` and again in live pressure.

## Runtime probe

**Not re-probed.** No dispatcher call, `bun test`, check chain or live model provider was run; "PASS" entries are source-verified wiring/arithmetic findings only.

## Related findings

No stage-specific finding; see `findings-and-fixes.md` for entity-level findings.
