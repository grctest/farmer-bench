# Stage 3 — Verifier wiring

## Question

Are independent verifiers actually constructed and injected into the release path, or left null?

## Intended contract (docs)

`lat.md/validity.md#Independent verifiers` (lines 41–46): "Gates accept optional verifiers so published evidence is recomputed, not trusted." `ValidityVerifiers` supplies an independent seed-commitment recomputation and an archive verifier; `evaluateValidityGates` compares recomputed roots and commitments; a missing verifier result fails closed.

## What works

- The seam exists in the gate evaluator: `src/farmbench/validity/gates.ts#evaluateValidityGates:182-235` accepts `verifiers: ValidityVerifiers = {}` (line 184) and forwards `verifiers.recomputeCommittedSeedSetHash` to V1 (line 193) and `verifiers.verifyArchive` to V3 (line 206).
- When a verifier is actually supplied and returns a mismatching/null result, it works: `tests/unit/validity/validity-gates.test.ts:73-125` asserts V1 null → fail and V3 null → fail. The persona probe reproduced this: `withNullVerifierResults = {v1Pass:false, v3Pass:false}` and `withRealVerifierResults = {v1Pass:true, v3Pass:true}`.
- Real implementations that could back the verifiers already exist and have live callers: `src/farmbench/engine/season-seed.ts#commitSeasonSeed:17` / `#verifySeasonSeed:25` are used by `src/farmbench/validity/disclosure.ts:9-11,41,70`; archive verification exists as `src/farmbench/persistence/archive.ts#verifyRunArchiveManifest` used by `collectArchiveEvidence:172-177`.

## What is broken or missing for an AI agent

- **No production caller ever constructs `ValidityVerifiers`.** Live-caller trace across `src/` and `scripts/`: the only occurrences of the type are its declaration (`gates.ts:90`) and the parameter default (`gates.ts:184`). The only occurrences of `recomputeCommittedSeedSetHash` and `verifyArchive` outside `gates.ts` are in `tests/unit/validity/validity-gates.test.ts:81-124`. There is no `new ValidityVerifiers`, factory, or injected object anywhere in the release path.
- **The release path cannot pass verifiers.** `src/farmbench/validity/gates.ts#validityReleaseReport:238-246` has arity 1 (`evidence`) and calls `evaluateValidityGates(evidence)` at line 241 with no second argument. Probe: `releaseFnArity: 1`.
- **Every `validityReleaseReport` caller inherits the empty default.** Live chain: `validityReleaseReport` → called by `src/farmbench/validity/evidence.ts#validityEvidenceComplete:81` and `#missingEvidenceSections:89`, and by `scripts/validity-gates.ts:105` (CLI file mode), `:175` (`--self-check`), `:293` (`--collect`). None has a verifier to pass.
- **The type is hidden from the public surface.** `src/farmbench/public/ops-validity.ts:16-46` re-exports the evidence/result types and the two functions but not `ValidityVerifiers`; probe `opsValidityExportsValidityVerifiers: false`.
- **The archive collector self-attests.** `collectArchiveEvidence:172-186` writes `checksumValid` from `verifyRunArchiveManifest` and copies `rootHash` straight out of the archive JSON into the evidence row. `evaluateArchives` then trusts those flags because no verifier is injected. A hand-authored evidence file is indistinguishable from a verified archive.

## Fix

1. Change `validityReleaseReport(evidence: ValidityEvidence, verifiers: ValidityVerifiers = {})` to accept verifiers and forward them: `evaluateValidityGates(evidence, verifiers)`.
2. Make verifiers mandatory for V1/V3 in the release path (see stage 5): construct them in `collectAutomatedValidityEvidence` from `commitSeasonSeed` and `verifyRunArchiveManifest`, and pass them through `scripts/validity-gates.ts` at all three call sites plus `evidence.ts:81/89`.
3. Export `ValidityVerifiers` from `src/farmbench/public/ops-validity.ts` so callers can satisfy the contract.
4. Have `collectArchiveEvidence` return rows whose root is verified by the same injected verifier used at gate time, rather than copying the manifest's claim.

## Evidence citations

`src/farmbench/validity/gates.ts#ValidityVerifiers:90-97`, `#evaluateValidityGates:182-235`, `#validityReleaseReport:238-246`, `#evaluateFairness:249-290`, `#evaluateArchives:336-368`; `src/farmbench/validity/evidence.ts:81,89,172-186`; `scripts/validity-gates.ts:105,175,293`; `src/farmbench/public/ops-validity.ts:16-46`; `src/farmbench/engine/season-seed.ts#commitSeasonSeed:17`; `tests/unit/validity/validity-gates.test.ts:73-125`; probes `releaseFnArity`, `withNullVerifierResults`, `withRealVerifierResults`, `opsValidityExportsValidityVerifiers`.
