# Step 1b — Barrel-to-manifest comparison

**Runtime-probed**: regenerated the manifest in memory (no file written) using the exact generator logic from `scripts/generate-api-manifest.ts` and compared it to `src/farmbench/api-manifest.json`.

```
manifest identical: true
export count: 1008
fingerprint: f26148c93a1078292e5e2cc094985192623d04bbc98aef1472e126835c9f583b
```

`bun run api:check` (the checked-in gate): `public API manifest matches 1008 exports`, exit 0.

`bun run api:barrels`: exit 0; compares runtime export-name sets of `index.ts`, `public-engine.ts`, `public/engine.ts`, `ops-surface.ts`. Its only checks are `engineOnlyExtra` / `engineFacetExtra` (bidirectional engine diff) and `opsExtra` (ops names missing from root) — see `scripts/check-api-barrels.ts:29-47`.

## Gaps in the comparison

1. **Manifest covers root only.** `generate-api-manifest.ts#manifest` imports only `../src/farmbench/index.ts`. A symbol removed from `ops-surface.ts` while still reachable from root (via the `public/runner.ts`-style aliases) is not reflected in the manifest and is not flagged by `api:barrels` (which checks only ops-only extras, not ops omissions).
2. **Types are invisible to the manifest.** `Object.keys(api)` sees runtime values only; exported types are documented through TypeDoc, as `lat.md/public-api.md#Public API` acknowledges. A removed type export cannot fail `api:check`.
3. **Stale prose count.** `lat.md/code-quality-improvements.md#Public API` still says "pins 1007 runtime exports"; current count is 1,008.

## Verdict

Barrel ↔ manifest consistency is **verified** for the root surface at this commit. The gate is one-way for the ops surface and blind to type-only exports; both are structural findings in `findings-and-fixes.md`.
