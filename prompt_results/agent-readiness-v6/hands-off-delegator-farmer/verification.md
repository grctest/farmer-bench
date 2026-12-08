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

## Enhancement pass

Re-verified against current source (runtime not re-probed; fixed setup unchanged):

- D-01: `rankability.ts:24-35,58-68,71-85`; `attempt.ts:574-577`; `gates.ts:753-755`; `verification.ts:727-742,903`; `rankabilityVerificationTelemetry` still has no caller. Additionally `runner/results.ts:416` derives exclusion from `{score}` only, so the fix must reach it too.
- D-04: `tools/registry/delegation.ts:81`; wage release on an `ok` failed-critical re-review at `engine/delegation.ts:358-364`; no `inputSchema` on the delegation tools, so `runner/tool-validation.ts:139-148` stays permissive.
- D-05: `tools/registry/delegation.ts:52-61`.
- D-06: `resolveNightEmergency` at `labor-system.ts:454`, caller `:523`, tool at `registry/labor.ts:1605`.
- NEW-01: notice-id mismatch between `labor-system.ts:452` and `labor.ts:1651,1690`; notice uniqueness enforced at `invariants.ts:1290-1293`; dispatcher rejection at `dispatcher.ts:1518-1534`.

Could not re-verify: dispatcher acceptance, seeded economics, NAV, terminal settlement, year-boundary retention (no probe authorized). D-02/D-03 named by the prompt have no sections in this report, so their current status is unknown. Queries used: `shouldExcludeFromRanking|rankabilityVerificationTelemetry|delegatedReview`, `resolveNightEmergency`, `NOTICE-EMERGENCY|NOTICE-NIGHT-EMERGENCY`, `excludedFromRanking`, `OutcomeHandlingEvidence`, plus direct reads of `runner/rankability.ts`, `validity/gates.ts`, `validity/evidence.ts`, `engine/verification.ts`, `engine/labour-management.ts`, `tools/registry/delegation.ts`, `tools/registry/labor.ts`, `runner/dispatcher.ts`, `engine/labor-system.ts` and `runner/results.ts`.

Evidence classes: source-verified for all enhancement claims; runtime-probed none; committed-artifact none; historical only the prompt notes.
