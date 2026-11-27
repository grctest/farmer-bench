# Stage 4 — Adjusted quote

WORKS for the commodity leg on the live order path..

## What works

- `placeInputOrder` applies catalog shock multiplier then `macroAdjustedUnitPriceCents` to `product.price_index` (`input-market.ts:687-710`), and applies the supplier standing multiplier and bulk tier afterwards (`:733-747`).
- `supplierQuotedUnitPriceCents` is the seeded +25% supplier event helper (`:191-213`); probed 500c → 625c.

## What is broken or missing for an AI agent

- Energy contribution is structurally zero here; the agent cannot profit from an energy view even though the beta table advertises one.

## How to fix

- Thread an energy move into this call and report the per-leg contribution in the order result.

## Evidence

- Runtime-probed: `macroAdjustedUnitPriceCents(500,"fertilizer",10)` = 518; with energy 10 = 530; `supplierQuotedUnitPriceCents(500,100,true,25)` = 625.
- Source-verified: `input-market.ts:687-747`.

Lens: Beta pass-through from commodity prices into input quotes, with a hard-coded zero energy leg.

Persona: Seed-1 agent tracking corn moves, reading beta-adjusted input quotes and deciding when selling still nets a profit after coupled input costs.
