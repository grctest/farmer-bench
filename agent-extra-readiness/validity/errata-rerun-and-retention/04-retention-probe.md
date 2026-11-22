# Stage 4 — Retention probe

`assertReplacementOnlyForHarnessError` (`src/farmbench/validity/retention.ts:66`) enforces that only a verified harness error can be replaced, on the same seed, with the original evidence retained and the replacement linked back.

## Live caller chain

- Definition: `src/farmbench/validity/retention.ts:66` (`// @lat: [[validity-evidence#...Errata and retention]]`).
- Production callers: **none** — no `src/` or `scripts/` module imports `validity/retention.ts`.
- Test-only caller: `tests/unit/validity/scoring-validity.test.ts:77,437` (import at 77-80, invocation at 437).
- Public surface: not exported by `src/farmbench/public/ops-validity.ts`.
- Nearest production analog is `src/farmbench/season/manager.ts#replaceHarnessFailedAttempt`, which performs a similar check but does **not** call this helper.

## `--seed 1` probe result

`probe-semantics.ts` constructed a failed record from the real failing attempt shape (`runId:'seed1:scripted-1:1:1'`, `failed:true`, `failureClass:'provider_failure'`, `archivePath:'/archive/provider-failed.json'`) and a replacement linked by `replacementOfRunId`:

- `assertReplacementOnlyForHarnessError({ failed: provider_failure, replacement, sameSeed:true })` → **throws** `"only a harness_error attempt can be replaced"`.
- The same call with `failureClass:'harness_error'` → succeeds.

So the helper's semantics are correct. The defect is reachability and enforcement: nothing in the publication path invokes it.

## Observable effect in publication

`probe-semantics.ts` asked the V2 gate to evaluate an outcome record with `status:'provider_failure'`, `excluded:true` and **`replacementSeedSame:true`** (an attested, not verified, replacement flag):

- `badReplacementOutcome` → `[{ id:'V2', pass:true, evidence:'1 outcomes retain stop-point scoring; only same-seed harness errors are excluded' }]`.

`evaluateOutcomes` (`src/farmbench/validity/gates.ts:293-333`) only calls `requiresSameSeedReplacement`, which returns false for `provider_failure`, and otherwise trusts the boolean `replacementSeedSame`. It never checks a failure class, seed equality or retained archive path, and never calls the retention helper.

Verdict: **Broken — advisory-only.** A bad replacement is not rejected by any release or report path. Fix: add failure class, seed and retained-archive fields to `OutcomeHandlingEvidence`, call `assertReplacementOnlyForHarnessError` from `evaluateOutcomes`, and reject a `replacementSeedSame` attestation that cannot be verified. See F2 and F9.
