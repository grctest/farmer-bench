# Stage 4 — Adjusted quote

The adjusted quote must actually be applied to the real supplier price on every path that charges the farmer. Current source confirms three live callers and a read-only preview, but the energy addend is identically zero on all of them, so the "adjusted" quote reflects only the commodity leg.

## What works

- `placeInputOrder` computes `shockQuotedCents` from the catalog base times the supply-shock multiplier (`src/farmbench/engine/input-market.ts:633-640`), applies the macro adjustment (`:652-656`), then a seeded supplier shock (`:661-677`) and bulk discount (`:679-708`) before charging `costCents`. The result state posts the ledger and schedules delivery (`:782-807`).
- The read tool `inputMarketQuote` mirrors the same chain (`src/farmbench/tools/registry/market-input-quote.ts:53-99,110-142`) so the previewed `unitPriceCents` matches the charged one for the deterministic (non-shock-draw) path.
- Refueling also applies the identical helper (`src/farmbench/engine/machinery.ts:843-854`), so a corn rally reaches fuel cost even though the energy coefficient does not.
- The formula clamps to at least 1 cent and rejects unsafe integers (`input-market.ts:100-109`). [[lat.md/enterprise-economics#Chains and sale paths]]

## What is broken or missing for an AI agent

- `energyMovePct` is omitted at all three call sites (`input-market.ts:652-656`, `market-input-quote.ts:72-76`, `machinery.ts:850-854`), so `(betas.commodity × move + betas.energy × 0)` is the entire adjustment. The published energy loadings have no effect on any quoted price.
- The adjusted quote is not attributed in the result: `inputMarketQuote` returns `priceMultiplier` and `commodityMovePct` (`market-input-quote.ts:118-120`) but no `energyMovePct`, `beta`, `priceIndex` or `baseSource`. An agent cannot distinguish a 10% commodity pass-through from a 25% supplier shock in the final number.
- `get_input_market` does not pass the seeded supplier-price-shock draw that `placeInputOrder` uses (`input-market.ts:661-677`), so a flagged supplier's previewed quote can differ from the charged quote. [[lat.md/validity#Calibration and performance]]

## How to fix

Thread a seeded energy move and echo `{commodityMovePct, energyMovePct, betaCommodity, betaEnergy, priceIndex, priceSource:'engine'}` from a single shared quoter used by both the read tool and `placeInputOrder`; have the read tool use the same seeded-shock helper (or explicitly label the preview as pre-shock). Add a cents-level fixed-seed regression comparing preview and charged quote.

## Evidence

- `src/farmbench/engine/input-market.ts:633-656,661-708,782-807`; `src/farmbench/tools/registry/market-input-quote.ts:53-142`; `src/farmbench/engine/machinery.ts:843-854`.
- Energy leg default and formula: `input-market.ts:91,94,103`; no fourth argument at any call site (retry-verified scan).
- Probe unavailable (EIO); source-verified only.
