# Stage 1 - Identity, catalog and acquisition

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Livestock rejection | `buyLivestock` returns `USE_APIARY_TOOL` with `enablingTool: 'manage_bees action=establish'` for `speciesId === 'bees'` (`src/farmbench/tools/livestock/registry-livestock-sales.ts`) | source-verified |
| Apiary acquisition | `manage_bees` action `establish` in `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBees...`; catalog-gated by `max_colonies` (30) and `hive_value_cents` (25,000); books a debit `apiary` / credit `cash` pair; deterministic colony id with a high-water mark (`lat.md/tool-plumbing.md`, `src/farmbench/engine/apiary-gates.ts`) | source-verified (design + catalog) |
| Catalog | `src/farmbench/catalog/data/apiary/apiary.json`: max 30 colonies, hive value 25,000c, start population 20,000, health 80%, mite 0.1 | source-verified |

## Findings

None new. No livestock-path bypass was found: the bees branch short-circuits before cash or herd mutation.
