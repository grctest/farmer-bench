# Stage 4 - Options and futures

Persona record: seed `1` (fixed; **no run executed**), ruleset `realism_v1`, `standard` opening, 365-day horizon.
Verdict: **Partially functional** - options and futures open, mark, margin, exercise, expire and liquidate through live paths, but futures position ids can collide (CH-05) and open derivative value is absent from both NAV bases (CH-06).

## Scope

`open_option`, `settle_option`, `buy_futures`, `close_position` (plus `deposit_futures_margin`, `get_options`, `get_futures_positions`, `roll_futures`). Checks: catalog premiums/strikes, margin, engine marks, exercise/expiry, forced Night liquidation and balanced cash/NAV settlement.

## Evidence matrix

| Gate | Public tool/action | Registration and availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation/alert | Ledger/NAV | Source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `open_option` | `advanced-systems.ts:968`, order 121, phase `*`; schema adds `floorPriceCentsPerUnit`, cross-cutting `exercise/underlyingPriceCents/volatilityPct` | resolves the catalog contract, validates strike against `min_strike_cents..max_strike_cents`, expiry against the listed series, allocates a monotonic id | appends `state.options.positions`; posts premium and short margin | none | `assertOptionsPosition` bounds the row; id high-water read from retained ids | `get_options` mark/intrinsic/maintenance | premium to marketing; short margin to `margin`; exchange fee once-keyed | `src/farmbench/engine/options.ts#openOptionPosition` | source-verified |
| Exposed | `settle_option` | `advanced-systems.ts:1265`, order 122, phase `*`; schema has `positionId/exercise/underlyingPriceCents` | marks to the engine close, derives exercise from moneyness, refuses an early short | settles the position, releases short margin | manual; Night also auto-settles | status `exercised|expired`; realized cents | notice on Night auto-settle | balanced cash/marketing + margin release + fee | `src/farmbench/engine/options.ts#settleOptionPosition` | source-verified |
| Exposed | `buy_futures` | `markets.ts:1141`, order 63, phase `M/A/E`; schema has `crop/deliveryDay/qty/quantityBu/side` | engine term-structure quote, 8% initial margin, exchange fee | appends `market.positions` with id `FUT-<year>-<day>-<len+1>` | Night marks/liquidation | no invariant validates futures positions; ids are not in `assertUniqueIds` | `get_futures_positions` | margin debit / cash credit; fee once-keyed | `src/farmbench/engine/markets.ts#futuresQuoteCents` | source-verified |
| Exposed | `close_position` | `markets.ts:1297`, order 64, phase `M/A/E` | engine mark, P&L, `futuresSettlementEntries`, fee | removes the position | none | - | margin released | cash `max(0, margin+pnl)`, loss beyond margin to `accounts_payable` | `src/farmbench/engine/market-system.ts#futuresSettlementEntries` | source-verified |
| Exposed | `deposit_futures_margin` | `markets.ts:1390`, order 64.5, phase `*` | validates a positive safe-integer amount and cash | increases the position's margin, clears the call only when cured | Night maintenance reads it | margin deadline fields cleared on cure | margin-call notice | margin debit / cash credit | `src/farmbench/engine/market-system.ts#depositFuturesMargin` | source-verified |
| Executed | Night marks | `createMarketSystem` night branch: settleExpired -> markFutures -> enforceMaintenance -> markOptions -> postOptionMarginCalls | - | persists `markCents`, `unrealizedCents`, `marginFloorCents`, option marks | market Night | written every Night | notices | no cash until close/expiry | `src/farmbench/engine/market-system.ts#nightlyPositionMarks` | source-verified |
| Executed | expiry | `settleExpiredFutures` releases margin/P&L; `advanceFinancialLifecycles` exercises/expires options | - | removes futures, updates options | market Night; finance Night lifecycle | once by removal/status | `FUTURES_EXPIRY_SETTLED`, `OPTION_AUTO_SETTLED` | balanced | `src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles` | source-verified |
| Executed | forced liquidation | `enforceFuturesMaintenance` after `FUTURES_MARGIN_CURE_DAYS` (3) sets a deadline then liquidates | - | removes the position | market Night | deadline fields on the position | `MARGIN_CALL`, `MARGIN_LIQUIDATION` | `futuresSettlementEntries` | `src/farmbench/engine/market-system.ts#FUTURES_MARGIN_CURE_DAYS` | source-verified |
| Effective | marks | entry and exit use the same `futuresQuoteCents` term structure, so a same-instant round trip is flat | - | - | - | - | - | - | `src/farmbench/engine/markets.ts#futuresMarkPriceCents` | source-verified |
| Settled | NAV | scoring reads `futuresMarginAssetCents` as the `margin` bucket at par in both bases; option mark and futures unrealized P&L are **not** read | - | - | - | - | - | NAV gap (CH-06) | `src/farmbench/engine/scoring.ts#computeNav` | source-verified |

