# Stage 3 — Verifier wiring

**Verdict: PASS.** Real verifiers are constructed from operator inputs and injected into both gate evaluation and a separate satisfaction check.

**Doc intent.** `lat.md/validity.md#Independent verifiers`: "The release path supplies them from `productionVerifiersSatisfied`"; V1 recomputes the seed commitment, V3 calls an archive verifier and requires a non-empty root equal to the submitted root.

**Source-verified.** `createProductionVerifiers` (`src/farmbench/validity/production-verifiers.ts:33-60`) builds `verifiers.recomputeCommittedSeedSetHash` from `commitSeasonSeed(seed, salt)` (`:41-42,48`) and `verifiers.verifyArchive` from independently recomputed manifest roots (`recomputeArchiveRoots`, `:63-74`; `readRootHash`, `:77-88`). `productionVerifiersSatisfied` (`:91-115`) separately requires non-null commitment and matching archive roots. `evaluatePublicationGate` constructs both (`publish-gate.ts:44-48`) and `allowed = report.publishable && verifiersSatisfied` (`:49`). Inputs come from `--season-seed`, `--season-seed-salt`, `--archive-dir runId=dir` or env vars (`publish-gate.ts:104-131`).

**Runtime-probed.** With real verifiers the complete evidence object was `publishable:true`; with `{}` or null-returning verifiers V1/V3 failed. No live archive directory was probed under bun.

**Agent impact.** The wiring is sound; the agent simply cannot invoke it (F-01-01).

**Fix.** None to wiring. Consider emitting verifier results into the read-only status tool for transparency.
