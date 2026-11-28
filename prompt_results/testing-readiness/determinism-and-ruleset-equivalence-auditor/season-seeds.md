# Season seeds

Checks common-season-seed-set rejection and deterministic replicate seeds.

## Documented intent
- `lat.md/season-workflows.md` (common seed sets), `lat.md/validity.md` (publication gates).

## Current source
- `planSeasonAttempts`, `effectiveSeedFor`, `assertCommonSeasonSeedSet` exist in `season/manager.ts:78,118,127`. `[source-verified]`.
- Fairness gate fails closed on a tampered/missing seed-set commitment: `commitmentVerified = expectedSeedSetHash !== null && expectedSeedSetHash === evidence.committedSeedSetHash`. `[source-verified]` (`validity/gates.ts:301–303`).

## Finding
None reproduced. Earlier M2 "seed commitment not fail-closed" is **fixed**. `[source-verified]`.

## Verdict
**Pass.**
