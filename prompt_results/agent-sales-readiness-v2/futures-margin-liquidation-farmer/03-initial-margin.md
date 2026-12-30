# 03 — Initial margin

Does `FUTURES_INITIAL_MARGIN_RATE` actually debit cash when a position opens via `buy_futures`?

## What works

- `FUTURES_INITIAL_MARGIN_RATE = 0.08` (`src/farmbench/engine/markets.ts:129`).
- `buy_futures` (`src/farmbench/tools/registry/markets.ts:1601`) prices the position from the engine term structure (`futuresQuoteCents`), computes `notional = round(quantityBu × entryPrice)`, `marginCents = max(1, round(notional × 0.08))` and `feeCents = exchangeFeeCents(notional)`.
- It refuses when `state.finance.cashCents < marginCents + feeCents` with `INSUFFICIENT_FUNDS` and an `enablingTool: borrow_operating_line`.
- On success it posts a balanced ledger entry: `margin` debit / `cash` credit for the margin (`markets.ts:1704`), then the exchange fee through `postExchangeFee` (marketing debit / cash credit) and resyncs `finance.cashCents` from `accountBalanceCents`.
- The margin is an asset, not an expense: `futuresMarginAssetCents` reads the `margin` ledger balance (`market-system.ts:1549`) and `scoring.ts` includes it with open-position mark-to-market in NAV (`scoring.ts:922`-`:925`).

## Seed-1 probe evidence

`BUY_FUTURES_SHORT_WITH_FORGED_PRICE`:

| Field | Value |
|---|---|
| `entryPriceCents` (engine) | 463 (spot was 460; deferred day 300) |
| `notionalCents` | 3,704,000 |
| `marginCents` | 296,320 (= round(3,704,000 × 0.08)) |
| `feeCents` | 370 |
| cash delta | −296,690 (= 296,320 + 370) |
| margin ledger delta | +296,320 |
| `quoteSource` | `engine-term-structure` |

Opening four positions reduced NAV from 22,137,700c to 22,136,590c, a difference of 1,110c equal to the four exchange fees (370 + 370 + 186 + 184). The margin deposits did not reduce NAV.

## What is broken or missing

- Nothing in the initial-margin path itself. The deferred default `deliveryDay` footgun is recorded in findings F-09: omitting `deliveryDay` uses `state.clock.day`, so the position expires at that night's close instead of being held.
- The schema exposes a `priceCentsPerBu` argument that the handler does not read (F-06); the engine still uses its own quote, so money is not affected.

## Fixes

- Document a sensible non-today default in the `buy_futures` description (or require `deliveryDay` in the handler) and echo ignored caller prices consistently.
- Optionally reuse the same margin computation in `get_futures_positions`' `initialMarginAtMarkCents` (already consistent today).

## Evidence

- Source: `src/farmbench/engine/markets.ts#FUTURES_INITIAL_MARGIN_RATE`, `#futuresQuoteCents`, `#postExchangeFee`; `src/farmbench/tools/registry/markets.ts#buy_futures`; `src/farmbench/engine/ledger.ts#postLedgerEntry`.
- Probe: `OPENING`, `BUY_FUTURES_SHORT_WITH_FORGED_PRICE`, `OPEN_MORE_POSITIONS`.
- Docs: `lat.md/events-markets.md#Contracts and futures` (8% initial margin), `lat.md/finance.md#Ledger`.

