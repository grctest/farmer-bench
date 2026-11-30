# Stage 3 — Scheduling

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All named tools resolve to exactly one registry entry with matching actions/aliases. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Phase locks, domain prerequisites, capacity and inventory/cash gates let a correct agent arrive without hidden state. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | Dispatcher validation/normalization routes to the real handler; work orders bind resources or queue with an activation path. | src/farmbench/runner/dispatcher.ts#invokeTool | source-verified | Pass |
| Effective | Bounded mm and machine/operator binding; sensor advice noisy; stage-weighted demand and energy post on completion; retries cannot double-count. | src/farmbench/engine/water-rights.ts#applyIrrigateCompletion; src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice | source-verified | Pass |
| Observable / recoverable | Observations, status reads, deadlines and enabling tools disclose prerequisites; rejections are specific and non-destructive. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Cash/inventory post once; invariants validate state at commit and across the next tick. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second cycle structurally available; persona economics not verifiable (committed-artifact). | README.md / docs/reference/scripted-year-baseline.json | committed-artifact | Not verifiable |

## Complete trace

- **Public tool/action + schema** — `irrigate_field` (M/A/E), `schedule_irrigation` (M/A/E), `inspect_pivot` (*).
- **Registration and availability predicate** — Work orders bind machine/operator or queue with activation.
- **Handler** — `createIrrigateWorkOrder` produces activatable orders; completion applies soil water and energy.
- **Engine mutation / Night caller** — Scheduler completion settles work orders.
- **Persisted state and invariants** — Water/energy postings balanced; invariants at commit.
- **Observation/alert** — Well/pump failures and setbacks reject safely with enabling tools.
- **Ledger/NAV settlement** — Energy/water rights charged once.
- **Exact source symbol / evidence class** — tools/registry-work-orders.ts#createIrrigateWorkOrder, engine/water-rights.ts#applyIrrigateCompletion — source-verified

## Stage verdict

Fully functional.

## Findings touching this stage

None reproduce in current source.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/water-rights.ts#boundedFieldSetback`, `src/farmbench/engine/water-operations.ts#frostHarvestGateForField`, `src/farmbench/engine/water-rights.ts#withFieldSetbacks`. Historical stage analysis above is retained; no runtime probe was run.
