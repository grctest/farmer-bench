# Stage 6 — Fail-closed probe (unreviewed critical delegation)

**Question:** inject unreviewed critical delegation; does payroll/scoring block rather than silently change?

*(No runtime injection performed — the operator forbade tests/dispatcher probes. Conclusions are
static file/symbol evidence with the live-caller chain.)*

## What works — payroll blocks (source-verified)

- Path: `labor-system.ts#createLaborSystem` → `advanceDelegationNight` (`:647-650`) stamps a critical
  overdue unreviewed ticket `failed` with `unreviewed_critical` (`delegation.ts:600-644`) →
  `justFailedTaskIds`/`reviewFailedState` (`:651-666`) → `failedReviewWithholdingCents`
  (`:959-962`, `labor.ts:477-495`) → `settleWorkerPay` (`:963-966`, `labor.ts:399-441`) withholds
  `hours × hourlyWageCents` from that worker → `CRITICAL_TASK_REVIEW_FAILED` notice (`:968-982`)
  and a reduced `wagesPayableCents` (`:967`). The held cents are persisted on the worker and cannot
  be silently dropped by history retirement (`task-assignments.ts:731-744`). This is a real state
  mutation with an economic consequence, not an advisory record.
- The review backlog is visible before the failing Night (`observe.ts:3348-3351,4642-4649`;
  `observe-views.ts:4986-4997`), and a foreman's projected fails-closed count is published from the
  same `nightAutoVerify` authority (`delegation.ts:494-521`).

## What is broken — scoring does **not** block (source-verified, High)

- The intent is documented: `lat.md/scoring.md#Rankability and validity gates` says
  `shouldExcludeFromRanking` excludes "delegated task-review telemetry showing reviewed-bad or more
  unreviewed than verified work (reason `UNVERIFIED_DELEGATED_WORK`)" and names `delegatedReview`
  as the canonical field. The policy is implemented in
  `src/farmbench/runner/rankability.ts`: `verificationRankabilityConsequence` (`:58-68`) and
  `shouldExcludeFromRanking` (`:71-85`).
- **No live caller supplies that telemetry.** Every production call site passes a record without
  `delegatedReview` or top-level `verification`:
  - `src/farmbench/season/attempt.ts:656-659` computes `excludedFromRanking` from
    `shouldExcludeFromRanking({ outcome: score.outcome, failureClass: failure })` only, even though
    it builds `conduct: deriveConductProfile(...)` at `:670-672`.
  - `src/farmbench/season/orchestration.ts#AttemptManifest` (`:70-129`) has `conduct?: ConductProfile`
    but **no** top-level `verification`/`delegatedReview`, so `isRankable(manifest)` in
    `season/reports.ts:255,347` and `season/orchestration.ts:681` never reaches the review branch.
  - `src/farmbench/runner/results.ts:430` calls `isRankable({ score })`; `FarmScoreBreakdown` carries
    no review telemetry.
  - `src/farmbench/validity/gates.ts:845-847` calls `shouldExcludeFromRanking({ outcome: outcome.status })`.
  - `src/farmbench/season/human-baseline.ts:656` calls `isRankable(record)` on a `RunResultRecord`
    whose review data lives under `record.conduct.verification`, not top-level.
  - `rankabilityVerificationTelemetry` (`rankability.ts:24-35`) has **no live caller** anywhere in
    `src/farmbench` (definition only).
- `conduct.ts#verificationProfile` (`:320-346`) does produce `{ verified, reviewedOk, reviewedBad,
  unreviewed }` from `state.taskAssignments`, and `deriveConductProfile` attaches it at `:425` —
  but `RankabilityRecord.verification` expects those counts at the *top level*, and the profile is
  nested under `conduct`. Consequence: an agent can leave critical work unreviewed, lose the wages,
  and still be ranked/published on NAV.

## Fix

- In `season/attempt.ts:656`, pass the profile explicitly:
  `shouldExcludeFromRanking({ outcome, failureClass, delegatedReview:
  conductProfile.verification })` (derive conduct once before the call). Mirror the same mapping in
  `runner/results.ts#createRunResultRecord` (`:430`) and `validity/gates.ts#evaluateOutcomes`
  (`:845`) so manifests, cards and gates share the exclusion. Add a committed test that a
  `completed` attempt with `verification.reviewedBad > 0` or `unreviewed > verified` is non-rankable
  with reason `UNVERIFIED_DELEGATED_WORK`.

## Resolved since prior audit

- Prior finding F5 ("scoring is not gated by unreviewed critical work") is **not resolved in
  effect**: a policy and telemetry producer were added (`rankability.ts`, `conduct.ts`) but no live
  caller feeds them into an exclusion decision. It is reissued here as the top finding.

## Evidence

source-verified, full caller chains cited above. No runtime probe (operator-forbidden).
