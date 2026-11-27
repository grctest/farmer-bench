# Stage 4 — Price multiplier

The re-quote helper must actually re-price the affected input, and the catalog must include the output-commodity shocks the persona needs.

## What works

- `[src/farmbench/engine/supply-shocks.ts#supplyShockPriceMultiplier]` (`supply-shocks.ts:109-128`) multiplies active shocks for a category (optionally filtered by `affectedProductIds`) and floors at 1; it is consumed by `placeInputOrder` (`input-market.ts:633-640`) and the shared diesel quote (`machinery.ts:836-841`). `[[lat.md/events-markets#Supply shocks and competitors]]`
- The catalog carries meaningful re-quotes: `shock-fuel-rationing` `price_multiplier:1.5`/`rationing_pct:60`, `shock-fertilizer-spike` `1.8`/`75`, plus parts/grid/bridge/broadband entries (`catalog/data/supply-shocks/shocks.json:5-99`).

## What is broken or missing for an AI agent

- The catalog is **input/infrastructure-only**: there is no output-commodity category and no `seed` shock (`shocks.json:5-99`). `counterpartySalePriceCents`/`settledLotPriceCents` contain no shock factor (`market-system.ts:890-904`; `market-sale-paths.ts:101-194`).
- `[src/farmbench/engine/market-rhythm.ts#supplyShockReadContext]` now explicitly returns `context:'input-cost'`, `salePriceEffect:'none'` (`market-rhythm.ts:202-228`), and the `get_supply_shocks` tool description states shocks do not affect crop sale prices (`advanced-systems.ts:231-232`). The suspected dead seam is therefore confirmed **and now documented as intentional**; the persona's "shock-adjusted sale value" is unreachable by construction.

## How to fix

- Either add catalog entries with an output-commodity category and provenance and apply a bounded shock factor inside `counterpartySalePriceCents`/`settledLotPriceCents` (preserving caller-price rejection), or formally re-scope the persona to input-cost context only and correct the sales prompt.

## Evidence

- `supply-shocks.ts:109-128`; `input-market.ts:633-640`; `machinery.ts:836-841`; `shocks.json:5-99`; `market-rhythm.ts:194-231`; `advanced-systems.ts:223-247`; `market-system.ts:890-904`; `market-sale-paths.ts:101-194`.
- Probe unrun (EIO); input-only design verified by catalog + tool code.
