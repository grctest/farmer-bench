# Stage 7 — Profit

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All water, frost, precision and sale tools resolve once. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | A second irrigation cycle is reachable through public tools. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | Night frost/water passes and irrigation completion run from live callers. | src/farmbench/engine/labor-system.ts | source-verified | Pass |
| Effective | Rights/pumping/service/winterisation costs are engine-posted, but F27-01 understates delivered water and thus avoided stress value. | src/farmbench/engine/scoring.ts#scoreFarmRun | source-verified | Partial |
| Observable / recoverable | Water budget, deadlines and alerts published. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Invariants validated at commit; year boundary not runtime-probed. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | No fixed-seed run executed; committed baseline unprofitable on seeds 1–3; persona economics unproven. | docs/reference/scripted-year-baseline.json | committed-artifact | Not verifiable |

## Stage verdict

Partially functional: the loop is wired, but F27-01 breaks the cost/benefit correspondence and no runtime economics were probed.

## Findings touching this stage

- **F27-01 (High)** distorts realized water value.

See [findings-and-fixes.md](findings-and-fixes.md).
