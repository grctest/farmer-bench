# Stage 10 - Profit, invariants and repeatability

Verdict: **Not verifiable** for economics/repeatability (no run executed).

## Evidence matrix

| Gate | Evidence | Class | Verdict |
| --- | --- | --- | --- |
| Balanced ledger | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#assertLedgerBalanced` | source-verified | Pass |
| Invariants post-invoke | `src/farmbench/runner/dispatcher.ts` -> `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Pass |
| NAV includes the forks once | `src/farmbench/engine/scoring.ts#collectRawSums` | source-verified | Pass |
| Second-year persistence | persisted `condition`, `engineHours`, `odometerKm`, `lastServiceEngineHours`, lay-up stamps | source-only | Not verified |
| 365-day terminal state | no run | - | Not verified |
| Economics | construct arithmetic | source-derived | Exploitable |

## Source-derived arithmetic (not a runtime result)

Opening barn condition 70, resale 2,500,000c -> construction basis 3,571,428c;
three 0.1-acre construct orders reach condition 100 (+1,071,428c), then
`sell_structure` nets the quote minus 3% and 15,000c. A 0.1-acre pass at the
forks' 1.2 m width is ~0.06 h, costing at most a few hundred cents. The uplift
dominates cost; this is exploit evidence, not profitability.

## Repeatability

One forks unit per farm (`#duplicateEquipmentAcquisition`); a second cycle reuses
the same asset. No runtime repeatability was established.
