# Stage 3 — Pricing and settlement math

**Stage verdict: Fully functional.** Entry, mark and all three settlement outlets derive from persisted market state with integer cents and bounded inputs; the balanced posting pays `max(0, margin+P&L)` and books loss past margin to `accounts_payable`. No caller label can set a price, rate or P&L.

Persona: seed `1`, standard ruleset/scenario, 365-day horizon. All claims **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Status | Evidence class |
|---|---|---|
| Exposed / reachable — `close_position` at `M/A/E`, `deposit_futures_margin` at `*` | Pass | source-verified |
| Executed — dispatcher validation + closed schema + content-addressed idempotency | Pass | source-verified |
| Effective — settlement consumes persisted mark, not caller label | Pass | source-verified |
| Effective — balanced `max(0, margin+P&L)` with payables for excess loss | Pass | source-verified |
| Observable — `markSource: 'engine-futures-mark'`, P&L and fee in result | Pass | source-verified |
| Settled/durable — single posting per close/expiry/liquidation; fee once-keyed | Pass | source-verified |
| Repeatable — position removed after settlement; replay is a no-op/unknown id | Pass | source-verified |

## Complete trace

| Element | Current source reality |
|---|---|
| Public tool / action / exact schema | `close_position` (`markets`, `M/A/E`, `order: 64`; generated keys include `position`, `positionId`, `action`, paging/id keys); `deposit_futures_margin` (`markets`, `*`, `order: 64.5`; keys `position`, `positionId`, `amount`, `amountCents`, `action`). Both closed (`additionalProperties: false`), both dry-run admitted. |
| Registration / availability | Single entries `tools/registry/markets.ts#closePosition` and `#depositFuturesMargin`; no shadows; `availableToolsForState` phase index admits them; `deposit_futures_margin` is callable in every phase so a Night call can be cured at once. |
| Handler | `close_position` resolves by `findIndex(id)`, calls `futuresMarkPriceCents(market, position, yearIndex, day)`, computes `pnl = round((exit - entry) × qtyBu × direction)`, builds `futuresSettlementEntries(margin, pnl)`, posts it, then `postExchangeFee` with `onceKey = futures-exchange-fee:<id>:close` over notional `exit × qtyBu` (`markets.ts`, lines 1303–1377). |
| Engine mutation | Margin release, P&L to `cash`/`other_income`/`marketing`/`accounts_payable`; fee to `marketing`/`cash`; `market.positions` filtered by index; `finance.cashCents` recomputed from ledger. |
| Scheduler / Night caller | `settleExpiredFutures` (expiry) and `enforceFuturesMaintenance` (forced liquidation) both call the same `futuresSettlementEntries` and `postLedgerEntry` (`market-system.ts`, lines 1993–2098 and 1340–1436); `markFuturesToMarket` persists `markCents`/`unrealizedCents`/`marginFloorCents` each Night without cash posting (lines 1963–1985). |
| Persisted state / invariants | `postLedgerEntry` rejects unbalanced entries and replayed once-keys (`ledger.ts`, lines 150–191); `assertLedgerBalanced` and `assertStateInvariants` run in the tick; no separate P&L counter is trusted. |
| Observation / alert | Close result reports `exitPriceCents`, `markSource`, `pnlCents`, `feeCents`, `marginReleasedCents`, `spotPriceCents`; expiry emits `FUTURES_EXPIRY_SETTLED` notice; liquidation emits `MARGIN_LIQUIDATION`; `nightlyPositionMarks` reports `{positionId, pnlCents, marginBalanceCents, marginFloorCents}` per position. |
| Ledger / NAV | `cashBack = max(0, margin + pnl)` debited to `cash`, `margin` credited, `marketing` debited for loss, `accounts_payable` credited for `max(0, -pnl - margin)` and `other_income` credited for gain. `accounts_payable` is counted in `scoring.ts#outstandingObligationsCents` (line 1559); `margin` is a par asset (`scoring.ts`, lines 819, 855). No double count. |
| Exact symbols | `market-system.ts#futuresSettlementEntries:1180`, `#futuresMarkPriceCents` usage `:1321`, `#settleExpiredFutures:1993`, `#enforceFuturesMaintenance:1341`, `#markFuturesToMarket:1963`, `#nightlyPositionMarks:1947`; `markets.ts#futuresMarkPriceCents:740`, `#postExchangeFee:189`; `ledger.ts#postLedgerEntry:150`. |

## Integer-cent / balance proof (source-derived, not runtime)

- `pnl ≥ 0`: debits `cash = margin + pnl`; credits `margin = margin`, `other_income = pnl`. Balanced.
- `pnl < 0` with `-pnl ≤ margin`: `cashBack = margin + pnl`; debits `cash = cashBack`, `marketing = -pnl`; credits `margin = margin`. Since `cashBack + (-pnl) = margin`, balanced.
- `pnl < 0` with `-pnl > margin`: `cashBack = 0`; debits `marketing = -pnl`; credits `margin = margin`, `accounts_payable = -pnl - margin`. Balanced. Cash is never driven negative by a futures loss; the residual becomes a liability.
- `futuresMarkPriceCents` returns spot when `remaining <= 0`, so the Night close and `close_position` settle the same number on expiry; a same-instant round trip is flat on the mark (before two 1 bp fees and any accrued carry on a deferred quote).

## Resolved since prior audit

- `futuresSettlementEntries` paying `max(0, margin+P&L)` with excess loss to payables was independently verified present in current source; it is not an open item.

No findings are opened in this stage. The only settlement-adjacent defect (id collision) is recorded in Stage 2 / FUT-04 because it originates at opening.
