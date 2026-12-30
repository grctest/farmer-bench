# Invariant 6 — Season seeds

**Verdict: PASS** (`runtime-probed` + `test-verified`).

## Intent (docs)

- `lat.md/season-workflows.md#Planning`: one committed seed set expands over models; replicate seeds are derived deterministically.
- `lat.md/season-workflows.md#Manifests and sealing`: seed commitment fingerprints bind the season identity and seed list.
- `lat.md/scoring.md#Rankability and validity gates`: fairness evidence pins the seed set, and independent recomputation guards it (V1).

## Source verification

- `src/farmbench/season/manager.ts#planSeasonAttempts` (line 124): stable declaration order `modelKeys → seeds (seedIndex) → runNumber`; rejects `runCount` outside `1..101`; run id `${seasonId}:${modelKey}:${seed}:${runNumber}`.
- `src/farmbench/season/manager.ts#effectiveSeedFor` (line 164): run 1 returns the committed base seed; run N returns `${baseSeed}:replicate:${N}`.
- `src/farmbench/season/manager.ts#assertCommonSeasonSeedSet` (line 173): length + element-wise equality; throws "cannot reseed, reroll, or reorder" otherwise.
- `commitSeasonSeedSet` fingerprints `canonicalHash({seasonId, seeds})`.

## Runtime probes

- `assertCommonSeasonSeedSet(['s1','s2'], ['s1','s3'])` → threw.
- `assertCommonSeasonSeedSet(['s1'], ['s1','s2'])` → threw (length).
- `planSeasonAttempts({seasonId:'audit', seeds:['1','2','3'], modelKeys:['m1','m2'], runCount:2})` → 12 attempts, identical across repeated calls.
- `effectiveSeedFor('1', 1) = '1'`; `effectiveSeedFor('1', 2) = '1:replicate:2'`, stable across calls.
- `commitSeasonSeedSet({seasonId:'audit', seeds:['1','2','3'], committedAtIso:'2026-01-01T00:00:00.000Z'}).fingerprint = b29426284ca5c31b8b2491299d5e4d75b983e1ec41c2066e2b825581dbc8f95f`; identical under `LC_ALL=tr_TR.UTF-8` and `LC_ALL=de_DE.UTF-8`.
- Existing `tests/unit/season/manager.test.ts` passed (4/4) in this pass.

## Conclusion

Seed commitment, replicate derivation, attempt planning and mismatch rejection are deterministic and locale-independent. No finding.
