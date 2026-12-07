# Stage 7 - Caller-price rejection

Is a caller-supplied entry or mark price rejected in favour of the engine close?

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Verdict |
|---|---|---|---|
| Entry price is engine-derived | `futuresQuoteCents` `src/farmbench/tools/registry/markets.ts:1083-1090` | source-verified | Pass |
| Close exit is engine mark | `futuresMarkPriceCents` `registry/markets.ts:1216-1221` | source-verified | Pass |
| Margin deposit amount is caller-supplied | `deposit_futures_margin` `registry/markets.ts:1276-1298` | source-verified | Legitimate (a transfer) |
| Ignored price aliases are published | `IGNORED_SALE_PRICE_ARGS` `src/farmbench/engine/markets.ts:151-168` | source-verified | Pass |
| `buy_futures` echoes attempted price args | `registry/markets.ts:1056-1109` | source-verified | Fail (no echo) |

## Trace

- `buy_futures` reads only `crop`, `deliveryDay`, `qty`/`quantityBu`, `side`; a caller `priceCents` is never read.
- `close_position` reads only `positionId`/`position`; the exit is the engine mark.
- `deposit_futures_margin` reads `amountCents`, but it moves the agent's own cash into its own margin, so it cannot set a price.
- `roll_futures` derives both legs from `futuresMarkPriceCents` and `futuresQuoteCents` (`registry/advanced-systems.ts:1226-1239`).

## What works

No caller value can set an entry, exit or liquidation price. The dangerous aliases are enumerated centrally.

## What is broken

`buy_futures` (and `close_position`) silently drop a caller price without reporting it in `ignoredArgs`, unlike `open_option`/`settle_option`. An agent cannot tell whether its price was honoured.

## How to fix

Filter `IGNORED_SALE_PRICE_ARGS` against the input and return `ignoredArgs` in the result data of `buy_futures`, `close_position` and `roll_futures`.
