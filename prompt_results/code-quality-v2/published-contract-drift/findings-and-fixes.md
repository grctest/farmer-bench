# Findings and fixes — published-contract drift (current source)

Severity-ranked; all fixes are prose proposals, none applied. **[SRC]** source-verified, **[RT]** runtime-probed, **[ART]** committed-artifact.

## Previously reported — now resolved
### RESOLVED (was F3, Medium): ops-surface deletion could bypass manifest and barrel gates
`scripts/check-api-barrels.ts:44,65-70` now adds the reverse `opsMissing` check, and `api:barrels` passes. [SRC] + [RT]. No fix remains.

## Current findings

### F1 — High **[SRC]** Adapter-drift detector is unwired; leaderboard can merge drifted configurations
**Locations**: `src/farmbench/validity/bundles.ts#detectAdapterDrift:85` (callers only in `tests/unit/validity/scoring-validity.test.ts:39,412,572`); `src/farmbench/runner/results.ts#buildLeaderboard:966+` groups only by `JSON.stringify([provider, modelKey])`.
`lat.md/validity-evidence.md#Archive and drift comparison` claims drift forces a separate row; in source, rules/catalog/scoring/settings/engine-build differences within one provider/model row are never checked.
**Fix**: call `detectAdapterDrift` in `buildLeaderboard` before grouping; add a fail-closed policy for provenance-less records; add a test with two drifted provenance records asserting throw or separate rows; update the doc. No published code value changes for consistent inputs.

### F2 — Medium **[SRC]** `ENGINE_VERSION` replay-hash claim is wrong
**Locations**: `lat.md/public-api.md:31`; `src/farmbench/version.ts:6` comment; implementation `version.ts#ENGINE_VERSION` consumed only at `season/attempt.ts:349-350` (provenance), while `canonical.ts#canonicalHash:41` uses `CANONICAL_VERSION` only.
**Fix (docs-only)**: reword both passages to say `ENGINE_VERSION` changes `resultProvenanceFingerprint` and adapter-drift classification, not replay/state hashes. If hash invalidation is intended, add it to the canonical domain prefix as a separate hash-changing change with golden/reference regeneration.

### F3 — Medium **[RT][ART]** Manifest drift: api:check fails
**Locations**: `src/farmbench/api-manifest.json` — 1,008 exports / fingerprint `f26148c9…` [ART] vs 1,011 live root exports [RT]; `bun run api:check` exits 1.
**Fix**: regenerate via `bun run api:manifest` and commit the new fingerprint; require `api:check`, `api:barrels`, and `release-check` green. Do not hand-edit the manifest or weaken the gate.

### F4 — Low **[SRC][RT][ART]** Stale export count and additional artifact drifts
`lat.md/code-quality-improvements.md:41` still pins 1,008 runtime exports; `bun run reference:check` fails on seed-2 profit `-26548381 != -26554568`; `bun test tests/golden` fails on catalogHash `e0adb84b…` [ART] vs `408500d4…` [RT]. Update the export count in the same change as F3; resolve golden/reference drift by authorized regeneration and review, not as a shortcut.

### F5 — Info **[RT]** Deterministic artifacts and gates that still pass
`api:barrels`, `release-check`, `catalog`, `scoring-validity` (13/13), and `lat check` pass. No fix.

## Verification posture
Source-to-manifest drift is real (F3); golden and reference artifacts are stale (F4); `lat check` is green. No repository file was edited.
