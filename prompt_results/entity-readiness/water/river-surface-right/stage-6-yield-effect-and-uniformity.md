# Stage 6 — Yield effect and uniformity

Verdict: **Fully functional** for the live water→yield path; advisory helpers correctly labelled. **source-verified**.

## Persona

Seed `7`, ruleset `standard`, pivot farm with a weather-driven crop stand, 365-day horizon. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Class | Verdict |
|---|---|---|---|
| `yield.ts#waterStressFactor` advisory, no production caller | `yield.ts:96`, grep across `src/farmbench` | source-verified | pass (WATER-F resolved) |
| live `soil.ts#waterStress` reaches yield/automation | `soil.ts:673`; `agronomy.ts:1949`; `automation.ts:599` | source-verified | pass |
| live ET-deficit water stress in yield | `yield.ts#WATER_STRESS_KY/#etDeficitYieldFactor:312`; `agronomy.ts:246-252` | source-verified | pass |
| `pivotUniformityFactor` ≥85→1 else `max(0.5,0.55+pct/200)` | `water-rights.ts#pivotUniformityFactor:987-1005` | source-verified | pass |
| `walkPivotInspection` + `inspect_pivot` | `water-rights.ts:1008-1028`; `tools/registry/field-work.ts` | source-verified | pass |
| `setVariableIrrigation`/`variableIrrigationFactor` settle in irrigation | `variable-irrigation.ts:79,136`; `water-rights.ts:1890-1904` | source-verified | pass |
| `sensorIrrigationAdvice` → `schedule_irrigation`, noisy hidden moisture | `sensor-irrigation.ts:239`; `crop-animal-expansion.ts:294-343` | source-verified | pass |
| clogged/out-of-uniformity pivot costs yield | `water-rights.ts:1870-1875,1994-2012` + `deliveryFactor:1888-1889` | source-verified | pass |

## Complete trace

- **Exposed.** `inspect_pivot`, `schedule_irrigation`, `set_variable_irrigation`, `apply_imagery_prescription` and `manage_water_ops action:pivot` are registered (`tool-catalog.md`, `crop-animal-expansion.ts`, `water-operations.ts`).
- **Reachable.** All are phase-gated `M/A/E` with no hidden prerequisite; `schedule_irrigation` refuses an energy site and calls the shared order gate (`crop-animal-expansion.ts:309-332`).
- **Executed.** `applyIrrigateCompletion` resolves stage/uniformity from persisted field state first, caller values only fill gaps (`resolveIrrigationAuthority`, `water-rights.ts:1686-1696`), then applies `stageWeight × uniformityFactor × setback.efficacyFactor × variableIrrigationFactor` to the delivered soil water (`:1857-1904`).
- **Effective.** A clogged pivot (uniformity <85%, factor down to 0.5) reduces `effectiveMm` and therefore the soil water that drives `soil.ts#waterStress` → `yield.ts#etDeficitYieldFactor` → biological yield. A `PIVOT_UNIFORMITY` notice discloses the missed share (`:1994-2012`). `servicePivot` raises uniformity by `PIVOT_SERVICE_GAIN = 8` at 6,000¢ (`water-operations.ts:61-72,662`).
- **Observable and recoverable.** `fieldDecisionProjection` publishes `pivotUniformityPct`, `pivotUniformityFactor`, `pivotClogged` (`observe-alerts.ts:3873-3875`); `get_field_status` publishes the advisory explain block. The enabling action for a clogged pivot is `manage_water_ops action:pivot` / `inspect_pivot`.
- **Settled and durable.** Yield effects persist through the stand's cumulative quality product (`lat.md/crops.md#Yield and harvest`); the irrigation event records pumped volume separately from effective depth.
- **Repeatable and economical.** Same field/stage/uniformity reproduces the same factor; idempotent event ids.

## Exact source symbols

`engine/water-rights.ts#pivotUniformityFactor/#walkPivotInspection/#resolveIrrigationAuthority/#applyIrrigateCompletion` · `engine/variable-irrigation.ts#setVariableIrrigation/#variableIrrigationFactor` · `engine/sensor-irrigation.ts#sensorIrrigationAdvice` · `engine/soil.ts#waterStress` · `engine/yield.ts#etDeficitYieldFactor/#waterStressFactor` · `tools/registry/crop-animal-expansion.ts#schedule_irrigation`.

## Gaps

None stage-specific. `frostHarvestGateForField`'s lack of a caller is RS-06 (documentation drift, peripheral).
