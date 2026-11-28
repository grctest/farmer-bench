# Stage 7 — Profit and repeatability

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All forage, feed and sale tools resolve once. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | A second cutting/baling/sale cycle is reachable through public tools. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | Night cure/spoilage and sale settlement run from live callers. | src/farmbench/engine/labor-system.ts | source-verified | Pass |
| Effective | Stored hay value enters NAV once; F23-01 can inflate sale premium via caller-declared crop identity. | src/farmbench/engine/state/nav.ts#detailedNavSync; src/farmbench/engine/scoring.ts#scoreFarmRun | source-verified | Partial |
| Observable / recoverable | Forage status/alerts published through observation. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Invariants validated at commit; year-boundary storage not runtime-probed. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | No fixed-seed run executed; committed baseline unprofitable on seeds 1–3; persona economics unproven. | docs/reference/scripted-year-baseline.json | committed-artifact | Not verifiable |

## Stage verdict

Partially functional: the loop is wired, but the high-severity premium-identity defect remains and economics are unverified.

## Findings touching this stage

- **F23-01 (High)** distorts realized sale value.

See [findings-and-fixes.md](findings-and-fixes.md).
