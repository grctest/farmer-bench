# Stage 7 — Profit and repeatability

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | Budget, amendment, cover, harvest and sale tools all resolve once. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | A second cover cycle is reachable through the same public tools. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | Night/harvest settlement consumes persisted cover/amendment/nutrient state. | src/farmbench/engine/scheduler/index.ts#runScheduler | source-verified | Pass |
| Effective | Cost measurement is defective (F22-01); yield/grade effects are wired but no persona margin was measured. | src/farmbench/engine/crop-plan.ts#cropPlanLedgerVariance | source-verified | Partial |
| Observable / recoverable | `get_field_budget` shows advisory budget plus variance; enabling tools published. | src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries | source-verified | Pass |
| Settled / durable | Invariants validated at commit; multi-year amendment persistence not runtime-probed. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | No fixed-seed run executed; committed baseline unprofitable on seeds 1–3; persona economics unproven. | docs/reference/scripted-year-baseline.json | committed-artifact | Not verifiable |

## Stage verdict

Partially functional: the production loop is wired, but the cost-variance measurement defect prevents a reliable margin read and no runtime economics were probed.

## Findings touching this stage

- **F22-01 (Medium)** corrupts the realized-cost basis of the plan variance.

See [findings-and-fixes.md](findings-and-fixes.md).
