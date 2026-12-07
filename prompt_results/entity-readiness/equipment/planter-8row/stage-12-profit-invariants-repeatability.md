# Stage 12 - Profit, invariants and repeatability

**Stage question:** Can a fixed-seed 365-day year be reconciled through purchase/lease, options, calibration, maintenance, repairs and lay-up against planted acres and crop outcome/NAV; does a second year persist condition, calibration date and compaction; do `assertStateInvariants`, `postLedgerEntry` and `runTick` hold?

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | n/a | - |
| Reachable | n/a | - |
| Executed | Pass | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | n/a | - |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence matrix

| Claim | Exact file:line or symbol | Class | Verdict |
|---|---|---|---|
| Invariants on post-invoke state | `src/farmbench/runner/dispatcher.ts` line 1520 | source-verified | Confirmed |
| Tick entry | `src/farmbench/engine/tick.ts#runTick` | source-verified | Confirmed |
| Ledger authority | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Confirmed |
| Calibration date and condition persist | `MachineState.calibrationDays`, `condition` | source-verified | Confirmed |
| Compaction persists on field | `FieldState.compaction` written in `crop-operations.ts` | source-verified | Confirmed |
| Fixed-seed 365-day reconciliation | not performed | - | Not verified |

## Trace

`runTick` -> scheduler advances orders -> completion writes stand/compaction -> machinery Night wear/service -> ledger -> `scoreFarmRun` -> `assertStateInvariants`.

## Source-verified specifics and gaps

- Technical support is established (persisted state, invariants, ledger).
- Economic viability is **not verifiable** here; no fixed-seed run was executed, and one seed would not prove profitability.
