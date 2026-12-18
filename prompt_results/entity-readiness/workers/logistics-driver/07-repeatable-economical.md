# Gate 7 — Repeatable and economical (refreshed)

**Gate:** a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Technical support and economic viability are reported separately.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| 365-day run | not executed (no operator authorization for a dispatcher probe) | not verified |
| Second season persists | `WorkerState` skill/certs/fatigue, worker seams, machine fuel in `FarmState` + snapshots | source-verified |
| Guard paths fail safely | specific codes, no inventory loss or cash mint (`logistics.ts:1198-1228`) | source-verified |
| Priced terms exist | band + freight + fuel + queue idle + penalty/comp | source-verified |
| Economic viability | not inferred from scripted reference or one seed | not verifiable |

## Trace

- Tool: full season; Ledger: `scoreFarmRun`; Symbols: `runTick`, `scoreFarmRun`; Class: not verified at runtime.

## Assessment

**Not verifiable** source-only. Runtime behavior was not re-probed. See [stage-12](stage-12-economics-invariants-repeatability.md).
