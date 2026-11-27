# Stage 7 — Caller-price rejection

WORKS: engine quote authoritative; schema noise remains..

## What works

- `placeInputOrder` derives unit price from catalog/index/shock/standing state and reports `ignoredArgs` for caller `supplierStockUnits` (`input-market.ts:618-619,948`).
- Sale paths use `IGNORED_SALE_PRICE_ARGS` (`markets.ts:113-130`) and `spotQuoteForLot` (`:721-791`).

## What is broken or missing for an AI agent

- There is no caller-supplied macro price to reject on the quote tools, but the raw schema JSON still exposes `priceCents` for `sell_spot`; generated TS filter removes it (`input-schema-fallbacks.ts:881-899`).

## How to fix

- Regenerate raw JSON from the generated filter; keep the engine-derived quote as the only authority.

## Evidence

- Source-verified: `input-market.ts:618-619,948`; `markets.ts:113-130,721-791`; `input-schema-fallbacks.ts:881-899`.

Lens: Beta pass-through from commodity prices into input quotes, with a hard-coded zero energy leg.

Persona: Seed-1 agent tracking corn moves, reading beta-adjusted input quotes and deciding when selling still nets a profit after coupled input costs.
