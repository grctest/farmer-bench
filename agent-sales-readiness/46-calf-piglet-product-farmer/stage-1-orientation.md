# Stage 1 — Orientation

Before selling young stock, the agent needs to see which saleable animals it owns and which catalog product id and price each maps to. `buildObservation` does expose herd identity (`id`, `speciesId`, `head`, `daysSinceBirth`, `newbornHead`) and generic profit opportunities, but it never surfaces a young-stock product id, a catalog quote, or an enabling tool for the sale. The agent must know `beef-calf` / `pork` out-of-band, so the read surface is only half-ready.

## What works

- `HerdObservation` publishes `id`, `speciesId`, `head` plus optional `daysSinceBirth`, `newbornHead`, `avgWeightKg`, `healthPct` (`src/farmbench/engine/observe.ts:268-297`) through `buildObservation`'s `herds` slice (`observe.ts:627`, assembled at `:1965-1979`). A cow-calf or piglet cohort is therefore visible by species and age. [[lat.md/livestock#Herds]]
- `buildObservation` publishes `opportunities` from `visibleProfitOpportunities(state)` (`src/farmbench/engine/observe.ts:1877,1972-1979`), with `MAX_OBSERVED_OPPORTUNITIES = 8` (`observe.ts:45`). The generic `herd` ("Feed, water and sell herd products", tool `manage_livestock`) and `livestock_processing` (tool `send_to_processing`) opportunities become relevant whenever a herd exists (`src/farmbench/engine/profit-opportunities.ts:132-155,359-373`).
- The public tool surface is reachable: `sell_product` is a registered markets-domain tool callable in M/A/E (`src/farmbench/tools/registry/markets.ts:1030-1039`), and its fallback schema exposes `product`, `product_id`, `qty`, `quantity`, `herd_id`, `channel`, `weightKg` (`src/farmbench/tools/input-schema-fallbacks.json#tools.sell_product`; [[lat.md/tool-domains#Schema fallbacks]]).
- Fixed-seed probe (seed 1) confirmed the dispatcher and observation path run: `createRun({seed:'1'})` → `createSession` → `invokeTool` returned real result objects for every call.

## What is broken or missing for an AI agent

- **No young-stock product or price in observation.** `HerdObservation` has no `productIds`, `catalogPriceCents`, or `saleable` fields (`observe.ts:268-297`), and `buildObservation` has no livestock-product quote view. The agent cannot discover that a `beef-calf` row exists at 150,000¢/head (`src/farmbench/catalog/data/products/livestock.json:115-129`) without reading the catalog out-of-band. [[lat.md/tool-catalog#Observation and memory]]
- **Opportunities name the wrong enabling tools.** `livestock_processing` advertises `send_to_processing` (`profit-opportunities.ts:151-154`), but the tool that actually mints the saleable lot is `process_livestock` (`src/farmbench/tools/registry/animal-care.ts:794-801`), and the tool that settles it is `sell_product`. Neither is named as an `enablingTool` in the observation.
- **No inventory view of saleable product lots.** At probe start, `sell_product product:'beef-calf' qty:1` returned `INSUFFICIENT_INVENTORY {availableQuantity:0}` even though the product row exists; no lot exists until `process_livestock` runs. Observation does not advertise this prerequisite.
- **Probe reproducibility note:** unlike the brief's predicted EIO failure, the `node_modules/.bin/bun` dispatcher probe succeeded on seed 1; all probe outcomes in this audit are real observations, not assumptions.

## How to fix

- Add `saleableProductIds`, `catalogPriceCents`, `catalogPriceUnit` and `saleableUnits` to `HerdObservation` (`observe.ts:268-297`), derived from `CULL_PRODUCT_BY_SPECIES` / `RAW_MEAT_COLLECT_PRODUCTS` plus the loaded product catalog, and populate them in `buildObservation`.
- Change the `livestock_processing` opportunity to `tool:'process_livestock'` and add a `livestock_product_sale` opportunity with `tool:'sell_product'` and a `requires` string that names the pre-minted lot, so an agent can follow the prerequisite chain.
- Expose current saleable product lots (productId, unit, quantity, grade, valueCents) in `buildObservation` so the agent can see that a lot must be minted before `sell_product` will settle.

## Evidence

Source-verified: `observe.ts:45,268-297,627,1877,1965-1979`; `profit-opportunities.ts:132-155,359-373`; `markets.ts:1030-1039`; `animal-care.ts:794-801`; `livestock.json:115-129`; `input-schema-fallbacks.json#tools.sell_product`. Seed-1 probe: `sell_product beef-calf` → `INSUFFICIENT_INVENTORY {availableQuantity:0}` at day 1; dispatcher reads and `createSession` succeeded (no EIO). See folder README.
