# Stage 6 — Live wiring

WORKS: three live callers, but energy omitted at all three..

## What works

- `macroAdjustedUnitPriceCents` has callers in `input-market.ts:706`, `tools/registry/market-input-quote.ts:73` and `engine/machinery.ts:1178`; `commodityReferenceMovePct` additionally in `tools/registry/markets.ts:1470`.
- Input orders and quotes are reachable through `place_input_order` and `get_input_market` dispatcher tools.

## What is broken or missing for an AI agent

- `machinery.ts` also computes a commodity move from the corn close, so equipment quotes inherit the same single-leg coupling; no energy leg anywhere.
- A published helper with no caller check: `supplierQuotedUnitPriceCents` has one caller (input-market.ts:724) — live.

## How to fix

- Centralize the two-leg move computation in one helper used by all four call sites.

## Evidence

- Source-verified: recursive search results above; `markets.ts:1450-1499` registers the read tool.

Lens: Beta pass-through from commodity prices into input quotes, with a hard-coded zero energy leg.

Persona: Seed-1 agent tracking corn moves, reading beta-adjusted input quotes and deciding when selling still nets a profit after coupled input costs.
