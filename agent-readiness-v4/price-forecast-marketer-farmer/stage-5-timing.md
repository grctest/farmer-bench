# Stage 5 — Timing (v4)

## Intended behavior

`prompts/44` §3.5 requires report-day price steps, seasonal factors, cash-bid cadence, delivery-window discipline and competitor/shock context to inform the sale day.

## Current state

**Works (PFM-10/PFM-14 fixed, PFM-05 now fixed).** All four report days fire once at Night with real price steps and notices (`src/farmbench/engine/market-rhythm.ts:1-30,78,99-103`; `src/farmbench/engine/finance-system.ts:121`); probe-confirmed cattle/hog price keys mean the day-210 `livestock_on_feed` report now moves a price (`src/farmbench/engine/markets.ts:248-259`). Seasonal profiles and volatility are in `src/farmbench/engine/markets.ts:272-304`; delivery-window misses penalize buyer standing deterministically (`src/farmbench/engine/market-system.ts:537-594`).

**Broken/missing.** PFM-09 still-open: `supplyShockPriceMultiplier`/`rationedSupplyQuantity` are used only in input ordering (`src/farmbench/engine/input-market.ts:593,610`), and `counterpartySalePriceCents` (`src/farmbench/engine/market-system.ts:885`) ignores shocks; competitor arena publishes contractor capacity, not price (`src/farmbench/engine/competitor-arena.ts:203-220`). PFM-07 still-open: no next-report or bid-path view in observation. Night step and seasonal factors source-verified, runtime not re-probed.

## Fix

Apply an active shock factor in `counterpartySalePriceCents` (or relabel the reads), and surface `nextReports`/`latestBid` in `marketReport`.

## Verdict

Report-day timing is real, including the previously dead day-210 report; shock/competitor context still cannot change a sale price.
