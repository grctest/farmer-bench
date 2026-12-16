# Stage 6 — Verifier

Question: does an independent verifier recompute roots and fail closed on a canonical mismatch between profiles?

## What works

- `src/farmbench/validity/gates.ts#ValidityVerifiers.verifyProfileParity` is an optional hook, and `evaluateDisclosure` (V12) fails closed when a `profile` hash pair is supplied without that verifier ('verifier missing'), or when either hash is empty, or when the verifier returns anything but `true` (source-verified, lines 640–690).
- `requireProfileParity` can make an absent profile fail.

## What is broken or missing

- `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers` does not supply `verifyProfileParity`, and no other module implements it (grep over `src/farmbench` finds only the type and the gate). In the production release path the hook is always absent, so the named independent check never runs (F1).
- Nothing recomputes a baseline-vs-renamed canonical hash pair; the only independent verifiers are seed, archive, rules, scoring, security, coverage, exploits, nightly, executed coverage, fairness and dominance.

## Evidence

- Source-verified: `gates.ts` lines 130–140, 640–690; `production-verifiers.ts` lines 79–160.
