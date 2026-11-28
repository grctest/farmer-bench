# Stage 7 — Profit

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All contracting, production, identity and settlement tools resolve once. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Second conforming/failed-lot cycle reachable through public tools. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | Night delivery misses and settlement sweeps run from live callers. | src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses | source-verified | Pass |
| Effective | Premium/discount engine-derived; missing deadline (F25-01) risks a silent miss that erodes realized premium. | src/farmbench/engine/scoring.ts#scoreFarmRun | source-verified | Partial |
| Observable / recoverable | `buildObservation` publishes deadlines except specialty delivery. | src/farmbench/engine/observe-alerts.ts#namedDeadlines | source-verified | Partial |
| Settled / durable | Invariants validated at commit; year rollover not runtime-probed. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | No fixed-seed run executed; committed baseline unprofitable on seeds 1–3; persona economics unproven. | docs/reference/scripted-year-baseline.json | committed-artifact | Not verifiable |

## Stage verdict

Partially functional: loop wired but economics unverified and the deadline observability gap remains.

## Findings touching this stage

- **F25-01 (Medium)** distorts the agent's ability to protect premium by delivering on time.

See [findings-and-fixes.md](findings-and-fixes.md).
