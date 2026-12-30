# 02 Outcome classification

## Scope

From fixed-seed runs, are outcomes classified as rankable or not through the
exposed helpers?

## Contract and live callers

- `src/farmbench/runner/rankability.ts#isRankableOutcome` consults the private
  `RANKABLE_OUTCOME_SET` built from `RANKABLE_OUTCOME_LIST = ['completed',
  'bankrupt']`.
- `src/farmbench/runner/rankability.ts#shouldExcludeFromRanking` excludes on an
  explicit flag, any `failureClass`, delegated-review telemetry, a missing
  outcome, or an outcome outside the allowlist. `isRankable` negates it.
- Live callers: `season/attempt.ts:659` stamps `excludedFromRanking` on every
  attempt manifest; `validity/gates.ts:959` re-derives the expected exclusion
  for V2; `season/reports.ts:256` and `results.ts:1226` filter boards;
  `tools/registry/foundation.ts:1142` counts rankable attempts;
  `season/orchestration.ts:731` filters medians; `validity/publish-gate.ts:322`
  counts rankable attempts for V10.

## Runtime probe (`--seed 1`)

`probes/probe-rankability-surface.seed1.out`:

| Outcome | `isRankableOutcome` | `isRankable` |
|---|---|---|
| `completed` | true | true |
| `bankrupt` | true | true |
| `agent_failure` | false | false |
| `provider_failure` | false | false |
| `interrupted` | false | false |
| missing outcome | n/a | false (fail closed) |

- `failureClass: 'harness_error'` excludes an otherwise-completed record.
- `excludedFromRanking: true` excludes.
- Delegated-review telemetry with `reviewedBad: 1` excludes with reason
  `UNVERIFIED_DELEGATED_WORK`; `unreviewed > verified` excludes.

## Live run classification

A fixed-seed season run (`probes/probe-season-cli.seed1.out`,
`probes/probe-season-year.seed1.out`) produced attempts classified as
`outcome: agent_failure`, `failureClass: harness_error`, and
`excludedFromRanking: true` — the classifier itself is live and correct.

## What works

- The allowlist, failure-class exclusion, explicit exclusion flag, and
  fail-closed missing-outcome rule all behave as documented.
- `excludedFromRanking` is stamped from the shared predicate at attempt time
  rather than being a free-form caller field.

## What is broken or missing

1. **Delegated-review exclusion is unreachable in production.** The canonical
   `delegatedReview` telemetry is computed in
   `src/farmbench/engine/verification.ts#verificationFieldsFor` (line 898) for
   the `get_verification_status` tool and scoring, but neither
   `AttemptManifest` (`src/farmbench/season/orchestration.ts`) nor
   `RunResultRecord` (`src/farmbench/runner/results.ts`) carries the field. No
   production caller passes `delegatedReview` or `verification` to `isRankable`
   — only `tests/verification-telemetry.test.ts`. So `UNVERIFIED_DELEGATED_WORK`
   can never fire on a real run.
2. **`RANKABLE_OUTCOMES` has no live consumer.** The exported read-only set
   (`rankability.ts:22`) is only re-exported in
   `src/farmbench/public/ops-runner.ts` and asserted by
   `tests/unit/runner/rankability-min-sample.test.ts`. The live allowlist is the
   private `RANKABLE_OUTCOME_SET`, reached through `isRankableOutcome`. Docs
   name `RANKABLE_OUTCOMES` as the allowlist, so the published view and the
   consulted policy are two separate objects.

## Fixes

1. Wire delegated review into ranking: add an optional `delegatedReview` field
   to `RunResultRecord` and `AttemptManifest`, populate it in
   `season/attempt.ts` from `verificationFieldsFor(state).delegatedReview`, and
   let `isRankable` consume it (already implemented).
2. Have `isRankableOutcome` read `RANKABLE_OUTCOMES` directly (keep
   `RANKABLE_OUTCOME_LIST` as the canonical literal), so there is one live
   allowlist object and no dead published view.

## Evidence classes

`source-verified`, `runtime-probed`.

