# Stage 9 - Profit, invariants and repeatability

## Evidence matrix

| Item | Detail | Source | Evidence |
|---|---|---|---|
| Revenue posting | delivered lots -> cash/receivables | `marketing-contracts.ts:1160-1320` | source-verified |
| Receivable collection | deferred payment posts cash once | `marketing-contracts.ts:834-893` | source-verified |
| Contract invariant | payment day validity and ordering | `engine/state/invariants.ts:1649-1661` | source-verified |
| Ledger balance | `postLedgerEntry` | `engine/ledger.ts` | source-verified |
| NAV | contracts valued through market/scoring readers | `engine/scoring.ts:1647` (`computeDetailedNav`) | source-verified |
| Year boundary | absolute delivery/payment year indices | `marketing-contracts.ts:492-518` | source-verified |
| Second year | contract persists until settled; no reset found | `marketing-contracts.ts:1063-1070` | source-verified |
| 365-day run | not executed | - | not re-probed |

## Trace

Each contract settles once: the due filter requires `status === 'open'`, and settlement writes a new status. Receivables are credited exactly when paid. Absolute year indices preserve contracts across the year boundary, and the invariant validates payment day 1..365 and payment not before delivery.

## Economics

Not established. No seed-42 run. Contract margin depends on delivery price, shortfall penalties and buyer defaults; a scripted single seed cannot establish entity profitability.

## Stage verdict

**Partially functional / not verifiable economically.** Durability and single posting are source-supported; repeatability and profit are not re-probed.
