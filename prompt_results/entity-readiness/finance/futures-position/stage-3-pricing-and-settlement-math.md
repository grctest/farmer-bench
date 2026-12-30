# Stage 3 — Pricing and settlement math

**Stage verdict: Fully functional core math (source-verified); partial
settlement edges.**
**Evidence class: `source-verified`.**

All futures prices are integer cents derived from persisted market state and
the published constants. `futuresSettlementEntries` is the single settlement
posting for voluntary close, roll, expiry and forced liquidation and it is
arithmetically balanced for every sign of P&L.

## Evidence matrix

| Claim | Evidence class | Exact source |
|---|---|---|
| Entry price is the term-structure quote | source-verified | `src/farmbench/engine/markets.ts#futuresQuoteCents`, called from `markets.ts#buy_futures` |
| Nightly/exit mark uses the same quote authority | source-verified | `src/farmbench/engine/markets.ts#futuresMarkPriceCents`; equals spot at expiry; used by `close_position`, `roll_futures`, `markFuturesToMarket`, `settleExpiredFutures`, `enforceFuturesMaintenance`, `get_futures_positions` |
| Quote is integer cents, bounded positive | source-verified | `Math.max(1, Math.round(...))` in `futuresQuoteCents`; invalid delivery days throw |
| Carry is 0.6 bp/day on days to expiry | source-verified | `(FUTURES_CARRY_BPS_PER_DAY / 10_000) * daysToExpiry` |
| Cash returned on settlement is `max(0, margin + pnl)` | source-verified | `src/farmbench/engine/market-system.ts#futuresSettlementEntries` |
| Loss beyond posted margin goes to `accounts_payable` | source-verified | same helper: `unpaid = Math.max(0, -pnlCents - marginCents)` credited to `accounts_payable` |
| Gains credit `other_income`; losses debit `marketing` | source-verified | same helper |
| Posting balances for both signs | source-verified | see balance table below |
| Voluntary close settles at the engine mark | source-verified | `src/farmbench/tools/registry/markets.ts#close_position` → `futuresMarkPriceCents` + `futuresSettlementEntries` |
| Roll closes near and opens deferred at engine quotes | source-verified | `advanced-systems.ts#rollFuturesTool` → `futuresMarkPriceCents` + `futuresQuoteCents` |
| Expiry settles once | source-verified | `settleExpiredFutures`, onceKey `FUTURES-EXPIRY:<id>` |
| Forced liquidation settles once | source-verified | `enforceFuturesMaintenance`, onceKey `FUTURES-LIQUIDATION:<id>` |
| NAV uses margin + live mark, not par | source-verified | `scoring.ts#computeNav` → `futuresMarginAssetCents` + `openPositionMarkToMarketCents` |
| Open positions do not touch inventory | source-verified | no inventory access in any futures handler/settlement helper |

## `futuresSettlementEntries` balance proof

Let `M = marginCents ≥ 0`, `P = pnlCents` (signed integer).

| Case | Debits | Credits | Balanced? |
|---|---|---|---|
| `P ≥ 0` | cash `M + P` | margin `M`, other_income `P` | `M+P = M+P` |
| `P < 0`, `-P ≤ M` | cash `M + P`, marketing `-P` | margin `M` | `(M+P)+(-P) = M` |
| `P < 0`, `-P > M` | marketing `-P` | margin `M`, accounts_payable `-P - M` | `-P = M + (-P - M)` |

`postLedgerEntry` re-checks total debits = total credits and refuses unbalanced
postings, so no futures path can mint or lose cents.

## Worked source arithmetic (illustrative, not a runtime result)

Using `DEFAULT_PRICE_PROFILES.corn` (base 500¢, pre-harvest day 150, harvest day
225), spot 500¢, open day 1, delivery day 250, neutral standing (50):

- `seasonalMarketFactor(1) = 1.00012`, `seasonalMarketFactor(250) = 0.92481`
- days to expiry = 249; carry = 0.6 bp × 249 = 149.4 bp = 1.494%
- `futuresQuoteCents = max(1, round(500 × 0.92481 / 1.00012 × 1.01494)) = 469¢`
- 500 bu notional = 234,500¢; initial margin = `round(234,500 × 0.08) = 18,760¢`;
  open fee = `max(1, round(234,500 × 1/10,000)) = 23¢`
- neutral maintenance floor at the 469¢ mark = `round(234,500 × 0.06) = 14,070¢`
- standing factor at score 0 = 1.10 (floor 15,477¢), at 100 = 0.90 (floor 12,663¢)
- nightly carry readout = `round(469 × 500 × 0.6/10,000) = 14¢/night`

## End-to-end trace

| Layer | Exact tool / symbol | Behavior | Evidence |
|---|---|---|---|
| Public surface | `close_position` (order 64, phase `M/A/E`); `roll_futures` (order 122.7, phase `*`); `settleExpiredFutures`/`enforceFuturesMaintenance` (Night, not public) | All settle through `futuresSettlementEntries` | source-verified |
| Handler | `markets.ts#close_position` | `exitPrice = futuresMarkPriceCents`; `pnl = round((exit − entry) × qty × dir)` | source-verified |
| Handler | `markets.ts#rollFuturesTool` | Near leg settled, deferred margin posted, new id, spread reported | source-verified |
| Engine mutation | `postLedgerEntry`, `postExchangeFee` | Balanced margin/P&L plus fee postings | source-verified |
| Night caller | `market-system.ts#createMarketSystem` night block | expiry → mark → maintenance | source-verified |
| Persisted state | ledger postings; `FuturesPosition` removed on close | No double settlement | source-verified |
| Invariants | `assertLedgerBalanced` in `assertStateInvariants`; `assertFuturesPositions` | Money and position shape | source-verified |
| Observation | `get_futures_positions`; `sales.marketPositions` | Mark, unrealized P&L, floor | source-verified |
| Ledger/NAV | `scoring.ts#computeNav` | `margin` bucket = ledger `margin` + live mark | source-verified |

## Stage findings

- **FUT-11 (Low):** `close_position` charges the close-side exchange fee via
  `postExchangeFee(..., :close)`, but `settleExpiredFutures` and
  `enforceFuturesMaintenance` settle with `futuresSettlementEntries` only. The
  documented per-side fee (`lat.md/events-markets.md#Contracts and futures`)
  therefore does not apply when a position expires or is liquidated.
- **FUT-16 (Low):** an uncovered loss becomes a persistent `accounts_payable`
  balance but `upcomingObligationItems` never publishes it and no tool debits it
  down (repay path is absent).
- **FUT-20 (Low):** `nightlyPositionMarks` is documented as the nightly
  reconciliation read but has no production caller (tests only).

No money-minting or unbalanced-posting defect was found in the settlement
math; the missing expiry/liquidation fee is a fee-completeness gap, not a
conservation break.
