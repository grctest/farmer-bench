# Stage 2 — Beta table — macro-coupling farmer

**Status: PARTIAL — the named zero-energy seam survives at every caller.**

## What works
- `MACRO_COUPLING_BETAS` (`engine/input-market.ts:58-65`) is a real table: `fertilizer {commodity:0.35, energy:0.25}`, `chemical {0.2,0.15}`, `diesel {0.1,0.6}`, `feed {0.45,0.05}`. (**source-verified**)
- `macroAdjustedUnitPriceCents` (`:101-124`) accepts both legs, floors at 1 cent, and passes unknown indices through unchanged. (**source-verified**)

## Broken / missing
- `energyMovePct` defaults to 0 and every production caller omits it: `engine/input-market.ts:706-710`, `tools/registry/market-input-quote.ts:73-77`, `engine/machinery.ts:1178-1182`. The 0.6 diesel energy beta and 0.25 fertilizer energy beta are advertised but never exercised. Probe: `macroAdjustedUnitPriceCents(1000,'diesel',10) → 1010` vs explicit energy 10 → `1070`. (**source-verified** + **runtime-probed**)
- `commodityReferenceMovePct`'s doc comment still says the energy leg "prices at 0 pending the energy ticker" (`input-market.ts:76-80`), confirming the seam is deliberate, not accidental. (**source-verified**)

## Fix
- Define a seeded energy reference (e.g. a diesel/energy index close) and thread `energyMovePct` to all three callers; expose per-leg contribution cents in the quote so an agent can audit the adjustment.

## Evidence
- `engine/input-market.ts#MACRO_COUPLING_BETAS`, `#macroAdjustedUnitPriceCents` with callers `#placeInputOrder` (order path), `tools/registry/market-input-quote.ts#inputMarketQuote`, `engine/machinery.ts` fuel path.
