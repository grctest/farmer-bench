# 02 — Position shape

Does `FuturesPosition` carry quantity, entry price and margin fields that settlement reads?

## What works

`FuturesPosition` (`src/farmbench/engine/markets.ts:104`) carries the fields settlement uses:

| Field | Written by | Read by |
|---|---|---|
| `quantityBu` | `buy_futures` (`src/farmbench/tools/registry/markets.ts:1693`) | `futuresMarkPriceCents`, `futuresMaintenanceFloorCents`, `futuresSettlementEntries` callers, observation |
| `entryPriceCents` | engine term-structure `futuresQuoteCents` (`markets.ts:700`) at open | nightly mark P&L, close, expiry, liquidation |
| `marginCents` | `Math.round(notional * FUTURES_INITIAL_MARGIN_RATE)` (`markets.ts:129`) | `futuresMaintenanceFloorCents` (`market-system.ts:1308`), `futuresSettlementEntries` (`market-system.ts:1257`) |
| `expiryDay` / `expiryYearIndex` | `buy_futures` | `settleExpiredFutures` (`market-system.ts:2277`), `futuresMarkPriceCents` |
| `side` | `buy_futures` | direction factor in mark and settlement |
| `markCents` / `unrealizedCents` | `markFuturesToMarket` (`market-system.ts:2247`) | observation, `enforceFuturesMaintenance` |
| `marginCallDeadlineDay` / `marginCallYearIndex` | `enforceFuturesMaintenance` (`market-system.ts:1418`) | overdue check, observation |

The live-caller chain is complete: `buy_futures` creates the position and posts margin; the market system's Night funnel runs `settleExpiredFutures → markFuturesToMarket → enforceFuturesMaintenance` (`src/farmbench/engine/market-system.ts:574`-`:576`); `close_position` settles the same fields through `futuresSettlementEntries`.

Seed-1 probe evidence: after opening four positions, each had engine-derived `entryPriceCents` (463/463/464/460), `marginCents` (296320/296320/148480/147200), and the mark/floor/equity snapshot agreed with the engine helpers.

## What is broken or missing

1. `markFuturesToMarket` writes a `marginFloorCents` field onto each persisted position object even though `FuturesPosition` does not declare it (`market-system.ts:2269`). It is harmless today, but the state shape and the interface disagree; any consumer reading `marginFloorCents` from the stored position is depending on an undeclared field.
2. `expiryDay` is validated twice in `buy_futures` (once for the quote, once after the funds check). The position object is created only after the second check, so behaviour is fine; it is redundant validation worth tightening.
3. No margin-call fields survive a year rollover correctly (see F-02 and 05-maintenance).

## Fix

- Add `readonly marginFloorCents?: number` to `FuturesPosition` (`src/farmbench/engine/markets.ts:104`) or stop persisting it from `markFuturesToMarket` and derive it from `futuresMaintenanceFloorCents`.
- Normalize the `expiryDay`/`quoteDeliveryDay` resolution to one value before computing the quote and position.

## Evidence

- Source: `src/farmbench/engine/markets.ts#FuturesPosition`, `#FUTURES_INITIAL_MARGIN_RATE`; `src/farmbench/engine/market-system.ts#futuresSettlementEntries`, `#markFuturesToMarket`, `#settleExpiredFutures`, `#enforceFuturesMaintenance`; `src/farmbench/tools/registry/markets.ts#buy_futures`.
- Probe: `OPEN_MORE_POSITIONS`, `GET_FUTURES_POSITIONS_AFTER_OPEN`.
- Docs: `lat.md/events-markets.md#Contracts and futures`.

