# Stage 12 - Profit, invariants and repeatability

**Stage question:** Can a fixed-seed 365-day year be reconciled through purchase/lease, maintenance, repairs, lay-up and dumped milk against shipped milk receipts and ending NAV; does a second year persist temperature, condition and service history; do `assertStateInvariants`, `postLedgerEntry` and `runTick` hold?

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
| Invariants run on post-invoke state | `src/farmbench/runner/dispatcher.ts` line 1520 (`assertStateInvariants`); `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (line 117) | source-verified | Confirmed |
| Tick entry point | `src/farmbench/engine/tick.ts#runTick` | source-verified | Confirmed |
| Ledger posting authority | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Confirmed |
| Tank state persists in machine record | `MachineState.tankTempC` on herd, `calibrationDays`, condition on machine | source-verified | Confirmed |
| Fixed-seed 365-day reconciliation | not performed (no runtime probe authorised) | - | Not verified |
| Second-year persistence | not probed | - | Not verified |

## Trace

`runTick` -> livestock/machinery systems -> herd `tankTempC` and machine condition/calibration persisted in `FarmState` -> `postLedgerEntry` for milk receipts, losses, repairs -> `scoreFarmRun` NAV -> `assertStateInvariants` after each dispatch. A second year reuses the persisted state, so calibration dates and condition carry over by construction.

## Source-verified specifics and gaps

- Technical support is established: state is persisted, invariants run, and the ledger is the single settlement authority (source-verified).
- Economic viability is **not verifiable** here: no fixed-seed run was executed, so no profit claim is made. The design has real cost levers (2.2 M c purchase, 4,500 c cooler service, 8,500 c lay-up, repair/parts, dumped-milk loss) against milk receipts, but one seed would not prove profitability anyway.
