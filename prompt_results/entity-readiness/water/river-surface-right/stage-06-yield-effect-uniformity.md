# Stage 6 - Yield effect and uniformity

**Stage question:** Does the live `soil.ts#waterStress` (not the advisory `yield.ts#waterStressFactor`) reach yield, and do pivot uniformity, inspection, variable-rate and sensor advice behave as claimed?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| `soil.ts#waterStress` is the live stress path | `src/farmbench/engine/soil.ts#waterStress` (667-675); callers `agronomy.ts` (1903), `automation.ts` (550), `observability.ts` (914) | source-verified | confirmed |
| `yield.ts#waterStressFactor` has no production caller (advisory only) | `src/farmbench/engine/yield.ts#waterStressFactor`; only `public/engine*.ts` exports and an advisory label in `observe-alerts.ts` (1506-1510) | source-verified | confirmed |
| Irrigation raises soil water, which lowers `waterStress` | `water-rights.ts#applyIrrigateCompletion`; `soil.ts#waterStress` | source-verified | confirmed |
| Pivot uniformity: ≥85% → 1, else max(0.5, 0.55 + pct/200), clogged below 70 | `water-rights.ts#pivotUniformityFactor` (907-925) | source-verified | confirmed |
| Pivot inspection and service paths are exposed | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` (`inspect_pivot`, 539); `water-operations.ts#servicePivot` | source-verified | confirmed |
| Variable-rate irrigation is bounded and applied in settlement | `src/farmbench/engine/variable-irrigation.ts#setVariableIrrigation`, `#variableIrrigationFactor` | source-verified | confirmed |
| Sensor advice is noisy and never publishes hidden moisture | `src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice`; tool `schedule_irrigation` (`crop-animal-expansion.ts:311`) | source-verified | confirmed |
| Setback efficacy scales delivered depth at settlement | `water-rights.ts#applyIrrigateCompletion` (deliveryFactor = stageWeight × uniformityFactor × setback.efficacyFactor) | source-verified | confirmed |

## Trace

Irrigation completion → soil water up → agronomy `waterStress` down → crop quality/yield up. Pivot uniformity scales delivered depth; VRI scales per zone; sensor advice is a bounded seeded estimate.

## Gaps

- None source-verified.
