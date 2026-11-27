# Stage 4 — Failed-attempt handling

Trace replacing a harness-failed attempt and determine whether it becomes rankable or stays excluded.

**What works [S].** `src/farmbench/runner/rankability.ts#requiresSameSeedReplacement:70-74` returns true only for `harness_error`. `src/farmbench/validity/gates.ts#evaluateOutcomes:354-360` requires either `replacementSeedSame === true` or a `replacementOfRunId` for such an outcome. `src/farmbench/season/manager.ts#replaceHarnessFailedAttempt:236` is the published replacement helper, and `src/farmbench/season/attempt.ts#recordHarnessFailure` seals a non-rankable `harness_error` manifest; `lat.md/season-workflows#Cost and closure reporting:53-55` and `#Attempt execution module:59-62` describe both.

**What is broken [S].** `replaceHarnessFailedAttempt` has **no production caller**: caller grep found `src/farmbench/public/ops-season.ts:47` (barrel export) and `tests/unit/season/manager.test.ts:102-138` only. The season orchestrator therefore never performs a same-seed swap through this helper; `evaluateOutcomes` can only *assert* that an operator supplied the fields. Nothing in the shipped CLI path produces a replacement manifest that could become rankable. A harness-failed attempt stays excluded unless an external operator hand-builds a manifest.

**Fix.** Wire `replaceHarnessFailedAttempt` into `src/farmbench/season/orchestration.ts` at the point a `harness_error` manifest is recorded, and have `attempt.ts#recordHarnessFailure` emit the `replacementOfRunId`/`replacementSeedSame` evidence that V2 consumes.
