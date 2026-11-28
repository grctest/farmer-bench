# Step 1 — Inventory exports (current source)

Evidence: **[SRC]** for file reads, **[RT]** for gate output, **[ART]** for manifest values.

- `src/farmbench/index.ts:4-14` re-exports **11** `public/` facets: catalog, config, core, engine, ops-config, persistence, providers, runner, season, tools, validity. [SRC]
- `src/farmbench/public-engine.ts` narrows to 7 engine facets; `src/farmbench/ops-surface.ts` narrows to 5 ops facets. [SRC]
- Top-level `public/*.ts` files: 11 root facet barrels, 7 engine facets, 5 ops facets, plus aggregate `public/ops.ts` (`export * from '../ops-surface.ts'`). [SRC]
- `bun run api:barrels`: **PASS — 1011 root, 671 engine, 163 ops exports**. [RT]
- `src/farmbench/api-manifest.json`: `exports.length === 1008`, `fingerprint f26148c9…` (schemaVersion present). [ART]
- `bun run api:check`: **FAIL — `public API manifest is out of date`**. [RT]

Conclusion: the live surface has grown by three root exports since the manifest was committed. The generated artifact must be regenerated in an authorized change; this audit does not run the generator (it writes to a tracked file).
