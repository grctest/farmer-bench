# Stage 7 — Profit

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All capital, booking, revenue and standing tools resolve once. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | A second service cycle is reachable through public tools. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | Night booking settlement and revenue postings run from live callers. | src/farmbench/engine/coop-system.ts#settleDueContractorBookings | source-verified | Pass |
| Effective | Ledger/NAV reconcile, but the wrong delivered operation (F26-01) means the service's advertised field effect is absent; economics unverified. | src/farmbench/engine/scoring.ts#scoreFarmRun | source-verified | Partial |
| Observable / recoverable | Standing/cash/NAV readouts published. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Invariants validated at commit; year boundary not runtime-probed. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | No fixed-seed run executed; committed baseline unprofitable on seeds 1–3; persona economics unproven. | docs/reference/scripted-year-baseline.json | committed-artifact | Not verifiable |

## Stage verdict

Partially functional: revenue/standing wiring is sound, but F26-01 means sold services do not deliver their effect, and no runtime economics were probed.

## Findings touching this stage

- **F26-01 (High)** and **F26-02 (Low)**.

See [findings-and-fixes.md](findings-and-fixes.md).
