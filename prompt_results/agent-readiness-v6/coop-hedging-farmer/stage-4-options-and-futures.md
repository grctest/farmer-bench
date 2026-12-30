# Stage 4 — Options and futures

**Audit header:** seed 1 (not executed), ruleset `realism_v1`, opening `standard`,
horizon 365 days. Evidence class: **source-verified** only. Runtime probe: not
performed.

## Scope

`open_option`, `settle_option`, `buy_futures`, and `close_position`; verify
catalog premiums/strikes, margin, engine marks, exercise/expiry, forced Night
liquidation, and balanced cash/NAV settlement.

## Evidence matrix

| Loop step | Tool / action | Schema & availability | Handler → engine | Night caller | Persisted state / invariants | Ledger / NAV | Observation / alerts | Exact source | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Open option | `open_option` (`*`) | explicit `schemaWithExtraArgs` + `REQUIRED_TOOL_ARGS` (`contractId`/`contract_id`, `quantity`, `strikeCentsPerUnit`); rejects unknown contract/side/duplicate position id | `openOptionPosition`: catalog strike range, listed expiry series (caller may shorten but not extend), `quoteOptionPremiumCents` (intrinsic + sqrt-of-time floor at catalog %), `standingPriceFactor` from persisted processor reputation, short margin `strike × qty × margin_pct` | none | `state.options.positions` (id, premium, margin, expiry); `assertOptionsPosition` validates | long: `marketing` debit / `cash` credit premium; short: `cash` debit / `marketing` credit premium + `margin` debit / `cash` credit margin; exchange fee `marketing` debit / `cash` credit (once key) | `get_options`; observation `marketPositions.options` | `advanced-systems.ts` open option; `options.ts#openOptionPosition`, `quoteOptionPremiumCents` | source-verified |
| Settle option | `settle_option` (`*`) | explicit + required `positionId`; ignores caller price/exercise (`ignoredArgs`) | `settleOptionPosition` at engine close; long may exercise early only if in the money (from `optionInTheMoney`); short refused before `optionExpired`; `optionSettlementCashFlowCents` pays intrinsic/margin without re-crediting premium | `financial-lifecycle.ts#advanceFinancialLifecycles` auto-settles expired options (called from `finance/lifecycle-night.ts`) | `status` exercised/expired, `realizedCents`, `marginCents: 0`; `assertOptionsPosition` | balanced settlement (see below) + exchange fee once key; margin released to cash | `OPTION_AUTO_SETTLED` / `OPTION_MARGIN_CALL` notices; `get_options` | `advanced-systems.ts` settle; `options.ts#settleOptionPosition`, `optionSettlementCashFlowCents` | source-verified |
| Option marks / margin | Night | — | `markOptionsToMarket` persists engine mark / PnL / floor; `postOptionMarginCalls` charges short maintenance shortfall (20% > 15% posted) | `market-system.ts#createMarketSystem` Night | `markValueCents`, `markPriceCents`, `markYearIndex`, `markDay`; `assertOptionsPosition` | margin call `margin` debit / `cash` credit; no realized P&L until settlement | `get_options` exposes marks/margin; observation `marketPositions` | `market-system.ts#markOptionsToMarket`, `postOptionMarginCalls` | source-verified |
| Open futures | `buy_futures` (M/A/E) | generated; `crop`, `qty`/`quantityBu`, `side`, `deliveryDay`; rejects flower/bunch crops (`bushelOnlyCropBlock`) | `futuresQuoteCents` term structure; initial margin 8% (`FUTURES_INITIAL_MARGIN_RATE`); exchange fee; engine monotonic id | none | `market.positions`; `assertFuturesPositions` | `margin` debit / `cash` credit; fee `marketing` debit / `cash` credit | `get_futures_positions` / `get_futures_curve`; observation `marketPositions.futures` | `markets.ts` buy futures entry; `markets.ts#futuresQuoteCents` | source-verified |
| Close futures | `close_position` (M/A/E) | generated; `positionId`/`position` | `futuresMarkPriceCents`; `futuresSettlementEntries(margin, pnl)`; exchange fee; position removed | none (voluntary close) | position removed; invariant ids not recycled (`nextFuturesPositionId`) | `cash` debit `max(0, margin+pnl)` / `margin` credit / `marketing` debit loss / `other_income` credit gain / `accounts_payable` credit loss beyond margin | `get_futures_positions`; observation | `markets.ts` close entry; `market-system.ts#futuresSettlementEntries` | source-verified |
| Expiry / forced liquidation | Night | — | `settleExpiredFutures` releases margin and realizes P&L; `enforceFuturesMaintenance` (6% floor, `futuresMaintenanceFloorCents` standing-widened) posts `MARGIN_CALL` with `FUTURES_MARGIN_CURE_DAYS` 3, then liquidates on `clock.day >= deadline` | `market-system.ts#createMarketSystem` Night | position removed after settlement; margin call deadline persisted and bounded in `assertFuturesPositions` | same `futuresSettlementEntries` balanced posting, once keys `FUTURES-EXPIRY:` / `FUTURES-LIQUIDATION:` | `MARGIN_CALL` / `MARGIN_LIQUIDATION` / `FUTURES_EXPIRY_SETTLED` notices; observation margin call fields | `market-system.ts#settleExpiredFutures`, `enforceFuturesMaintenance`, `depositFuturesMargin` | source-verified |
| Margin cure | `deposit_futures_margin` (`*`) | explicit fields `positionId`/`position`, `amountCents`/`amount` | `depositFuturesMargin`: rejects non-integer/non-positive/over-cash, posts margin, only clears the deadline when equity reaches the standing-aware floor | none (Night enforces) | `marginCents` increment; optional deadline clear | `margin` debit / `cash` credit | receipt data; observation risk fields | `market-system.ts#depositFuturesMargin` | source-verified |
| NAV | — | — | — | — | — | `margin` bucket = `futuresMarginAssetCents` + `openPositionMarkToMarketCents` (futures P&L + signed option mark); par in both bases | `get_nav_breakdown` | `scoring.ts#computeDetailedNav`, `market-system.ts#openPositionMarkToMarketCents` | source-verified |

