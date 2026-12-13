# Stage 10 - Profit, invariants and repeatability

Verdict: **Not verifiable** for economics/repeatability (no run executed). Invariants are
structurally present; the construct uplift is provably favourable by source arithmetic.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
| --- | --- | --- | --- |
| Balanced ledger | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#assertLedgerBalanced` | source-verified | Pass |
| Invariants post-invoke | `src/farmbench/runner/dispatcher.ts` -> `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Pass |
| NAV includes the blade once | `src/farmbench/engine/scoring.ts#collectRawSums` | source-verified | Pass |
| Second-year persistence | `condition`, `engineHours`, `odometerKm`, `lastServiceEngineHours`, lay-up stamps are persisted state | source-only | Not verified |
| 365-day terminal state | no run | - | Not verified |
| Economics | construct arithmetic below | source-derived | Exploitable |

## Source-derived arithmetic (not a runtime result)

Opening barn condition 70 with resale 2,500,000c -> `applyStructureConstruction`
basis 3,571,428c; three 0.1-acre orders reach condition 100 (+1,071,428c), then
`sell_structure` cashes it minus 3% and 15,000c. A 0.1-acre pass is ~0.04 h at the
blade's 2.1 m width, so operating cost is a few hundred cents at most. The
uplift dominates any plausible cost; this is exploit evidence, not profitability.

## Repeatability

One blade per farm (`#duplicateEquipmentAcquisition`), so a second cycle reuses the same
asset. Guard paths are covered in stage 9. No runtime repeatability was established.
