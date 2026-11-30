# Stage 2 — Rights

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All named tools resolve to exactly one registry entry with matching actions/aliases. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Phase locks, domain prerequisites, capacity and inventory/cash gates let a correct agent arrive without hidden state. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | Dispatcher validation/normalization routes to the real handler; work orders bind resources or queue with an activation path. | src/farmbench/runner/dispatcher.ts#invokeTool | source-verified | Pass |
| Effective | Handler-computed purchase price from catalog source limits/flow and acres, annual cap and reliable-flow math; cash/land/NAV posted. | src/farmbench/engine/water-rights.ts#acquireWaterRight / #checkIrrigationFeasibility | source-verified | Pass |
| Observable / recoverable | Observations, status reads, deadlines and enabling tools disclose prerequisites; rejections are specific and non-destructive. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Cash/inventory post once; invariants validate state at commit and across the next tick. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second cycle structurally available; persona economics not verifiable (committed-artifact). | README.md / docs/reference/scripted-year-baseline.json | committed-artifact | Not verifiable |

## Complete trace

- **Public tool/action + schema** — `buy_water_right` (M/A/E) with `fieldId`, `sourceId`, acres, years, capacity acknowledgement; `test_well`.
- **Registration and availability predicate** — Water registry; catalog source and annual-cap prerequisites.
- **Handler** — Handler computes price from catalog limits; `checkIrrigationFeasibility` gates regressive wells.
- **Engine mutation / Night caller** — Right/well state mutated synchronously.
- **Persisted state and invariants** — Right/well state validated at commit.
- **Observation/alert** — `get_water_status` exposes rights and flow.
- **Ledger/NAV settlement** — Cash/land posting and NAV once.
- **Exact source symbol / evidence class** — registry/water.ts#waterToolEntries, engine/water-rights.ts#acquireWaterRight — source-verified

## Stage verdict

Fully functional (not an `acquireWaterRight` public tool — that is the engine helper).

## Findings touching this stage

None reproduce in current source.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/water-rights.ts#boundedFieldSetback`, `src/farmbench/engine/water-operations.ts#frostHarvestGateForField`, `src/farmbench/engine/water-rights.ts#withFieldSetbacks`. Historical stage analysis above is retained; no runtime probe was run.
