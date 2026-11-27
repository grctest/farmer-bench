# Step 1 — Anchor inventory

| Anchor | Producer (source-verified) | Checked by |
|---|---|---|
| `VERSION` = `'0.1.0'` | `src/farmbench/version.ts:4`; CLI help/version at `cli.ts:17,83` | `scripts/release-check.ts:40-46` vs `package.json` and `release-manifest.json` |
| `ENGINE_VERSION` = `'0.1.0'` | `version.ts:6`; stamped at `season/attempt.ts:352` (`engineBuildHash`) and `:353` (`cliRunnerIdentity`) | `release-check.ts:50-52` vs release manifest |
| `SCHEMA_VERSION` = `1` | `version.ts:8` | `release-check.ts:53-55`; `persistence/run-store.ts#openRunStore` gates newer stores |
| `CANONICAL_VERSION` = `1` | `core/canonical.ts:8`; prefix in `canonicalHash` line 41 and dispatcher line 582 | golden/determinism tests |
| `TOOL_SCHEMA_VERSION` = `1` | `tools/registry.ts:208`; stamped by `#exportToolSchemas:820` | tool docs generator `scripts/docs_tools.ts` |
| Exported tool schemas | `tools/registry.ts#exportToolSchemas` (cached `SCHEMA_CACHE`) | `scripts/check-security.ts` (exit 0) |
| API manifest | `scripts/generate-api-manifest.ts`: sorted `Object.keys(index.ts)` + `canonicalHash` | `bun run api:check`, `bun run api:barrels` |
| Provenance | `runner/results.ts#buildResultProvenance` (lines 549-583) | `#validateResultProvenance`, `#resultProvenanceFingerprint`, `#verifySealedRunResultRecord` |
| Adapter drift | `validity/bundles.ts#detectAdapterDrift` (lines 85-114) | **only** `tests/unit/validity/scoring-validity.test.ts:412`; no production caller found |

## Production of each projection

- The manifest is generated from the **root barrel only** (`scripts/generate-api-manifest.ts:14-18`); types are invisible to it.
- Provenance inputs are assembled deterministically at `season/attempt.ts:348-359`: `rulesHash = canonicalHash(runConfig)`, `catalogHash` from the loaded catalog, `scoringHash = SCORING_POLICY_HASH`, `engineBuildHash = ENGINE_VERSION`, plus model settings JSON.
- Adapter drift compares six dimensions and sets `requiresNewEntry` when any change — but see step 4 for wiring.
