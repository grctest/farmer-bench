# Verification

## Fixed evidence setup

- Seed: 42
- Ruleset: current
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime: **not re-probed** (no dispatcher probe was authorized; no model
  provider was run; no `bun test` or check chain was run).

## What was verified (source-verified)

- Every named delegation symbol exists at its current owner:
  `canSupervise`, `orgChart`, `assignReport`, `assertOrgHierarchy`,
  `verifyTask`, `reinstructTask`, `delegateWorkOrder`, `advanceDelegationNight`,
  `foremanCanAssign`, `foremanCanAssignOrder`, `FOREMAN_BLOCKED_OPERATIONS`,
  `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE` in `engine/delegation.ts`;
  `setAutonomyPolicy`, `taskReviewScore`, `performanceScore`,
  `delegationQuality`, `advanceWorkerPerformanceNight` in
  `engine/worker-performance.ts`; `withinSpendAuthority`, `setSpendLimit`,
  `MAX_SPEND_AUTHORITY_CENTS` in `engine/workforce.ts`;
  `operatorQualifiedForOperation` in `engine/scheduler/index.ts`;
  `failedReviewWithholdingCents` in `engine/labor.ts`.
- Night callers: `advanceDelegationNight` (labor-system.ts:495, 608, 621),
  `advanceWorkerPerformanceNight` (497), `resolveNightEmergency` (454).
- `get_delegation_status` is registered exactly once
  (tools/registry/delegation.ts:330).
- D-01: `shouldExcludeFromRanking` is called without delegated-review
  telemetry at attempt.ts:574 and gates.ts:753;
  `rankabilityVerificationTelemetry` has no caller.

## What was not verified

- Dispatcher acceptance and end-to-end execution of the delegation tools.
- Seeded economic outcome (calibrated vs blind trust), NAV, terminal
  settlement, second-cycle repeatability, year-boundary task retention.
- Any runtime behavior of `advanceDelegationNight` against a real state.

## Search queries used

- `export (function|const) (canSupervise|orgChart|assignReport|assertOrgHierarchy|delegateWorkOrder|foremanCanAssign|verifyTask|reinstructTask|advanceDelegationNight|FOREMAN_BLOCKED_OPERATIONS|FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE)`
- `export (function|const) (setAutonomyPolicy|taskReviewScore|performanceScore|delegationQuality|advanceWorkerPerformanceNight|withinSpendAuthority|setSpendLimit|MAX_SPEND_AUTHORITY_CENTS|operatorQualifiedForOperation|failedReviewWithholdingCents)`
- `advanceDelegationNight|advanceWorkerPerformanceNight|resolveNightEmergency|verificationRankabilityConsequence|recordVerificationOutcome`
- `rankabilityVerificationTelemetry|isRankable\(|shouldExcludeFromRanking\(|RankabilityRecord`
- `delegatedReview|DelegatedReviewVerification|reviewedBad|unreviewed`
- `name: '(set_autonomy_policy|hire_worker|promote_worker|assign_task|coach_worker|warn_worker|get_worker_performance|get_action_capacity|get_observation|get_delegation_status)'`

## Evidence summary

- source-verified: 30+ claims.
- committed-artifact: 0 used.
- runtime-probed: 0.
- historical: the prompt's dated leads, used only as pointers.
