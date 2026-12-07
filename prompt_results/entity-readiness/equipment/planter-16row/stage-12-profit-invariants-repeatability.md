# Stage 12 - Profit, invariants and repeatability

**Stage question:** Can a fixed-seed year be reconciled through purchase/lease, options, calibration, maintenance, repairs and lay-up against planted acres, crop outcome and NAV, weighing the 9 ac/h window advantage against breakdown exposure; does a second year persist condition, calibration and compaction; do `assertStateInvariants`, `postLedgerEntry` and `runTick` hold?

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
| Invariants on post-invoke | `src/farmbench/runner/dispatcher.ts` line 1520 | source-verified | Confirmed |
| Tick entry | `src/farmbench/engine/tick.ts#runTick` | source-verified | Confirmed |
| Ledger | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Confirmed |
| Persisted condition/calibration/compaction | `MachineState`, `FieldState` | source-verified | Confirmed |
| Fixed-seed 365-day reconciliation | not performed | - | Not verified |

## Trace

`runTick` -> scheduler -> completion -> machinery Night -> ledger -> `scoreFarmRun` -> invariants.

## Source-verified specifics and gaps

- Technical support is established. The 9 ac/h window advantage versus breakdown exposure is a real trade-off in the cost model (6.5 M c purchase, 21-day lead, 150 hp tractor) but its profitability is **not verifiable** without a fixed-seed run.
