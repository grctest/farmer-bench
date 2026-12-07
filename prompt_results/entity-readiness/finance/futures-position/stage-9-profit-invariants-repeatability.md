# Stage 9 - Profit, invariants and repeatability

## Evidence matrix

| Item | Detail | Source | Evidence |
|---|---|---|---|
| Margin asset in NAV | `futuresMarginAssetCents` -> `margin` bucket | `engine/market-system.ts:1349-1351`; `engine/scoring.ts:611`, `:643`, `:695`, `:717` | source-verified |
| Ledger posting | balanced entries via `postLedgerEntry` | `engine/ledger.ts`; `market-system.ts:1281-1286` | source-verified |
| Invariants | `assertStateInvariants` runs on state transitions | `engine/state/invariants.ts` | source-verified |
| Cash sync | `finance.cashCents` recomputed from the ledger after each posting | `market-system.ts:1290-1293`, `markets.ts:1170-1173` | source-verified |
| Year boundary | absolute `expiryYearIndex` and `marginCallYearIndex` | `markets.ts:1140-1143`; `market-system.ts:1242-1245` | source-verified |
| Second year | positions carry over by absolute year index; no reset found | `market-system.ts:1768-1773` | source-verified |
| 365-day run | not executed | - | not re-probed |

## Trace

Margin is an asset at par and a position liability is realized only through P&L at close/expiry/liquidation, so NAV and cash reconcile through the ledger. The unpaid-loss `accounts_payable` credit is a ledger liability; whether NAV counts it depends on `computeNav`'s payables reader, which is outside this instrument trace and was not re-probed. Absolute year indices make the position and a pending margin call survive a year boundary.

## Economics

Not established. There is no seed-42 run. Futures P&L is zero-sum against the engine mark plus a carry term, so one seed or a scripted price path cannot establish entity profitability. Technical support is partial (observability gaps above); economic viability is unproven.

## Stage verdict

**Partially functional / not verifiable economically.** Invariants and durability are source-supported; repeatability and profitability are not re-probed.
