# Step 1 — Inventory exports

## Root router

`src/farmbench/index.ts` re-exports **eleven** `public/` facets and owns no symbols: `catalog`, `config`, `core`, `engine`, `ops-config`, `persistence`, `providers`, `runner`, `season`, `tools`, `validity`.

## Narrow routers

- `src/farmbench/public-engine.ts` → seven engine facets (`engine-core`, `engine-finance`, `engine-livestock`, `engine-markets`, `engine-misc`, `engine-operations`, `engine-production`).
- `src/farmbench/ops-surface.ts` → five ops facets (`ops-config`, `ops-runner`, `ops-season`, `ops-tools`, `ops-validity`).
- `src/farmbench/public/ops.ts` → single `export * from '../ops-surface.ts'`; not in the root barrel.

## Alias barrels

`src/farmbench/public/runner.ts`, `season.ts`, `tools.ts`, `validity.ts` are one-line re-exports of the matching `ops-*` facet, so ops symbols are reachable from both groupings without duplicate declarations.

## Curation pattern (source-verified)

All 19 `public/*.ts` files use **named** re-exports from internal modules (e.g. `public/catalog.ts:3` `export { loadAnimalCatalog, parseAnimalCatalog } from '../catalog/animals.ts'`; `public/engine-core.ts:8` `advisorAdvice` from `../engine/advisories.ts`). No `export * from '../engine/...'` deep leak exists in any public barrel. This is the intended "curated, not mirror" design from `lat.md/api-barrels.md#Domain barrels`.

## Version constants

`src/farmbench/version.ts#VERSION` = `'0.1.0'`, `#ENGINE_VERSION` = `'0.1.0'`, `#SCHEMA_VERSION` = `1`; exported publicly via `public/ops-config.ts:9`. `tools/registry.ts#TOOL_SCHEMA_VERSION` = 1.

## Scale

`bun run api:check` reported **1,008 exports**; in-memory regeneration matches the checked-in manifest exactly (see `01b-barrel-to-manifest-comparison.md`).
