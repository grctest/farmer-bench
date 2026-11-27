# Stage 4 — Retention probe

Intent: try to replace a `provider_failure` attempt; does retention reject it?

## Probe actually run (runtime-probed)

Inline `bun -e` calling `assertReplacementOnlyForHarnessError` with:
- `failed = {runId:'a', seasonId:'s', modelKey:'m', failed:true, failureClass:'provider_failure', archivePath:'/tmp/x'}`
- `replacement = {runId:'b', seasonId:'s', modelKey:'m', replacementOfRunId:'a'}`
- `sameSeed: true`

Result: **`Error: only a harness_error attempt can be replaced`**.

## Source trace (source-verified)

`src/farmbench/validity/retention.ts#assertReplacementOnlyForHarnessError:66-89` enforces, in order: `failureClass === 'harness_error'`, `failed === true`, `sameSeed`, `replacement.replacementOfRunId === failed.runId`, and retained `archivePath`/`transcriptPath` on the failed record. `indexRetainedEvidence:23-44` rejects duplicate run ids; `discoverRetainedEvidence:47-59` resolves by id rather than caller path.

## Caller chain
Repo grep: `assertReplacementOnlyForHarnessError` appears at its definition (`retention.ts:66`) and only in `tests/unit/validity/scoring-validity.test.ts:77,437,555`. No production caller.

## Verdict
The policy assertion is correct and rejects a non-harness replacement **when invoked**, but no season, report or release path invokes it. The actual replacement API (`replaceHarnessFailedAttempt`) has its own equivalent check (stage 5), so the policy helper is redundant-but-dead rather than a live gate.

## Fix
Call `assertReplacementOnlyForHarnessError` from `replaceHarnessFailedAttempt` (or from a shared helper both use) so the published policy authority is the one enforced, and record the violation code in the season manifest.
