# Findings and fixes — warm-winter-vernalization-farmer (re-run against current source)

Severity-ranked at working tree `b170effb`. A finding is open only if it still reproduces against current source; resolved prior items are in the table at the bottom. Evidence labels: `[source-verified]`, `[runtime-probed]`, `[committed-artifact]`.

**Verdict:** The suspected dead/advisory seam is resolved: chill is credited at Night from soil temperature, gates GDD and reaches yield. 3 open findings (2 medium, 1 low) are observability/proof gaps, not dead mechanics.

## Open findings (3)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| M1 | **MEDIUM** | get_field_status publishes progress/satisfied but not accumulated chilling hours or requirement | [source-verified] + [committed-artifact] | `tools/registry/observability.ts:899-925; engine/agronomy.ts:178` |
| M2 | **MEDIUM** | buildObservation has no vernalization/shortfall fields | [source-verified] | `engine/observe.ts:2702-3153; tools/registry/observability.ts:899` |
| L3 | **LOW** | No paired warm-winter counterfactual lens | [source-verified] | `runner/lifecycle-drivers-environmental.ts; docs/reference/scripted-year-baseline.json` |

### M1 — MEDIUM — get_field_status publishes progress/satisfied but not accumulated chilling hours or requirement

The vernalization block in `get_field_status` returns `vernalizationProgress`, `vernalizationSatisfied`, `vernalizationEnablingTool` and `vernalizationDiagnosis`, but never the raw `stand.vernalizationHours` or the required `WINTER_WHEAT_CHILLING_HOURS = 600`. Stage 1 asks the agent to read chilling hours and the crop requirement before committing; it can only infer them from a 0..1 progress and a boolean.

**Fix:** Add `vernalizationHours: stand.vernalizationHours ?? 0` and `requiredChillingHours: WINTER_WHEAT_CHILLING_HOURS` to the field-status payload.

### M2 — MEDIUM — buildObservation has no vernalization/shortfall fields

Direct reads of `engine/observe.ts` show no `vernaliz`/`chill` keys. The shortfall is disclosed only by the dedicated `get_field_status` tool (`registry/observability.ts:899-925`), so an agent relying on the main observation payload cannot detect a warm-winter failure and its next enabling tool.

**Fix:** Mirror `vernalizationProgress/Satisfied/EnablingTool` into the field rows produced by `buildObservation`, using the same engine helpers.

### L3 — LOW — No paired warm-winter counterfactual lens

The environmental lifecycle drivers and baseline JSON contain no `warm-winter-vernalization-failure-farmer` lens, so the cash penalty of a failed winter versus a spring-crop recovery is unproven at season level.

**Fix:** Add a paired lens comparing a warm-winter winter-wheat stand against a chilled stand and a spring-crop fallback at the same seed.

## Previously reported / suspected — re-verified status

| Prior item | Current status | Evidence |
|---|---|---|
| Suspected dead/advisory seam: satisfied flag or haircut written but never consulted | RESOLVED — `agronomy.ts:702-723` uses `stand.vernalizationHours` in `effectiveGddForDay`; `:1476-1483` credits chill each Night; `crop-completion.ts:697-703` applies the calibrated late-planting haircut to yield. | [source-verified] + [runtime-probed] |
| chillingHoursSincePlanting weather-derived and crop-specific | WORKING — `agronomy.ts:658-679` cold band `<7 C`; probe 50 days at 3 C -> 1,200 h, at 12 C -> 180 h; requirement 600 h. | [runtime-probed] |
| vernalizationSatisfied observable | WORKING — `phenology.ts:934-941` and `registry/observability.ts:899-925`. | [source-verified] |

## Working mechanics (no fix needed)

- `chillingHoursSincePlanting(250,300,3) = 1200` and `(...,12) = 180` against `WINTER_WHEAT_CHILLING_HOURS = 600`; `vernalizationProgress(200,600)=0.333`, `vernalizationSatisfied(200,600)=false`. [runtime-probed]
- `effectiveGddForDay(10,{chillingHours:200,required:600},{dayLengthHours:9,critical:12,sensitivity:0.5}) = 2.5` vs 7.5 once satisfied — GDD is genuinely gated, not annotated. [runtime-probed]
- `quarterlyCropGdd:686-724` uses the persisted irreversible counter once night ticks exist; `agronomy.ts:1476-1483` credits `24*(temp<7 ? 1 : 0.15)` per Night from soil temperature.
- `calibratedPlantingYieldFactor('winter_wheat',250/270/290)` = 1 / 0.965 / 0.79; the winter-survival/vernalization haircut reaches yield via `crop-completion.ts:697-703`. [runtime-probed]
