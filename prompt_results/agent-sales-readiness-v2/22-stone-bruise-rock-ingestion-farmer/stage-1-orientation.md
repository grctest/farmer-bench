# Stage 1 — Orientation

The agent needs stone load, rock-risk zones and machine condition before fieldwork. **Partly works:** stone load is now a first-class observation field, but there is no risk band, no trap state and no alert or opportunity, so the agent cannot translate the raw number into a decision.

## What works

- `FieldObservation.stoneLoad?` (`src/farmbench/engine/observe.ts:142`) is populated from `field.stoneLoad` at `src/farmbench/engine/observe-views.ts:1174`; the opening field's stone load is seeded from texture at `src/farmbench/engine/scenario.ts:442-445`.
- `get_field_status` exposes the field observation (`[[lat.md/tool-catalog#Observation and memory]]`), and `get_machinery_status` reports machine condition, `outOfService`, `grounded` and `readyTick` (`src/farmbench/tools/registry/machinery.ts:244-256`).
- `stoneDamageProbability` and `STONE_SENSITIVE_CROPS` are published from `src/farmbench/engine/soil-grading.ts:172-188`, so the mapping from a load of 0–3 to a damage roll is discoverable in source. [[lat.md/enterprise-economics#Varieties and soil grading]]

## What is broken or missing for an AI agent

- **F-06:** no `stoneRiskBand`, `stoneDockagePct`, `rockTrapEngaged` or machine-condition view is attached to the field observation; `observe-alerts.ts` and `profit-opportunities.ts` contain no stone/rock entry. The agent sees a number with no stated consequence or enabling tool.
- `get_machinery_status` does not publish `machine.rockTrap` (F-02), so the mitigation state is invisible even if it existed.
- No "rock-risk zone" concept exists in `FieldObservation` (the `locationM`/zone fields describe spatial truth, not stone); a zoned field's per-zone stone load is not surfaced.

## How to fix

1. Add `stoneDockagePct = stoneBruiseDockagePct(stoneLoad)`, `stoneRiskBand` and `rockTrapEngaged` to `FieldObservation` and `get_machinery_status`.
2. Add a `stoneAlerts()` source with `enablingTool:'start_work_order'` and a `stoneOpportunity()` carrying `operation:'stone_pick'` and `configure_machine`.
3. Publish per-zone stone load under the realism ruleset if the zone path commits it. [[lat.md/tools#Observations]]

## Evidence

`src/farmbench/engine/observe.ts:142`; `src/farmbench/engine/observe-views.ts:1174`; `src/farmbench/engine/scenario.ts:442-445`; `src/farmbench/engine/soil-grading.ts:172-188`; `src/farmbench/tools/registry/machinery.ts:244-256`. [[lat.md/tool-catalog#Observation and memory]] Probe unavailable (shared-mount EIO), see folder README.
