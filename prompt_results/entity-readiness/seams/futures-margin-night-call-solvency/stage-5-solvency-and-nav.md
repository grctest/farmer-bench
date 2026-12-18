# Stage 5: Solvency and NAV

Verdict: **Pass (fully functional)** · Evidence class: **source-verified**

An unmet call reaches payables and credit through a balanced posting, the margin asset is counted exactly once in NAV, and no cash is minted. The call-lifecycle defects (F1/F2/F3) are disclosure/clock issues upstream and do not change the solvency arithmetic.

## Complete seam trace

| Item | Current reality | Exact source symbol | Evidence class |
|---|---|---|---|
| Public tool | `close_position` (voluntary), Night liquidation in `createMarketSystem`; `computeNav`/`get_nav_breakdown` read side | `markets.ts:1297-1379`; `market-system.ts:553-555`, `:1401-1433`; `scoring.ts#computeNav` | source-verified |
| Handler | `futuresSettlementEntries(margin, pnl)` returns a balanced entry set: cash `max(0, margin+pnl)`, margin credit, `marketing` loss debit, `accounts_payable` credit for loss beyond margin, `other_income` for gains | `market-system.ts#futuresSettlementEntries:1180-1222` | source-verified |
| Mutation | Liquidating or closing removes the position, posts the ledger, refreshes `finance.cashCents` from `accountBalanceCents(ledger,'cash')` | `market-system.ts:1409-1433`; `markets.ts:1352-1366` | source-verified |
| Night caller | `enforceFuturesMaintenance` overdue branch posts liquidation; `settleExpiredFutures` posts expiry settlement; both use the same helper | `market-system.ts:1401-1408`, `#settleExpiredFutures:2059-2086` | source-verified |
| Observation | `get_insolvency_status` / `bankruptcyReason` publish terminal solvency; margin asset and obligations appear in NAV breakdown | `scoring.ts#bankruptcyReason`, `#get_insolvency_status` tool; `scoring.ts:989`, `:1001` | source-verified |
| Ledger effect | Loss beyond posted margin credits `accounts_payable` (a liability) instead of driving cash negative; no unbalanced posting can be appended | `market-system.ts:1206-1213`; `ledger.ts#postLedgerEntry` | source-verified |
| NAV effect | `margin = futuresMarginAssetCents(state) = accountBalanceCents(ledger,'margin')` folded once into total; `obligations` includes `accounts_payable` once | `market-system.ts#futuresMarginAssetCents:1471-1473`; `scoring.ts:819`, `:907`, `:966`, `:989`, `:1001` | source-verified |

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | NAV/read tools exposed; settlement via registered close/Night paths |
| Reachable | Pass | Any under-margin position eventually liquidates at Night (`market-system.ts:1401`) |
| Executed | Pass | Balanced posting once per close/expiry/liquidation (`:1180-1222`) |
| Effective | Pass | Payable amount `max(0, -pnl - margin)` derived from state, never a caller amount (`:1206`) |
| Observable | Pass | `futuresMarginAssetCents`, `accounts_payable`, `bankruptcyReason` published (`scoring.ts:819`, `:1001`) |
| Settled | Pass | Ledger postings balanced (debits == credits) and monotonic `POST-` ids; cash never minted (`ledger.ts#postLedgerEntry`) |
| Repeatable | Pass | `margin` appears once in the NAV total and once in the breakdown; expiry removes positions so no second settlement (`market-system.ts:2088-2097`, `scoring.ts:966`, `:989`) |

## Solvency arithmetic check (source-derived, no runtime)

- Margin 100c, P&L −150c → cashBack 0, `margin` credit 100, `marketing` debit 150, `accounts_payable` credit 50. Debits 150 = credits 150. NAV loses 100 (margin asset) + 50 (payable) = 150 = full loss; cash stays non-negative.
- Margin 100c, P&L −50c → cash 50 debit, `margin` credit 100, `marketing` debit 50. Balanced; NAV change +50 cash −100 margin = −50 = loss.
- Margin 100c, P&L +80c → cash 180 debit, `margin` credit 100, `other_income` credit 80. Balanced; NAV +80.
- The margin asset is `accountBalanceCents(ledger, 'margin')` read once at `scoring.ts:819` and added once at `:966`/published once at `:989`; `accounts_payable` is inside `obligations` once (`:837`, `:1001`). No double count and no mint is derivable from source.

Findings: none in solvency/NAV arithmetic; upstream clock/disclosure defects are F1–F3 in [findings-and-fixes.md](findings-and-fixes.md).
