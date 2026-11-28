# Stage 3: The advisory-only trap - `fusarium_head_blight` (Fusarium head blight)

## Stage verdict

**Partially functional (prompt premise stale)** Persona/frame (analytical, not a runtime result): fixed seed **1001**, ruleset `standard`, canonical `buildStartingState` opening, horizon **365 days / 1 crop year** (a second year is assessed by source arithmetic only). Runtime **not re-probed**: no dispatcher probe, `bun test`, check chain or live model provider was run. Evidence labels: **source-verified** = direct read of current `src/`; **committed-artifact** = dated `lat.md/`/`CHANGELOG.md` claim, not proof of today's behaviour; **not re-probed** = runtime status. A helper with no live caller is **not** an implemented loop, and runtime success is never inferred from source-only wiring.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| pestDegreeDayPressure / pestDailyGrowth caller-free | pests.ts:543-564 / :682-731 | source-verified | PASS - definition only |
| pestLossBand has live caller | pests.ts#pestSettlementEconomics:423-442; crop-completion.ts:2198,2331 | source-verified | STALE PREMISE - live |
| pestTreatmentDecision has live caller | pests.ts#pestObservationAlerts:352-404; observe-views.ts:2952 | source-verified | STALE PREMISE - live |
| projectResistanceTrajectory live | pests.ts:815-850; agronomy.ts:333-338 | source-verified | STALE PREMISE - live |
| economicThresholdPressure live | pests.ts:642-679; wildlife.ts:332,450 | source-verified | STALE PREMISE - live |

## Complete end-to-end trace

1. **Public tool/action and exact schema.** `scout_field` (`tools/registry/field-work.ts:395`), `spray_field` (`:181`), `release_beneficials` (`:1294`) and the advisory reads in `tools/registry/field-work-advisory.ts#pestEpidemiologyAdvice:107` are registered once in the field-work surface. `TOOL_REGISTRY` (`tools/registry.ts:578`) asserts name uniqueness (`registry.ts:635-644`) and exports closed schemas (`:802-830`). **source-verified**.

2. **Registration and availability.** `providerVisibleTools` (`tools/registry.ts:736-738`), `availableToolsForState` (`:714-733`) and the active `field_work` domain at the canonical opening make scouting and treatment reachable; no hidden caller-forged pressure enters the handler. **source-verified**.

3. **Dispatcher execution.** `invokeTool` (`runner/dispatcher.ts:835`, core `:918`) validates args (`engine/tool-validation.ts:39`) and normalises aliases (`tools/registry-types.ts:325`) before the handler. Runtime success **not re-probed**.

4. **Handler and engine mutation.** Scouting persists observations; the live pressure path is `engine/pests.ts#advancePestPressure:23` called from `agronomy.ts:513` and, for diseases, `pests.ts#diseaseInfectionPressure:504` via `crop-zones.ts:1500`. Harvest persists the outcome in `crop-completion.ts#applyHarvestCompletion` (`:1438`, settlement body `:1942-2349`). Spray work orders are charged through product/rate state, not a caller-supplied efficacy. **source-verified**.

5. **Scheduler/Night caller.** `runTick` (`engine/tick.ts:80`) executes the agronomy and crop-zone passes; `agronomy.ts:1471-1473` persists `infectionPressure`/`leafWetnessHours` on the stand for harvest settlement. **source-verified**.

6. **Persisted state and invariants.** `assertStateInvariants` (`engine/state/invariants.ts:106`) and `scoreFarmRun` (`engine/scoring.ts:968`) protect cash/ledger/inventory; pest-specific economics are persisted as advisory `lot.pestEconomics` (`crop-completion.ts:2331`). **source-verified**.

7. **Observation and alert.** `pests.ts#pestObservationAlerts:352-404` is published in the observation tail (`engine/observe-views.ts:2952`) with `enablingTool = spray_field`; the scout card comes from `field-work-advisory.ts:107-180`. **source-verified**.

8. **Ledger and NAV settlement.** Treatment cash is posted by work-order settlement from state-derived product/rate (`tools/registry/field-work.ts:181`); lot value flows through `settledValueFactor` (`crop-completion.ts:2160-2171`) and `computeNav` (`scoring.ts:757`). The profile treatment cost is advisory only (V-02). **source-verified**.

9. **Exact source symbols.** `pests.ts#PEST_PROFILES:98-254`, `#profileForCropState:264`, `#advancePestPressure:23`, `#diseaseInfectionPressure:504`, `#pestLossBand:755`, `#pestSettlementEconomics:423`, `#pestObservationAlerts:352`, `#economicThresholdPressure:642`, `#projectResistanceTrajectory:815`; `agronomy.ts#pestPressureComponents:494`, `#fieldPestQuality:558`, `#fieldMoaResistance:315-405`; `crop-zones.ts:1473-1510`; `crop-completion.ts:1942-2349`; `application-constraints.ts#resistanceFactorAfterSpray:1527`; `beneficials.ts#cropRelevantBeneficialSuppression:320`; `wildlife.ts#wildlifeFieldFactor:430`. **source-verified**.

10. **Evidence class.** All source rows above are **source-verified**; design intent in `lat.md/precision-agronomy.md#Precision agronomy#Pest pressure` is **committed-artifact**. No runtime outcome is claimed.

## Stage-specific analysis

Current source gives production callers to four of the five named helpers. This audit counts those callers as live but does not credit `pestEconomics` as a lot price (V-05). No runtime probe was run.

## Runtime probe

**Not re-probed.** No dispatcher call, `bun test`, check chain or live model provider was run; any PASS above is source-verified wiring or arithmetic only.

## Related findings

- **V-01 (High)** Advisory premise stale
- **V-03 (Low)** Dead degree-day helpers
