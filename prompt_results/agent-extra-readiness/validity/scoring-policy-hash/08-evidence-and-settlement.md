# Stage 8 - Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that scoring identity travels with results and seeds stay out of public artifacts, or is the hash cosmetic?

## What works

- A season attempt writes `SCORING_POLICY_HASH` into sealed provenance (`src/farmbench/season/attempt.ts:334`), and the sealed record is verified before its v1 view is exposed (`src/farmbench/runner/results.ts:436-445,455-462`).
- V1's `scoringBound` compares the committed scoring hash with the live policy hash via the production verifier (`src/farmbench/validity/gates.ts:717-721`; `src/farmbench/validity/production-verifiers.ts:90,107`).
- Leaderboard writes run seed hygiene before the public write (`src/farmbench/runner/results.ts:1415-1416,1475-1480`), and V12 disclosure checks seed absence and prompt parity when disclosure evidence is supplied (`src/farmbench/validity/gates.ts:611-651`).

## What is broken or missing for an agent

1. **The sealed-record verification is not a validity gate.** A failed `verifySealedRunResultRecord` is a thrown `TypeError`, not a `ValidityGateResult`; V3 verifies archive roots/flags but does not independently re-verify each sealed card (the production archive verifier reads `archive.json` root hashes, `production-verifiers.ts:147-172`).
2. **Seed-disclosure enforcement is split and conditional.** V12 only runs when `evidence.disclosure` exists (`gates.ts:540-551`), and the leaderboard writer's baseSeed inconsistency (stage 7) can either block legitimate writes or, with a different seed list, miss a leak.
3. **The identity is not compared to the live policy at verification time** (stages 4-6), so a sealed record can carry a foreign scoring identity and still verify.
4. Runtime not re-probed: no claim is made about a real `--seed 1` season's sealed digest.

## How to fix

- Add a validity gate (or extend V3) that re-verifies each sealed result record and compares its scoring hash/version to the live policy.
- Make V12 disclosure mandatory on the publication path and use one seed-hygiene policy for all writers.
- Anchor the fingerprint to the archive root so a recomputed fingerprint is not self-authenticating.

## Evidence class

Source-verified. Runtime not re-probed.
