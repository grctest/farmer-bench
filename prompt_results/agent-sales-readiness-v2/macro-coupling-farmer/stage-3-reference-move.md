# Stage 3 — Reference move

WORKS: seeded move from the real evening close..

## What works

- `stepMarketPrices` runs only on evening phase and is idempotent per day (`markets.ts:459-534`); `createMarketSystem` calls it with the system seed and clock (`market-system.ts:234-240`).
- `commodityReferenceMovePct` returns `(marketPriceCents - profileBase)/profileBase*100` with guards for zero/negative/non-finite inputs (`input-market.ts:81-94`).

## What is broken or missing for an AI agent

- The reference base is the catalog/fallback profile value, not the FSA calibrated reference; a price-spike overlay can also shift `pricesCents` after the close, so the "evening close" used by coupling may include an event bump.

## How to fix

- Pin the coupling reference to a named constant and read a stored last-close value rather than the overlay-adjusted price.

## Evidence

- Source-verified: `markets.ts:459-534`; `market-system.ts:234-276`; `input-market.ts:81-94`.
- Runtime-probed: `commodityReferenceMovePct(506,460)` = 10.

Lens: Beta pass-through from commodity prices into input quotes, with a hard-coded zero energy leg.

Persona: Seed-1 agent tracking corn moves, reading beta-adjusted input quotes and deciding when selling still nets a profit after coupled input costs.