## Full trace

1. **Open option.** The handler resolves the single listed series per contract, clamps a caller expiry to it, quotes the premium from the engine close (intrinsic + sqrt-of-time, floored by the catalog `strike x premium_pct`, scaled by standing), posts premium (long: marketing debit/cash credit; short: cash debit/marketing credit) and short margin (margin debit/cash credit), then charges the exchange fee behind `option-exchange-fee:<id>:open`. Position ids are a high-water over retained ids, so they never repeat.
2. **Open futures.** `buy_futures` quotes the deferred delivery with the seasonal path and 0.6 bps/day carry, posts 8% initial margin and the fee, and stores the position with the quote day's expiry.
3. **Night.** Every Night the market system settles expired futures, persists marks, enforces the 6% (-standing-adjusted) maintenance floor with a three-day cure window, marks options and posts short-option margin calls from cash.
4. **Expiry.** Futures are cash-settled by `futuresSettlementEntries`; options are exercised on moneyness for longs and paid/kept for shorts by `advanceFinancialLifecycles`, which also releases short margin.
5. **NAV.** Only the ledger `margin` balance enters NAV; the persisted position marks do not.

## Settlement map (persona-wide)

| Instrument | Manual tool | Automatic pass |
|---|---|---|
| Forward/HTA/basis/min-price delivery | none (cancel/roll/relief only) | `createMarketSystem` every phase, at the contract slot (`market-system.ts:548`) |
| Deferred-pay receivable | none | same pass, evening phase |
| Collections | none | same pass, evening phase |
| Futures | `close_position`, `deposit_futures_margin`, `roll_futures` | Night expiry, marks, maintenance/liquidation (`market-system.ts:553-555`) |
| Options | `open_option`, `settle_option` | Night marks, margin calls, expiry exercise/expiry via `advanceFinancialLifecycles` |
| Co-op capital call | `coop_capital_call`, `pay_coop_call`, `schedule_coop_capital_call` | Night lending pass (`lending-night.ts:115-119`) |
| Co-op patronage | `deliver_to_coop` | day-365 `patronageNight` |
| Buyer reputation | none (sales move it) | settlement and collections |

## Defects and notes

- **CH-05 (Medium):** futures ids come from `positions.length + 1` (`markets.ts:1230`, `advanced-systems.ts:1722`), so after a close the next open reuses a live id. No invariant validates futures positions or ties the `margin` ledger balance to them. On reuse, `postExchangeFee`'s once key silently waives the second open/close fee, and the id-keyed removal in `enforceFuturesMaintenance` can delete a sibling position while settling only the iterated one, stranding its margin in the ledger.
- **CH-06 (Medium):** neither NAV basis includes open futures unrealized P&L or the mark of open options; only margin is counted. A position opened late in the year can expire after the 365-day horizon, so a large loss (or gain) is invisible to the terminal score and to the insolvency/bankruptcy gate, and `terminalSettlementPayout` recovers margin at par without applying the P&L.
- **Note (Medium):** short options have margin calls but no cure window or forced liquidation. `postOptionMarginCalls` debits cash automatically; if cash is short the farm simply goes negative and enters the operating-line/overdraft machinery, with the notice posted after the charge.
- **Note (Low):** option premiums, margin and marks use standing from `COUNTERPARTY.processor`; the futures maintenance floor reads the same key although the prose calls it the broker.
- **Note (Low):** `settleExpiredFutures` posts no exchange fee at expiry.

## Residual risk

- No run executed: margin-call timing, forced liquidation and option exercise are traced from source only.
- The maintenance/liquidation path was read for the standard ruleset; stress difficulty and observability tiers were not examined.
