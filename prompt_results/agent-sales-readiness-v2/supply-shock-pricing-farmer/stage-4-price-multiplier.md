# Stage 4 — Price multiplier

WORKS for inputs; CONFIRMED GAP for output commodities..

## What works

- `supplyShockPriceMultiplier` multiplies active records of the same category, honours product filters and floors at 1 (`src/farmbench/engine/supply-shocks.ts:109-128`).
- The live order path applies it to `product.base_price.amount_cents` before macro adjustment (`src/farmbench/engine/input-market.ts:687-694`); the read tool mirrors the same derivation (`src/farmbench/tools/registry/market-input-quote.ts:65-77`).

## What is broken or missing for an AI agent

- The function accepts an arbitrary category string; with no catalog rows for an output category it returns 1, so no output-commodity shock can re-quote a sale.
- Multipliers floor at 1, so an "oversupply" shock can never lower a price; the `oversupply` arm of the published lens is a synthetic spot-price change, not a shock.

## How to fix

- Add an output-commodity catalog category and wire the multiplier into `spotQuoteForLot`; add a below-1 multiplier path if oversupply must be expressible.

## Evidence

- Source-verified: `supply-shocks.ts:109-128`; `input-market.ts:687-694`; `market-input-quote.ts:65-77`; `catalog/data/supply-shocks/shocks.json`.
- Runtime-probed: active fertilizer record → multiplier `1.8`; category `output_commodity` → `1`.

Lens: Input-side supply shocks re-quote fuel and fertilizer while output-commodity shocks may be absent.

Persona: Seed-1 agent watching fuel/fertilizer shocks, re-quoting inputs and choosing which enterprise to sell and when; no genetics or fancy agronomy.
