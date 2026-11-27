# Stage 4 — Failed-attempt handling

## Intent

`lat.md/season-workflows.md#Cost and closure reporting`: "`replaceHarnessFailedAttempt` controls harness-failure replacement." `lat.md/validity-evidence.md#Errata and retention`: replacement is only for harness error (`assertReplacementOnlyForHarnessError`). `rankability.ts#requiresSameSeedReplacement` says harness faults require an explicit same-seed replacement.

## Live caller chain

- `src/farmbench/season/manager.ts:236` defines `replaceHarnessFailedAttempt`; its guard at **`:246`** hardcodes `attempt.failureClass !== 'harness_error'` instead of calling `requiresSameSeedReplacement`.
- `assertSeasonCloseable` (`manager.ts:330`, `:360`) requires a started/finished same-seed replacement for `harness_error`.
- `src/farmbench/public/ops-season.ts:47` re-exports `replaceHarnessFailedAttempt` as public API.
- **Search across all of `src/farmbench`:** the only occurrences are the definition and the re-export. The only real calls are in `tests/unit/season/manager.test.ts:102,104,138`. No dispatcher, orchestration, season CLI, or provider-session code calls it.
- `requiresSameSeedReplacement` is used only in `validity/gates.ts:317` as evidence evaluation, and is re-exported in `public/ops-runner.ts:141`. The replacement path itself never calls it.

## Probe P-F (seed 1)

```
failed status=failed failureClass=harness_error rankable=false requiresSameSeedReplacement=true
close WITHOUT replacement THREW: Harness failure S1:probe-model:1:1 requires a started or finished same-seed replacement.
replacement status=declared seed=1 baseSeed=1 replacementOf=S1:probe-model:1:1 sameSeed=true rankableBeforeRun=true
close WITH replacement: YES replaced=1 completed=1 (helper declares/completes but never executes a new attempt)
fallbackHarnessManifest rankable=false excluded=true failureClass=harness_error
replace completed attempt THREW: Only an archived harness_error attempt can be replaced: ...
```

The helper is *functionally correct in isolation*: it refuses non-harness failures, preserves the seed, and unblocks closure. But it never executes a new attempt — the probe had to call `startSeasonAttempt`/`completeSeasonAttempt` manually, and no production path does.

## What works

Harness failures are excluded by `seasonFailureClass`/`shouldExcludeFromRanking`; `fallbackHarnessManifest` (`season/attempt.ts:197-261`, `excludedFromRanking: true` at `:244`) is non-rankable; closure blocks a harness failure that has no replacement.

## What is broken

**F2:** the replacement operation is invisible to the live season loop — an agent or operator cannot actually swap a harness-failed attempt into ranking through the running system. A harness failure therefore stays excluded forever in practice, which is safe but means the documented "replace then rank" loop is dead. **F3:** the declared replacement object has no outcome, so `isRankable` returns true for it; if such an object ever reached a board it would rank without ever having run. The duplicated `'harness_error'` literal in `manager.ts:246` (instead of `requiresSameSeedReplacement`) means the policy helper is advisory here too.

## Fix

Wire `replaceHarnessFailedAttempt` into `src/farmbench/season/orchestration.ts` (the retry/harness-recovery branch) or expose it as a `farmbench season replace-failed-attempt` CLI command in `src/farmbench/season/cli.ts`; drive the branch from `requiresSameSeedReplacement(failureClass)` and replace the literal in `manager.ts:246` with the helper. Require the replacement to be executed and scored (outcome set) before it becomes rankable; combine with the F3 fail-closed fix.
