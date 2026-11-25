# Stage 5 — Market system wiring

The market system that steps prices each day must have a live caller in the canonical tick for a full 365-day (1460-tick) run.

## What works

- `[src/farmbench/engine/market-system.ts#createMarketSystem]` (`market-system.ts:123-614`) calls `stepMarketPrices` on every phase tick (`:159-165`); the close is written to `state.market.pricesCents` and `basePricesCents` (`markets.ts:432-437`).
- It is assembled unconditionally by `[src/farmbench/engine/systems.ts#createStandardSystems]` (`systems.ts:193`) and named in `standardSystemNames` (`:149`); `runTick` rejects divergent system sets (`[[lat.md/simulation#Tick ordering]]`). Facade and dispatcher share those options (`facade.ts`, `dispatcher.ts:383-393`).
- Night-only settlement inside the same system (contracts, futures, limit orders, storage shrink, delivery standing) runs at `market-system.ts:247-256`.

## What is broken or missing for an AI agent

- None for this lens: the suspected "no live nightly caller" seam is disproven in current source. The only wiring caveat is that price stepping itself is evening-only (`markets.ts:377`), which is intentional for a close-based path.
- Engine-only callers that construct `createMarketState()` directly (`market-system.ts:149`) fall back to hard-coded prices rather than catalog values (Stage 4).

## How to fix

- Preserve the canonical wiring; when adding pricing catalog options, thread them into both `createStandardSystems` and the `createMarketState()` fallback at `market-system.ts:149`.

## Evidence

- `market-system.ts:123-165,247-256`; `systems.ts:136-153,157-211`; `tick.ts:26-40`; `dispatcher.ts:383-393`; `markets.ts:377,432-437`.
- `[[lat.md/simulation#Phase clock]]`; probe unrun (EIO) — wiring verified by caller chain and committed tests.
