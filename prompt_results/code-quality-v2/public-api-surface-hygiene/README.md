# Public API surface hygiene — audit index

Analysis-only review of the curated `public/` barrels, generated manifest, tool envelopes, and provenance version constants. No code was changed.

## Evidence basis

- **Source-verified**: `index.ts`, `public-engine.ts`, `ops-surface.ts`, all `public/*.ts`, `scripts/generate-api-manifest.ts`, `scripts/check-api-barrels.ts`, `runner/dispatcher.ts#ToolEnvelope`, `version.ts`, `tools/registry.ts#exportToolSchemas`, `lat.md/public-api.md`, `lat.md/api-barrels.md`.
- **Runtime-probed**: `bun run api:check`, `bun run api:barrels`, `bun run check` (partial), in-memory manifest regeneration and byte comparison, `node_modules/.bin/lat check`.

## Documents

| File | Step |
|---|---|
| [01-inventory-exports.md](01-inventory-exports.md) | Inventory exports |
| [01b-barrel-to-manifest-comparison.md](01b-barrel-to-manifest-comparison.md) | Barrel-to-manifest comparison |
| [02-check-grouping.md](02-check-grouping.md) | Grouping |
| [03-discriminated-results.md](03-discriminated-results.md) | Discriminated envelopes |
| [04-hide-internals.md](04-hide-internals.md) | Internal hiding |
| [05-regenerate-and-document.md](05-regenerate-and-document.md) | Regeneration and docs |
| [06-validation.md](06-validation.md) | Gate outputs |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings |

## Verdict

**Consistent surface, stale prose.** The live API is coherent: 1,008 runtime exports match the checked-in manifest byte-for-byte, root/engine/ops barrel sets pass `api:barrels`, envelopes are genuine discriminated unions, and no internal module is `export *`-leaked. Remaining problems are documentation drift (facet counts and export count in three passages), a one-way barrel gate that cannot catch ops-surface shrinkage, and a schema-closure claim that is true for the provider projection but not for dispatch validation.
