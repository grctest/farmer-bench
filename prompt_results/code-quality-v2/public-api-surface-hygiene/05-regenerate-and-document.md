# Step 5 — Regenerate and document

This document describes how the manifest is generated/checked, the current state of documentation/backlinks for the public surface, and the **text-only** documentation changes proposed in [`findings-and-fixes.md`](findings-and-fixes.md). No generator was run and no `lat.md/`/source file was edited.

## 5.1 Generator and check behavior (read-only)

- `scripts/generate-api-manifest.ts:9-24` — `manifest()` imports `../src/farmbench/index.ts`, takes `Object.keys(api).sort()`, and hashes with `canonicalHash`; `:26-27` serializes with two-space JSON + trailing newline; `:28-43` `--check` reads `src/farmbench/api-manifest.json` and fails if text differs; `:43-47` otherwise writes it.
- `scripts/check-api-barrels.ts:9-12` imports the four entry-point namespaces; `:24-31` computes name sets; `:34-49` fails when `public-engine.ts` ≠ `public/engine.ts` or `ops-surface.ts ⊄ index.ts`; `:51-52` reports counts.
- `package.json:47-49` defines `api:manifest`, `api:check`, `api:barrels`; `:15` includes `api:check` and `api:barrels` in the aggregate `check` chain. `package.json:29` points TypeDoc at `src/farmbench/index.ts`.
- Current committed manifest: `api-manifest.json:2` `schemaVersion: 1`, `:4-1010` 1007 names, `:1012` fingerprint `bd1cfa…`. Static comparison (step 1b) found it consistent with the barrels.

## 5.2 Documentation/backlink state

- `lat.md/public-api.md:9-11` documents the curated surface and now states the manifest "pins the generated runtime export names; exported types are documented via TypeDoc" — matches `scripts/generate-api-manifest.ts:18-23` and `package.json:29`.
- `lat.md/public-api.md:13-17` documents the discriminated envelope with links to `dispatcher.ts#ToolEnvelope`, `#ToolFailureData`, `#isSuccessfulEnvelope`, `#isFailedEnvelope`; verified in source (step 3).
- `lat.md/public-api.md:19-23` documents version constants; `:25-29` settings; `:31-35` logging — all verified reachable (step 1).
- `lat.md/api-barrels.md:11-29` documents the entry points, facets, domain, and ops groupings, including the pass-through aliases and the `ops.ts` aggregate — verified in step 2.
- `lat.md/scripts-and-tooling.md:29-31` documents `generate-api-manifest.ts` and the `check-api-barrels.ts` gate — matches `package.json:47-49`.
- `lat.md/code-quality-improvements.md:29-34` records the implemented fix: seven livestock + advisory helpers reachable from both engine entry points; manifest pins 1007 runtime exports; `api:barrels` gate in place; manifest remains runtime-only with types in TypeDoc.
- Narrow symbol links exist for the moved/stabilized symbols: `lat.md/api-barrels.md:17` links `engine/advisories.ts#advisorAdvice`, `engine/livestock-depth.ts#heatStressIndex`, `engine/livestock-ration.ts#heatFertilityFactor`.

## 5.3 Proposed documentation changes (TEXT ONLY, not applied)

- **R-01:** either commit a barrel generator for the `public/*.ts` "Generated" lists or re-label the headers as hand-maintained (e.g. `engine.ts:2`, `engine-core.ts:2`, `ops-config.ts:2`) and document manual curation in `lat.md/scripts-and-tooling.md#Calibration and release`.
- **R-03:** correct `src/farmbench/README.md:11` to say `public-engine.ts` is the engine-only entry point kept in sync with `public/engine.ts` by `bun run api:barrels`, and that consumers import `index.ts`.
- **R-04:** add a clarifying doc comment above `public/engine-markets.ts:73` noting the alias's distinct source module (`engine/storage-logistics.ts`) versus the bare `storageDecayBu` at `:23`.
- **R-05:** if `public/ops.ts` is to remain a supported path, extend `scripts/check-api-barrels.ts` to also assert its namespace equals `ops-surface.ts`.

No manifest regeneration was performed; because this is an analysis-only pass, the committed manifest was compared statically and left untouched.