## Balanced-settlement check (source-derived)

`futuresSettlementEntries(margin, pnl)` balances in all-three cases:

- `pnl >= 0`: `cash` debit `margin+pnl`; `margin` credit `margin`; `other_income`
  credit `pnl` → debits = credits.
- `pnl < 0`, `margin+pnl >= 0`: `cash` debit `margin+pnl`; `margin` credit
  `margin`; `marketing` debit `-pnl`.
- `pnl < 0`, `margin+pnl < 0`: `margin` credit `margin`; `marketing` debit
  `-pnl`; `accounts_payable` credit `-pnl-margin` (the excess loss becomes a
  payable, never a negative cash).

Option flows use `optionSettlementCashFlowCents`: expired longs/shorts receive no
premium a second time; short margin releases to cash; exercise changes cash by
intrinsic only.

## Gate verdict (this pass)

- Exposed: pass (catalog contracts, explicit schemas, no shadow entries).
- Reachable: pass (M/A/E or `*`; cash/margin gates explicit).
- Executed: handler plus Night callers (`createMarketSystem`,
  `advanceFinancialLifecycles`) are live; marks, exercise/expiry and forced
  liquidation run.
- Effective: engine marks, margin floors and balance sheet postings resolve;
  calls/puts cannot be priced from caller marks.
- Observable: pass (`get_options`, `get_futures_positions`,
  `get_futures_curve`, observation, notices).
- Settled/durable: mark-to-market is reflected in NAV; option positions persist
  marks.
- Repeatable/economical: not runtime-probed.
- **Stage status: functional at the source level; runtime behavior not
  re-probed.** No stage-specific blocking defect was found in current source.
