# Step 3 — Version parity

**Source-verified** consumption of the version constants:

- `VERSION` → `cli.ts#HELP` and `--version`; checked against `package.json` and `release-manifest.json` by `scripts/release-check.ts:40-46`.
- `ENGINE_VERSION` → `season/attempt.ts:352` as provenance `engineBuildHash` and `:353` as `farmbench <version>` `cliRunnerIdentity`; checked by `release-check.ts:50-52`.
- `SCHEMA_VERSION` → `release-check.ts:53-55` and `persistence/run-store.ts#openRunStore` migration gating.
- `CANONICAL_VERSION` → `core/canonical.ts#canonicalHash` domain prefix (line 41) and `runner/dispatcher.ts:582` envelope-state hash prefix.

## Drift found: engine version does not change replay hashes

`lat.md/public-api.md#Versioning:31` states: "Changing the engine version changes replay hashes, so attempt settlement stamps it into result provenance…". Source check:

- `canonicalHash(state)` uses only `CANONICAL_VERSION` + canonical JSON; `ENGINE_VERSION` is not an input.
- `season/manifests.ts#SCORED_ATTEMPT_FIELDS` (lines 28-70) does not include `engineBuildHash` or `cliRunnerIdentity`, so `attemptContentHash`/`archiveSeal` are unaffected by `ENGINE_VERSION`.
- `ENGINE_VERSION` does change `resultProvenanceFingerprint` (via `engineBuildHash` and `cliRunnerIdentity`) and `detectAdapterDrift#settingsChanged` (via `bundles.ts:95-96`).

So the causal claim is true for **provenance fingerprints**, false for **replay/state hashes**. No value is currently wrong; the documentation asserts a coupling that does not exist.

## Stability checks

`bun run release-check` exit 0; `bun run reference:check` exit 0 ("verified (3 seeds, 1 fields, 12 scenarios)"); manifest fingerprint unchanged. Constants are stable and consistent across their three checked artifacts.

## Proposed fixes

1. Reword `lat.md/public-api.md#Versioning:31` to say `ENGINE_VERSION` changes provenance fingerprints and adapter-drift classification, not replay/state hashes. Documentation-only.
2. If the intent is truly to invalidate replay hashes on engine change, add `ENGINE_VERSION` to the `canonicalHash` domain prefix (a hash-changing change requiring golden/reference regeneration) — separate authorized request, not this audit.
3. `lat.md/code-quality-improvements.md#Public API` still says the manifest pins 1,007 exports; update to 1,008.
