# Evidence and publication gates

Checks that metamorphic/nightly evidence matches the published gates, including archive verification.

## Documented intent
- `lat.md/validity.md`, `lat.md/validity-evidence.md` (publication/metamorphic gates), `lat.md/provenance-integrity.md` (sealing chains).

## Current source
- `evaluateArchives` returns `true` when `verifyArchive === undefined` — trust-by-default when no verifier is supplied. `[source-verified]` (`validity/gates.ts:385–400`).
- `checkEndToEndExample` compares two runs in one process; `runNightlyHarness` has no cross-process/locale job. `[source-verified]` (`validity/nightly-harness.ts:177,250`).
- `METAMORPHIC_RELATIONS` covers GDD/planting/feed monotonicity but no hash/callId/ruleset relation. `[source-verified]`.
- Seed-commitment path is fail-closed (see season-seeds.md). `[source-verified]`.
- Reference baseline artifact is current; driver hashes reproduce. `[committed-artifact]` (`docs/reference/scripted-year-baseline.json`).

## Findings
- **DA-2 (still open, Medium):** archive verification still defaults to trust. `[source-verified]`
- **DA-4 (still open, Medium):** nightly evidence is single-process and lacks call-pattern/ruleset-invariance relations. `[source-verified]`

## Verdict
Seed commitment: **pass**. Archive/evidence coverage: **gap**.
