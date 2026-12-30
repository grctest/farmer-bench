# Stage 1 — Catalog identity

## Claimed reality

The `tmr-ration` row loads with price, components and species scope from catalog
authority; a caller price is rejected.

## Trace

| Link | Where | Evidence class |
|---|---|---|
| Public tool (purchase) | `order_input` — `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` (order 51, schema `inputActionSchema('order_input')`) | source-verified |
| Public tool (mix) | `mix_tmr` — `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` (order 51.1, closed `inputSchema`, `additionalProperties: false`) | source-verified |
| Public tool (feed) | `manage_livestock action=feed` — `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` (order 81, `available: state.livestock.length > 0`, `prerequisite: 'livestock'`) | source-verified |
| Catalog row | `src/farmbench/catalog/data/products/feed.json` `tmr-ration`: `category: feed`, `base_price.amount_cents: 45`, `unit: kg`, `price_index: null`, `supplier_id: null`, notes "Made on-farm with mix_tmr" | source-verified |
| Catalog schema | `src/farmbench/catalog/products.ts#ProductCatalogSchema` (`supplier_id` is `string \| null`, line 86); `parseProductCatalog` validates; bundle assembly rejects dangling non-null supplier refs (`src/farmbench/catalog/loader.ts:647`) | source-verified |
| Species scope | `src/farmbench/catalog/data/animals/animals.json` `dairy_cow.feed` includes `tmr-ration`; `src/farmbench/engine/livestock-ration.ts#SPECIES_RATIONS.dairy_cow` (`required: ['tmr-ration']`, `substitutes: ['hay','silage','cattle-grain','mineral-mix']`) | source-verified |
| Required components | `src/farmbench/engine/livestock-ration.ts#TMR_COMPONENTS` = `['hay','silage','cattle-grain','mineral-mix']` | source-verified |
| Caller price authority | `order_input` handler never reads a price argument; `placeInputOrder` prices from `product.base_price.amount_cents` + catalog quote (`src/farmbench/engine/input-market.ts#placeInputOrder`) | source-verified |
| Availability | `mix_tmr` is in `LIVESTOCK_ONLY_TOOLS` (`src/farmbench/tools/registry.ts:1086`) and is hidden until `hasDomain(state, 'livestock')`; `manage_livestock` requires a live herd; `order_input` is phase `M/A/E` and always registered | source-verified |

## Evidence matrix

| Gate | Result | Evidence | Evidence class |
|---|---|---|---|
| Exactly one catalog row | yes — one `tmr-ration` row in `feed.json` | `catalog/data/products/feed.json:101` | source-verified |
| Catalog price present | yes — 45 cents/kg, provenance `estimate`/`low` | `feed.json:105-112` | source-verified |
| Components published | yes — `TMR_COMPONENTS` (engine constant, not catalog) | `livestock-ration.ts:92-98` | source-verified |
| Species scope published | yes — `animals.json` `dairy_cow.feed`; `SPECIES_RATIONS.dairy_cow` | `animals.json:119`, `livestock-ration.ts:84-89` | source-verified |
| Default supplier resolves | **no** — `supplier_id: null`; `order_input` with no `supplier` returns `UNKNOWN_ID` | `inputs.ts:179-188`, `feed.json:110` | source-verified |
| Caller price ignored | yes (handler reads no price key); price-like args are schema-admitted but not echoed in `ignoredArgs` | `inputs.ts:166-461` | source-verified |
| Schema completeness for `mix_tmr` | yes — all lot/kg keys + pad/weather keys declared and closed | `inputs.ts:606-648` | source-verified |
| `order_input` schema completeness | yes — generated fallback keys include `product`, `quantity`, `supplier` | `input-schema-fallbacks.ts#fallbackArgKeysFor`, `schema-extras.ts#schemaWithExtraArgs` | source-verified |

## Observation and observability

- `get_observation` exposes `tmrMixing.lots[]` (lotId, components, grainSharePct,
  calibrationDebitPct, pad/weather flags) when a `tmr-ration` lot with `tmrMix`
  exists — `src/farmbench/engine/observe.ts:5527-5552`, included at `observe.ts:6049`.
- `get_inventory` reads the lot catalog product id as `tmr-ration`.

## Ledger effect

None at catalog load. A purchase posts `prepaid_expenses`/`cash`
(`src/farmbench/engine/input-market.ts:919-931`); a mix posts fuel/wear
(`inputs.ts:1008-1039`).

## Verdict

**Partially functional.** The row is single, priced, scoped to dairy and the
component list is published by the engine; but the row is not purchasable by
product id alone (`supplier_id: null`) and the component list is engine-side
rather than catalog data. See TMR-03 in
[findings-and-fixes.md](findings-and-fixes.md).

## Next enabling tool

`mix_tmr` (complete path) or `order_input` with an explicit feed supplier such
as `feed_mill`/`coop_standard` (catalog purchase path).

