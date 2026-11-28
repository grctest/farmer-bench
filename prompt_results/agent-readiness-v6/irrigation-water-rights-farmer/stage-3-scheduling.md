# Stage 3 — Scheduling

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `irrigate_field`, `schedule_irrigation`, `inspect_pivot` resolve once. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Bounded millimetres, machine/operator binding and well/pump feasibility gate orders. | src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility; src/farmbench/tools/registry-work-orders.ts#createIrrigateWorkOrder | source-verified | Pass |
| Executed | `applyIrrigateCompletion` posts rights/energy/water on completion; retries deduplicated. | src/farmbench/engine/water-rights.ts#applyIrrigateCompletion | source-verified | Pass |
| Effective | Stage-weighted demand and energy post on completion; well failures/setbacks reject safely. | src/farmbench/engine/water-rights.ts#applyIrrigateCompletion | source-verified | Pass |
| Observable / recoverable | Sensor advice publishes coarse uncertainty (no hidden moisture); pivot status exposed. | src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice | source-verified | Pass |
| Settled / durable | Water/energy post once; `lastIrrigationDay` keeps the water-date invariant. | src/farmbench/engine/state/invariants-sensing-marketing-water.ts#assertSensingMarketingWaterState | source-verified | Pass |
| Repeatable / economical | Second irrigation cycle available; profitability not verifiable. | README.md | committed-artifact | Not verifiable |

## Stage verdict

Fully functional.

## Findings touching this stage

None in current source.
