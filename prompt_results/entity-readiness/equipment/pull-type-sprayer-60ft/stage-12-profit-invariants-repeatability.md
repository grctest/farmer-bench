# Stage 12 - Profit, invariants and repeatability

**Stage question:** Can a fixed-seed year be reconciled through purchase/lease, chemicals, calibration, maintenance, repairs and lay-up against crop protection and ending NAV, including over-application/overlap cost; does a second year persist condition, calibration and residue; do `assertStateInvariants`, `postLedgerEntry` and `runTick` hold?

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
| Persisted condition/calibration/residue | `MachineState`, `FieldState`, hygiene records | source-verified | Confirmed |
| Fixed-seed 365-day reconciliation | not performed | - | Not verified |

## Trace

`runTick` -> scheduler -> spray completion -> machinery Night -> ledger -> `scoreFarmRun` -> invariants.

## Source-verified specifics and gaps

- Technical support is established. Economic viability, including the cost of over-application/overlap when calibration lapses, is **not verifiable** without a fixed-seed run; one seed would not prove profitability.
