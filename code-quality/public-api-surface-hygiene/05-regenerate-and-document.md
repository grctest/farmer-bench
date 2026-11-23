# Step 5 — Regenerate and document (proposed, not applied)

This step describes the exact curation that should be applied in a follow-up implementation request, and how it must be documented. **Nothing here was executed against the repository.** The manifest generator was deliberately not run because `scripts/generate-api-manifest.ts:44` calls `writeFileSync(MANIFEST_PATH, text)`; only its `--check` mode was used as read-only evidence.

## 5.1 Proposed surface changes (see findings-and-fixes.md for full detail)

1. **F-01 (High):** add the seven livestock stress names to the value list in `src/farmbench/public/engine.ts` (near the existing livestock exports `pollinationContribution`, `updateColony`, `productionEstimate`, `updateLivestock` at `:711,871-872`), so `index.ts` publishes the same engine surface as `public-engine.ts`. Do not remove them from `engine-livestock.ts` or `public-engine.ts`.
2. **F-02 (Medium):** add `advisorAdvice` and `standingRating` to `public-engine.ts` and to an engine facet (currently they exist only as a direct `public/engine.ts:8-11` import from `engine/advisories.ts`), so both documented top-level engine entry points agree.
3. **F-05 (Low):** rename/re-scope documentation for `public/config.ts` (logging) versus `ops-config.ts` (settings + version) rather than moving symbols; moving `loadSettings` out of `ops-config.ts` would break `index.ts:8` and is not proposed.
4. **F-06 (Low):** document `public/ops.ts` and the thin domain aliases as pass-through shims in `lat.md/api-barrels.md`; no code move proposed.

## 5.2 Manifest regeneration procedure (for the implementer)

After 5.1 items 1-2 land:

1. Run `bun run api:manifest` (script `generate-api-manifest.ts`, no flag → write mode at `:43-47`). It imports `index.ts`, sorts `Object.keys`, and writes `schemaVersion`, `exports`, and `fingerprint = canonicalHash(exports)` (`:14-23,27`).
2. Expect `exports.length` to grow from **1000** to **1007** (the seven F-01 names; F-02 additions are already in `index.ts`, so they add nothing to the manifest). The fingerprint will change from `66ec2dfc125acd1d598f2620efe9c8cb42844b84c180f9ce962959641e6510d4`.
3. Run `bun run api:check` and require `public API manifest matches 1007 exports` with exit 0. Review the `api-manifest.json` diff in the same PR; the manifest is the reviewable API-change signal.
4. Treat removal of any export as a deliberate, documented decision: a PR that shrinks the export list must state the removed symbol, its last consumer, and the migration path. `bun run unused-exports` must not be used as justification to drop a supported export (scope guardrail; the baseline at `scripts/unused-exports-baseline.json` holds 244 accepted unused exports precisely so internal disuse does not drive surface removal).

## 5.3 `lat.md/` link updates (proposed)

- `lat.md/api-barrels.md:17` lists the seven engine facets as whole-file links. After F-01/F-02, add narrow symbol links for the moved/added surface, e.g. `[[src/farmbench/engine/livestock-depth.ts#heatStressIndex]]`, `[[src/farmbench/engine/livestock-ration.ts#heatFertilityFactor]]`, `[[src/farmbench/engine/advisories.ts#advisorAdvice]]`. This follows the AGENTS.md link-specificity rule (prefer `src/path/to/file.ts#symbol` when prose names a symbol).
- `lat.md/public-api.md:11,17` names `index.ts`, `ops-surface.ts`, `engine.ts`, `season.ts`, and `ops-runner.ts` as whole-file links; add narrow links for the `ToolEnvelope` cluster only if the prose names those symbols (it currently does — e.g. `dispatcher.ts#ToolEnvelope` is already narrow at `:17`).
- `lat.md/scripts-and-tooling.md:29` links `generate-api-manifest.ts` as a whole file; narrow to `[[scripts/generate-api-manifest.ts#manifest]]` if documenting the generator function specifically.
- Do not edit the generated AGENTS.md or the `lat-md` SKILL.md (AGENTS.md ownership rule).

## 5.4 Documentation of deliberate surface changes

Per the spec, note any deliberate change with a narrow `src/path/to/file.ts#symbol` link. The proposed notes are: F-01 → `[[src/farmbench/public/engine.ts]]` plus the seven narrow engine symbol links; F-02 → `[[src/farmbench/public-engine.ts]]` plus `[[src/farmbench/engine/advisories.ts#advisorAdvice]]`; F-03 (manifest type coverage) → `[[src/farmbench/api-manifest.json]]` and `[[scripts/generate-api-manifest.ts#manifest]]`. These notes belong in `lat.md/public-api.md#API surface` and `lat.md/api-barrels.md#Engine facets` at implementation time, not in this read-only audit.
