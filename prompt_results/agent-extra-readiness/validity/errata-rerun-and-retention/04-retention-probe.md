# 4. Retention probe

## What works

`src/farmbench/validity/retention.ts#assertReplacementOnlyForHarnessError`
requires:

- `failed.failureClass === 'harness_error'`,
- `failed.failed === true`,
- `sameSeed === true`,
- `replacement.replacementOfRunId === failed.runId`,
- the failed record has an archive or transcript path.

`src/farmbench/validity/retention.ts#assertReplacementChain` resolves both
records from the `EvidenceIndex` and computes `sameSeed` from the records
(`failed.seed !== undefined && failed.seed === replacement.seed`) — so the seed
comparison is real in the chain, not a caller-supplied constant.

Live caller chain:

- `assertReplacementOnlyForHarnessError` ← `assertReplacementChain` (retention.ts:108)
  ← `src/farmbench/season/reports.ts#assertReplacementEvidence` (line 730)
  ← `writeSeasonReport` (line 641).
- `src/farmbench/season/manager.ts#replaceHarnessFailedAttempt` (line 283)
  ← `src/farmbench/season/orchestration.ts#orchestrateSeason` (line 552).

## Runtime probe

```
retention_provider_failure THREW only a harness_error attempt can be replaced
retention_harness_same_seed PASS
retention_harness_diff_seed THREW harness replacement must reuse the original seed
retention_chain_ok PASS
retention_chain_diff_seed THREW harness replacement must reuse the original seed
manager_replace_provider_failure THREW Only an archived harness_error attempt can be replaced: s:m:1:1 is failed (provider_failure)...
```

Those outputs confirm a `provider_failure` attempt cannot be replaced by either
the helper or the manager, and that a changed seed is rejected.

## What is weak

- `assertReplacementOnlyForHarnessError` itself takes `sameSeed` as a caller
  boolean; a new caller that passes `true` without comparing seeds would bypass
  the seed rule. The report path is safe because it goes through
  `assertReplacementChain`.
- `assertReplacementChain` is only invoked from the report write, not from the
  live replacement mutation; the close guard
  (`src/farmbench/season/manager.ts#assertSeasonCloseable`) checks the attempt
  structure rather than calling this helper, so the two enforcement points are
  separate.

## Status

- Evidence class: `runtime-probed` + `source-verified`.
- Outcome: retention helper enforces replacement-only correctly on the report path;
  `provider_failure` is blocked.
