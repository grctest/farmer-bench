# Published-contract drift — audit index

Analysis-only audit of drift between source constants, exported tool schemas, generated manifest, and provenance fields. No code was changed.

## Evidence basis

- **Source-verified**: `version.ts`, `tools/registry.ts#exportToolSchemas`, `scripts/generate-api-manifest.ts`, `scripts/check-api-barrels.ts`, `scripts/release-check.ts`, `runner/results.ts#buildResultProvenance/#buildLeaderboard`, `validity/bundles.ts#detectAdapterDrift`, `season/attempt.ts:348-353`, `core/canonical.ts`, plus cited `lat.md` sections.
- **Runtime-probed**: in-memory manifest regeneration vs checked-in file; `bun run api:check`, `bun run api:barrels`, `bun run release-check`, `bun run reference:check`, `node_modules/.bin/lat check`.

## Documents

| File | Step |
|---|---|
| [step-1-anchor-inventory.md](step-1-anchor-inventory.md) | Anchor inventory |
| [step-2-generated-determinism.md](step-2-generated-determinism.md) | Generated determinism |
| [step-3-version-parity.md](step-3-version-parity.md) | Version parity |
| [step-4-adapter-drift.md](step-4-adapter-drift.md) | Adapter drift |
| [step-5-validation.md](step-5-validation.md) | Validation |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings |

## Verdict

**Artifacts are deterministic and gates pass, but two published claims are unenforced.** The manifest regenerates byte-identically (1,008 exports) and release versions match, yet `ENGINE_VERSION` does **not** change replay/state hashes as `lat.md/public-api.md` claims — it only enters provenance. More importantly, `detectAdapterDrift` has no production caller: `buildLeaderboard` groups records solely by `[provider, modelKey]`, so rules/settings/scoring drift inside one model row is not detected. Both are documentation-vs-implementation gaps rather than current data corruption.
