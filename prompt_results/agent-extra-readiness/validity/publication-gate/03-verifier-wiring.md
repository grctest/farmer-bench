# Stage 3 - Verifier wiring

Are independent verifiers actually constructed and injected into the release path, or left null?

## Intended contract

`lat.md/validity.md#Independent verifiers` and `#Publication and validity` say `createProductionVerifiers` builds real verifiers from season-seed commitment and archive verification, `evaluatePublicationGate` refuses to publish without them, and `productionVerifiersSatisfied` adds a second check that each recomputed archive root equals the claimed root.

## What works

- `createProductionVerifiers` (`src/farmbench/validity/production-verifiers.ts:65-128`) builds seven real verifiers: seed commitment (`:99`), archive verification (`:100-105`), rules hash (`:106`), scoring hash (`:107`), security (`:108`), coverage (`:109`), exploits (`:110`), nightly (`:111`) and executed coverage (`:112`).
- `evaluatePublicationGate` always constructs the production verifiers and passes them to `validityReleaseReport` (`src/farmbench/validity/publish-gate.ts:63-66`); there is no path that publishes with `{}`.
- `productionVerifiersSatisfied` (`production-verifiers.ts:175-248`) re-checks seed commitment (`verifySeasonSeed` at `:125-127`), archive roots (`:235-245`), security, coverage, exploits, nightly and executed coverage.
- The operator seed comes from `--season-seed` or `FARMBENCH_SEASON_SEED` (`publish-gate.ts:203-205`; `scripts/validity-gates.ts:494-500`) and is never written into evidence.

## What is broken or missing for an agent

1. **Rules-hash verifier is unsatisfiable on the release collection path.** `productionInputFromArgs` (`scripts/validity-gates.ts:494-515`) never sets `rulesHash`, so `recomputeCommittedRulesHash` returns null (`production-verifiers.ts:78-81,106`). `evaluateFairness` requires a non-null recomputed rules hash equal to `committedRulesHash` (`gates.ts:710-716`), and the collection path also drops `committedRulesHash` (stage 2). V1 therefore always fails in `bun run release`.
2. **Archive verifier is unsatisfiable in the release workflow.** `verifyArchive` only knows run ids passed via `--archive-dir` (`production-verifiers.ts:100-105`; `publish-gate.ts:194-202`). `scripts/release.ts:140-157` passes no `--archive-dir`, so every V3 archive fails verification even if the evidence file lists valid archives.
3. **Profile-parity verifier is never supplied in production.** `ValidityVerifiers.verifyProfileParity`/`requireProfileParity` (`gates.ts:107,124`) are not set by `createProductionVerifiers` (`production-verifiers.ts:98-113`), so a disclosure profile section always fails V12 with "verifier missing" (`gates.ts:634-645`).
4. **The scoring-hash verifier is a constant.** `recomputeCommittedScoringHash` returns `SCORING_POLICY_HASH` (`production-verifiers.ts:90,107`); this is a genuine source-of-truth comparison (see the scoring-policy-hash audit) but it is not per-run recomputation.

## How to fix

- Pass `--rules-hash` through `productionInputFromArgs` and the release command, or derive it from the sealed season manifest.
- Add an `--archive-dir` mapping (or derive one from `--archive`) to the release validity step.
- Wire a real profile-parity verifier (baseline vs renamed canonical hashes) or stop accepting `disclosure.profile` in production evidence.

## Evidence class

Source-verified. Runtime not re-probed.
