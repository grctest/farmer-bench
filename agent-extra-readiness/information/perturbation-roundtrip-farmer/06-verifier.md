# Stage 6 — Verifier

## Question

Does an independent verifier recompute roots and fail closed on a canonical mismatch between perturbation profiles?

## Intended contract (docs)

`lat.md/validity.md#Independent verifiers` (41–45): "Gates accept optional verifiers so published evidence is recomputed, not trusted"; `ValidityVerifiers` supplies an independent seed-commitment recomputation and archive verifier; `evaluateValidityGates` compares recomputed roots and commitments; "a missing verifier result fails closed." `lat.md/validity.md#Publication gates` (7–11) and `lat.md/scoring.md#Rankability and validity gates` (19–23) tie gates to publication.

## What works

- The verifier seam exists in the evaluator: `src/farmbench/validity/gates.ts#evaluateValidityGates:182-206` accepts `verifiers: ValidityVerifiers = {}` (184) and forwards `recomputeCommittedSeedSetHash` to V1 (193) and `verifyArchive` to V3 (206). When supplied and returning a mismatch/null, it works (`tests/unit/validity/validity-gates.test.ts:80-124`).
- Real verifier implementations exist elsewhere: `src/farmbench/engine/season-seed.ts#commitSeasonSeed:17` / `#verifySeasonSeed:25` (live in `validity/disclosure.ts`) and `src/farmbench/persistence/archive.ts#verifyRunArchiveManifest` (live in `validity/evidence.ts:172-177`).
- Parity helpers exist: `session.ts#comparePromptParity:1063` (production caller in `validity/disclosure.ts:93`) and `#compareToolSchemaParity:1001` (tests only).

## What is broken or missing for an AI agent

- **No cross-profile comparator exists at all.** `ValidityVerifiers` (`gates.ts:90-97`) has only `recomputeCommittedSeedSetHash` and `verifyArchive`; there is no field or callback that compares canonical state hashes across `baseline`/`renamed`. A grep for cross-profile/round-trip comparison in `src/` returns nothing. So "fail closed on a canonical mismatch between profiles" is unimplemented, not merely unwired.
- **Every release call omits verifiers.** `src/farmbench/validity/gates.ts#validityReleaseReport:238-246` calls `evaluateValidityGates(evidence)` at line 241 with no second argument. Live callers: `src/farmbench/validity/evidence.ts:81` (`validityEvidenceComplete`) and `:89` (`missingEvidenceSections`); `scripts/validity-gates.ts:105` (file mode), `:175` (`--self-check`), `:293` (`--collect`). None constructs verifiers. Consequently V1/V3 pass without independent recompute.
- **`ValidityVerifiers` is not exported on the public ops barrel** (`src/farmbench/public/ops-validity.ts:1-46` re-exports evidence/result types and the two functions but not the verifier type), so an external agent cannot inject one.
- `compareToolSchemaParity` has no production caller (only tests + public barrel), so even adapter schema parity is not enforced at gate time; and it compares names/schemas across adapters, not seed/label profiles.
- The V1 label "Deterministic fairness" concerns seed-set commitment only (`gates.ts:169-179`), not perturbation fairness.

## Fix

1. Extend `ValidityVerifiers` with `verifyCrossProfileRoundTrip?: (baselineRoot: string, perturbedRoot: string) => boolean` (or a canonical-state hash pair) and add a gate result that fails closed when it is absent or returns false.
2. Change `validityReleaseReport(evidence, verifiers: ValidityVerifiers = {})` and forward verifiers to `evaluateValidityGates(evidence, verifiers)`; wire real verifiers at all five callers above.
3. Export `ValidityVerifiers` from `ops-validity.ts` and regenerate `api-manifest.json`.
4. Feed the cross-profile comparator from the new `perturbation_roundtrip` driver (stage 5) so publication is blocked when baseline and renamed canonical hashes differ.

## Evidence citations

`lat.md/validity.md#Independent verifiers:41-45`, `#Publication gates:7-11`; `lat.md/scoring.md#Rankability and validity gates:19-23`; `src/farmbench/validity/gates.ts#ValidityVerifiers:90-97`, `#evaluateValidityGates:182-206`, `#validityReleaseReport:238-246`, `GATE_NAMES:169-179`; `src/farmbench/validity/evidence.ts:81,89,172-177`; `scripts/validity-gates.ts:105,175,293`; `src/farmbench/public/ops-validity.ts:1-46`; `src/farmbench/providers/session.ts#comparePromptParity:1063`, `#compareToolSchemaParity:1001`; `tests/unit/validity/validity-gates.test.ts:80-124`.
