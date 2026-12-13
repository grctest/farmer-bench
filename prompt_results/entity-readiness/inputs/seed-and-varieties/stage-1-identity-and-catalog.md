# Stage 1: Identity and catalog

Entities `seed-*` / variety ids. Setup: seed 42 · current ruleset (`realism_v1`) · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Seed SKUs | `seed.json` holds 19 products: 17 crop seeds plus `plug-cut_flowers`/`plug-sunflower_flowers`, all with catalog prices and `low` provenance (`src/farmbench/catalog/data/products/seed.json`). | source-verified |
| Variety rows | `varieties.json` holds 13 rows with `crop_id`, `maturity_offset_days`, `yield_potential_pct`, `disease_resistance_pct`, `seed_cost_premium_pct` and `estimate`/low provenance (`src/farmbench/catalog/data/varieties/varieties.json`). | source-verified |
| Engine varieties | `VARIETIES` has 14 rows across 9 crops (`src/farmbench/engine/varieties.ts:30-186`). | source-verified |
| Validated | `parseProductCatalog`/`parseVarietyCatalog` validate through the shared Ajv instance and reject duplicate variety ids (`src/farmbench/catalog/products.ts#parseProductCatalog`; `src/farmbench/catalog/varieties.ts:24-39`). | source-verified |
| Price authority | Seed price = catalog `base_price` × state multipliers, plus the variety premium/discount encoded at purchase (`src/farmbench/engine/input-market.ts:661, 751-831`; `src/farmbench/tools/registry/inputs.ts:232-263`). Caller price keys never enter. | source-verified |
| Reachable | `order_input` (`src/farmbench/tools/registry/inputs.ts:158-165`) and `plant_field` are phase-gated only. | source-verified |
| Realism table | `realism/seed_skus.json` is a stub: one placeholder rule `{ value: true }` with `estimate`/low provenance (`src/farmbench/catalog/data/realism/seed_skus.json`). | source-verified |

## Trace

- Public tools/schemas: `order_input`, `plant_field`, `get_seed_population_guide`, `get_crop_guide`.
- Loaders: `loadVarietyCatalog`/`parseVarietyCatalog` (`src/farmbench/catalog/varieties.ts:18-39`).
- Engine tables: `VARIETIES` (`src/farmbench/engine/varieties.ts:30-186`), seed count rows and bands (`src/farmbench/catalog/seed-populations.ts:68-183`).
- Persisted state: seed lots carry `seedLot` metadata; varieties are encoded in lot product ids (`src/farmbench/catalog/varieties.ts:66-83`).

## Findings

- **S-2 (Low):** the seed-SKU realism table is a stub, so no SKU-level realism parameters are actually published (`src/farmbench/catalog/data/realism/seed_skus.json`).

## Stage verdict

**Pass** (catalog identity and pricing are real; the stub table is a Low gap).
