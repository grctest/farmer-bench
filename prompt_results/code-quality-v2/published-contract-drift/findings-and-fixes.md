# Findings and fixes — published-contract drift

Severity-ranked; all fixes are prose proposals, none applied. **[S]** source-verified, **[R]** runtime-probed.

## F1 — High **[S]** Adapter-drift detector is unwired; leaderboard can merge drifted configurations

**Locations**: `src/farmbench/validity/bundles.ts#detectAdapterDrift` (no production caller — only `tests/unit/validity/scoring-validity.test.ts:39,412,572`); `src/farmbench/runner/results.ts#buildLeaderboard` (lines 965-1010) groups only by `JSON.stringify([provider, modelKey])`.

`lat.md/validity-evidence.md#Archive and drift comparison` claims drift "forces a separate leaderboard row rather than a silent cross-model merge". In source, rules/catalog/scoring/settings/engine-build differences within one provider/model row are never checked.

**Fix**: call `detectAdapterDrift` in `buildLeaderboard` before grouping; define and enforce a fail-closed policy for records whose provenance is absent (do not merge provenance-less with provenance-bearing records). Add a test mirroring `scoring-validity.test.ts:412` that feeds two drifted provenance records and asserts a throw or separate rows. Update the doc to the implemented policy. No published code value changes when inputs are consistent.

## F2 — Medium **[S]** `ENGINE_VERSION` does not change replay hashes, contrary to published doc

**Locations**: `lat.md/public-api.md#Versioning:31`; `src/farmbench/version.ts#ENGINE_VERSION`; `src/farmbench/core/canonical.ts#canonicalHash` (uses `CANONICAL_VERSION` only); `src/farmbench/season/manifests.ts#SCORED_ATTEMPT_FIELDS` (no engine field); `src/farmbench/season/attempt.ts:352-353` (provenance only).

**Fix (docs-only)**: reword the doc to say `ENGINE_VERSION` changes `resultProvenanceFingerprint` and adapter-drift classification, not replay/state hashes. If hash invalidation is actually intended, add `ENGINE_VERSION` to the canonical domain prefix as a separate hash-changing change with golden/reference regeneration.

## F3 — Medium **[S]** Ops-surface deletion can bypass both manifest and barrel gates

**Locations**: `scripts/generate-api-manifest.ts#manifest` imports only `index.ts`; `scripts/check-api-barrels.ts:29-47` checks ops extras but not ops omissions; `public/runner.ts`-style aliases keep symbols at root after an `ops-surface.ts` deletion.

**Fix**: add a reverse-set check in `check-api-barrels.ts` (or an expected-ops-list assertion) so a CLI-surface removal fails the gate. Read-only check; no export change.

## F4 — Low **[S]** Stale export count in doc

**Location**: `lat.md/code-quality-improvements.md#Public API` says the manifest pins 1,007 runtime exports; current verified count is 1,008 (`api:check` + in-memory regeneration). Reword to 1,008.

## F5 — Info **[S][R]** Deterministic artifacts and consistent release anchors

Generator is deterministic, in-memory regeneration matches the checked-in manifest byte-for-byte, `api:check`/`api:barrels`/`release-check`/`reference:check` pass, and `node_modules/.bin/lat check` passes. No fix. Full `bun run check`/`bun test` were blocked by unrelated parallel-work issues; see `step-5-validation.md`.
