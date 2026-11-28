# Step 4 — Preserve contracts

All proposed repairs are behaviour-neutral by construction: they relocate declarations or change import paths, not physics, system order, or public API.

## Evidence

- **source-verified:** exported names currently flow from `forage.ts` (`FORAGE_STORAGE` at `:101`, `FORAGE_STORAGE_CAPACITY_KG` at `:115`, `ForageStorageId` at `:133`, `isForageStorageId` at `:137`); a re-export from `forage.ts` keeps those names reachable while the leaf becomes the definition site.
- **source-verified:** `CANONICAL_SYSTEM_ORDER` (`engine/tick.ts:26`) and `standardSystemNames` (`engine/systems.ts:144`) remain the single fixed set; no repair touches them.
- **source-verified:** `src/farmbench/public-engine.ts` and `src/farmbench/public/engine.ts` are checked for export-set divergence by `scripts/check-api-barrels.ts`, which is wired into `check`.

## Proposed work

After each relocation, run `bun run api:barrels`, `bun run api:check`, `bun run golden`, and `bun run reference:check`. Note that `golden` and `reference:check` are currently red for catalog/reference drift (see determinism audit D3/D4), so those two must be reconciled separately before they can attest to a relocation.
