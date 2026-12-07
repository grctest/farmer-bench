# Stage 9 - Profit, invariants and repeatability

## Evidence matrix

| Item | Detail | Source | Evidence |
|---|---|---|---|
| NAV parity | pledged collateral value resolved from the same assets NAV counts | `engine/lender.ts:709-729`; `engine/scoring.ts:1647` | source-verified |
| Ledger | pledge/release post no cash; loan disbursement/payoff post through `postLedgerEntry` | `engine/lender.ts:28`; `engine/ledger.ts` | source-verified |
| Invariants | `assertStateInvariants` includes infrastructure/structure resale values | `engine/state/invariants.ts:1451-1461` | source-verified |
| Year boundary | markers are year-scoped where needed (`covenant_breach_open:<year>`) | `engine/lender.ts:576`, `:795-805` | source-verified |
| Second year | pledge markers persist in applications; release is explicit | `engine/lender.ts:631-651`, `:783-791` | source-verified |
| 365-day run | not executed | - | not re-probed |

## Trace

Pledged collateral is the same asset value used by NAV, so there is no double count: the pledge is a restriction marker, not a second asset. The guarantee fee is priced from the covered share and posted where the guarantee is requested (`finance-credit.ts:399`, `engine/lender.ts:1309`). Breach markers are year-scoped, so a new year does not silently inherit an old breach.

## Economics

Not established. No seed-42 run. Advance rate and guarantee fee are provisional; the economic result of borrowing against collateral depends on loan use and rates, which one seed cannot establish.

## Stage verdict

**Partially functional / not verifiable economically.** Durability and NAV parity are source-supported; repeatability and profit are not re-probed.
