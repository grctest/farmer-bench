# Stage 3 — Initial margin

Opening a position must debit real cash into margin. Current source confirms a balanced posting on the live `buy_futures` tool with a cash resync, so the suspected "cosmetic margin" seam does not hold.

## What works

- `FUTURES_INITIAL_MARGIN_RATE = 0.08` (`src/farmbench/engine/markets.ts:71-72`) and `buy_futures` computes `marginCents = max(1, round(notional × rate))` from the engine term-structure entry (`src/farmbench/tools/registry/markets.ts:735-739`). Insufficient cash returns `INSUFFICIENT_FUNDS` before any mutation (`:740-746`).
- The posting is `margin` debit / `cash` credit with `finance.cashCents` rebuilt from `accountBalanceCents(ledger,'cash')` (`src/farmbench/tools/registry/markets.ts:773-789,792-798`). The position is then appended and the result echoes `notionalCents`, `quoteSource:'engine-term-structure'` and spot (`:800-809`).
- `buy_futures` is registered in the markets group (`src/farmbench/tools/registry/markets.ts:679`, group spread at `src/farmbench/tools/registry.ts:147`). [[lat.md/finance#Ledger]]

## What is broken or missing for an AI agent

- The tool description still says "4% maintenance" (`src/farmbench/tools/registry/markets.ts:683-684`), while the live maintenance rate is 0.06 (`src/farmbench/engine/markets.ts:78-79`). An agent sizing a hedge from the published 4% will mis-estimate call risk.
- No `dry_run` preview exists for `buy_futures` (the DRY_RUN_DOMAINS set covers machinery/labor/markets/finance, but the entry itself is a direct mutation), so the agent cannot preview the exact margin debit before committing. [[lat.md/tool-domains#Dry run]]

## How to fix

Correct the tool description to 6% and align the docstring at `src/farmbench/engine/market-system.ts:825-828`; add a state-derived `marginCents` preview to `get_futures_positions`/`get_market_offers` or a `dry_run` path so the agent can size the hedge.

## Evidence

- `src/farmbench/engine/markets.ts:71-79`; `src/farmbench/tools/registry/markets.ts:683-684,735-746,773-809`; `src/farmbench/tools/registry.ts:147`; `src/farmbench/engine/market-system.ts:825-828`.
- Committed scenario uses `buy_futures` successfully (`docs/reference/scripted-year-baseline.json:106-110`), though no runtime probe was reproduced here.
