# Stage 7 — Profit and repeatability

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All named tools resolve to exactly one registry entry with matching actions/aliases. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Phase locks, domain prerequisites, capacity and inventory/cash gates let a correct agent arrive without hidden state. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | Dispatcher validation/normalization routes to the real handler; work orders bind resources or queue with an activation path. | src/farmbench/runner/dispatcher.ts#invokeTool | source-verified | Pass |
| Effective | Yield/grade effects wired, but cost measurement is defective (F22-01) and no persona margin was measured. | src/farmbench/engine/crop-plan.ts#cropPlanLedgerVariance | source-verified | Partial |
| Observable / recoverable | Observations, status reads, deadlines and enabling tools disclose prerequisites; rejections are specific and non-destructive. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Cash/inventory post once; invariants validate state at commit and across the next tick. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second cycle structurally available; persona economics not verifiable (committed-artifact). | README.md / docs/reference/scripted-year-baseline.json | committed-artifact | Not verifiable |

## Complete trace

- **Public tool/action + schema** — Budget, amendment, cover, harvest and sale tools all resolve once.
- **Registration and availability predicate** — A second cover cycle is reachable through the same public tools.
- **Handler** — Night/harvest settlement consumes persisted cover/amendment/nutrient state.
- **Engine mutation / Night caller** — `runScheduler` and Night passes run each tick.
- **Persisted state and invariants** — Invariants validated at commit; multi-year amendment persistence not runtime-probed.
- **Observation/alert** — `get_field_budget` shows advisory budget plus variance.
- **Ledger/NAV settlement** — Ledger/NAV posted once.
- **Exact source symbol / evidence class** — engine/scheduler/index.ts#runScheduler, engine/crop-plan.ts#cropPlanLedgerVariance — source-verified

## Stage verdict

Partially functional: production loop wired, but cost-variance defect prevents a reliable margin read and no runtime economics were probed.

## Findings touching this stage

- **F22-01 (Medium)** corrupts the realized-cost basis of the plan variance.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/soil.ts#coverFractionForField`, `src/farmbench/engine/soil.ts#nitrateLeachingKgHa`, `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop`. Historical stage analysis above is retained; no runtime probe was run.
