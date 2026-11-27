# Stage 6 — Caller-price rejection

Caller prices are rejected consistently across the live sale surfaces. `sell_spot` fails closed with a dedicated code, and a resting limit order's caller price is only a crossing threshold — the fill executes at the engine quote. No caller price can mint cash on either surface.

## What works

- `IGNORED_SALE_PRICE_ARGS` (`src/farmbench/engine/markets.ts:91-102`) enumerates `priceCents`, `price`, `price_cents`, `priceCentsPerUnit`, `price_per_unit`, `salePriceCents`, `premiumCents`, `premiumCentsPerUnit`, `underlyingPriceCents`, `markCents`, `markValueCents`.
- `sell_spot` calls `attemptedSpotPriceArgs` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:98-100`) and rejects any hit with `INVALID_SALE`, `rejectionCode: 'CALLER_PRICING_IGNORED'` and the offending field (`:132-143`). [[lat.md/tool-domains#Result codes]]
- The limit fill executes at `quoteCents = marketPrice(market, crop)` (`src/farmbench/engine/market-system.ts:937`), requiring only `quoteCents >= limitCents` (`:943`); the caller's `amountCents` never becomes the executed price (`:965-972`).
- `place_limit_order` stores the caller value under `amountCents` (`src/farmbench/tools/registry/markets.ts:255`) and reports `cashEffectCents: 0` (`:269`), so a forged price cannot post cash at placement.

## What is broken or missing for an AI agent

- A caller limit price that is **too high** silently prevents any fill; that is safe but opaque — the result carries `crossing` in observation (`observe-views.ts:473`) but no rejection at placement explaining that the limit is unreachable.
- The `premiumCents` alias is in the ignored list, so a caller attempting to add a limit-order premium gets a rejection from `sell_spot` but only a stored threshold from `place_limit_order`; the two surfaces use different feedback conventions.

## How to fix

- Validate at `place_limit_order` that `priceCents` is within a published band around the current engine quote and return a `rejected` code with `engineQuoteCents` when it is not, without changing the engine-authoritative fill price.
- Use `IGNORED_SALE_PRICE_ARGS` (or a shared rejection helper) on both surfaces so the agent sees one error vocabulary.

## Evidence

Source-verified: `markets.ts:91-102`; `markets-tool-sell-spot.ts:98-100,132-143`; `market-system.ts:937,943,965-972`; `markets.ts:255,269`; `observe-views.ts:473`. Runtime probe unavailable (EIO), see folder README.
