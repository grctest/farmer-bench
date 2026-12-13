# Stage 4 - Options and futures

Opening, settling and marking option positions, and opening, closing, margin-curing and liquidating futures. Evidence **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence | Verdict |
| --- | --- | --- | --- | --- |
| Exposed | `open_option` (121), `settle_option` (122), `buy_futures` (markets 63), `close_position` (64), `deposit_futures_margin` (64.5), `get_options` (111) each registered once | `advanced-systems.ts:845,1142`; `markets.ts:1113,1269,1356` | source-verified | Pass |
| Reachable | All phase `*` or `M/A/E`; futures require a bushel crop with a positive engine quote; flowers blocked by `bushelOnlyCropBlock` | `markets.ts:1119-1160` | source-verified | Pass |
| Executed - open option | Contract must exist in `catalog.options.contracts`; expiry series is catalog-only (caller may shorten, never extend); premium from `optionPremiumCentsPerUnit` using engine underlying mark, days remaining and processor standing; short margin from `optionMarginCents` (long posts none). Caller `volatilityPct`, `exercise`, sale-price keys and `floorPriceCentsPerUnit` are echoed in `ignoredArgs` | `src/farmbench/engine/options.ts#openOptionPosition`, `#optionPremiumCentsPerUnit`, `#optionMarginCents`; `advanced-systems.ts:975-998` | source-verified | Pass |
| Executed - settle option | `settle_option` marks to `marketPrice` of the underlying; caller `underlyingPriceCents` and `exercise` ignored; exercise derived from moneyness for longs; short cannot settle before expiry. Posts settlement cash and releases short margin; charges exchange fee | `options.ts#settleOptionPosition`, `#shouldExerciseOption`, `#optionSettlementCashFlowCents`; `advanced-systems.ts:1151-1301` | source-verified | Pass |
| Executed - buy futures | Entry price is the engine term-structure quote for the chosen delivery day (`futuresQuoteCents`); 8% initial margin (`FUTURES_INITIAL_MARGIN_RATE`), exchange fee, insufficient-funds rejection. No caller price argument exists | `src/farmbench/engine/markets.ts#FUTURES_INITIAL_MARGIN_RATE`; `markets.ts:1146-1262` | source-verified | Pass |
| Executed - close | Exit at `futuresMarkPriceCents` (same authority as entry); P&L settled through `futuresSettlementEntries`; margin released; exchange fee; position removed | `markets.ts:1290-1349`; `market-system.ts#futuresSettlementEntries` | source-verified | Pass |
| Executed - deposit margin | `depositFuturesMargin` requires a safe-integer positive amount and sufficient cash, posts `margin` debit / `cash` credit, clears the call only when post-deposit equity reaches the standing-aware floor; a token deposit does not restart the clock | `market-system.ts#depositFuturesMargin` | source-verified | Pass |
| Night settlement | Market system Night runs expired-futures settlement, futures mark-to-market, maintenance enforcement, option mark-to-market; financial lifecycle auto-settles expired options and posts short-option margin calls | `src/farmbench/engine/market-system.ts` (Night block after line 551); `src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles` | source-verified | Pass |
| Effective - margin | Maintenance floor is the published rate scaled by broker standing; a breach sets a 3-night cure deadline (`FUTURES_MARGIN_CURE_DAYS`) with a `MARGIN_CALL` notice naming `deposit_futures_margin`; overdue positions are force-liquidated, margin released and loss realized | `market-system.ts#futuresMaintenanceFloorCents`, `#enforceFuturesMaintenance` | source-verified | Pass |
| Effective - exercise/expiry | Expiry auto-exercises in-the-money longs and settles shorts at the engine mark; a loss beyond posted margin becomes an `accounts_payable` obligation so the posting balances | `options.ts#settleOptionPosition`; `market-system.ts#futuresSettlementEntries` | source-verified | Pass |
| Observable | `get_options` reports marks, intrinsic, maintenance requirement and margin call per position; margin-call and liquidation notices are emitted | `advanced-systems.ts:196`; `market-system.ts:1400-1447` | source-verified | Pass |
| Settled / durable | Position state persists on `market.positions` / `options.positions`; settlement ledger balances; advanced-systems invariants bound option and market seams | `src/farmbench/engine/state/invariants-advanced-systems.ts#assertAdvancedSystemsState` | source-verified | Pass |
| Repeatable | Opening a second position repeats the id allocator with collision avoidance; a same-instant futures round trip settles flat because entry and mark share the quote authority | `advanced-systems.ts:904-914`; `markets.ts:1290-1304` | source-verified | Pass |

## Notes

- The strike is a caller-selected term, while the premium is engine-derived from it and the catalog contract; the caller cannot supply a premium or volatility (source-verified).
- Short option margin is posted at open, topped up by the Night margin call, and released on settlement; both the tool and Night paths post the release (source-verified at `advanced-systems.ts:1247` and `financial-lifecycle.ts:112`).
- Not established: whether a hedge book improves a season's NAV. That is economic and requires an executed fixed-seed run.
