# Findings and fixes — warm-winter-vernalization-farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` on 2026-11-30; the existing result folder was read for historical leads only. Evidence labels: **source-verified** (direct current-source reads), **committed-artifact** (checked-in runner/lens/baseline config). No live model provider, no full test suite and no `bun test` were run this pass; source-verified and committed-artifact claims only. Prior runtime probes were not repeated.

## Still open (3)

### Medium — get_field_status omits accumulated hours and requirement [source-verified]
The vernalization block returns progress/satisfied/enablingTool/diagnosis but not stand.vernalizationHours or WINTER_WHEAT_CHILLING_HOURS (:233), so the agent can only infer the cold shortfall from a 0..1 progress and a boolean.

**Fix:** Add vernalizationHours and requiredChillingHours to the field-status payload from the persisted stand and WINTER_WHEAT_CHILLING_HOURS.

**Positive regression:** A warm-winter field shows fewer accumulated hours than the 600 h requirement.

**Negative regression:** A chilled field shows the requirement met; a forged label cannot set the hours.

### Medium — buildObservation has no vernalization/shortfall fields [source-verified]
observe.ts#buildObservation has no vernaliz/chill keys, so an agent relying on the main observation cannot detect a warm-winter failure or its next enabling tool; only the dedicated field-status tool discloses it.

**Fix:** Mirror vernalizationProgress/Satisfied/EnablingTool into buildObservation field rows using the same engine helpers.

**Positive regression:** The main readout shows the shortfall on a warm-winter field.

**Negative regression:** A satisfied stand shows no shortfall alert; no duplicate state is written.

### Low — No paired warm-winter counterfactual lens [source-verified]
No warm-winter-vernalization-failure-farmer lens exists in the runner drivers/baseline artifact, so the cash penalty of a failed winter versus recovery is unproven.

**Fix:** Add a paired cropLens comparing warm-winter vs chilled stands and a spring-crop fallback at the same seed.

**Positive regression:** The chilled arm joints/heads and earns more than the warm-winter arm.

**Negative regression:** The warm-winter arm settles one loss; lens id drift fails loudly.

## Resolved since the prior audit

- **Suspected dead/advisory seam (satisfaction flag/haircut never consulted) — RESOLVED.** agronomy.ts#chillingHoursSincePlanting (:733) feeds effectiveGddForDay; phenology.ts#vernalizationSatisfied (:976) gates stageForStandGdd (:563); crop-completion.ts applies CALIBRATED_PLANTING_WINDOWS (:326) haircut to yield. **[source-verified]**

## Evidence chain / working mechanics (not findings)

- agronomy.ts#chillingHoursSincePlanting (:733), #WINTER_WHEAT_CHILLING_HOURS=600 (:233) **[source-verified]**
- phenology.ts#vernalizationProgress (:954), #vernalizationSatisfied (:976), #VERNALIZATION_REQUIRED_CHILLING_HOURS (:134), #stageForStandGdd (:563), #solarGddModifier (:1061) **[source-verified]**
- timing-curves.ts#CALIBRATED_PLANTING_WINDOWS (:326); crop-completion.ts haircut caller; tools/registry/observability.ts **[source-verified]**
- observe.ts#buildObservation **[source-verified]**

