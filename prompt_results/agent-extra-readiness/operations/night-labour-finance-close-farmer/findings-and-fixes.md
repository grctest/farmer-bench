# Findings and fixes — Night labour, delegation and finance close

**Verdict: READY-WITH-ONE-HIGH-GAP.** The ordered Night chain and the payroll fail-closed path are
live and observable. The scoring half of "fail closed on unreviewed critical work" is documented and
implemented as a policy but never receives telemetry from a live caller, so an unreviewed critical
delegation still ranks by NAV.

No tests or dispatcher probes were run (operator instruction); every finding cites a file/symbol pair
with its **live-caller chain, including the caller**. Runtime behavior was not re-probed.

## Severity-ranked findings

### F1 [High] Documented score/rankability fail-closed for unreviewed critical work is unwired

- **Where:** `src/farmbench/runner/rankability.ts#shouldExcludeFromRanking` (`:71-85`) and
  `#verificationRankabilityConsequence` (`:58-68`) implement the `UNVERIFIED_DELEGATED_WORK`
  exclusion documented in `lat.md/scoring.md#Rankability and validity gates`. The telemetry producer
  is `src/farmbench/runner/conduct.ts#verificationProfile` (`:320-346`), attached as
  `conduct.verification` by `#deriveConductProfile` (`:425`).
- **Live-caller chain (broken link):** `season/attempt.ts#executeAttempt:670-672` →
  `deriveConductProfile` → `conduct.verification` stored on the manifest, but the *same function* at
  `:656-659` calls `shouldExcludeFromRanking({ outcome, failureClass })` **without** the review field.
  Downstream: `season/orchestration.ts#AttemptManifest:70-129` has no top-level `verification`/
  `delegatedReview`, so `isRankable(manifest)` at `season/reports.ts:255,347` and
  `season/orchestration.ts:681` cannot trigger it; `runner/results.ts#createRunResultRecord:430`
  calls `isRankable({ score })`; `validity/gates.ts#evaluateOutcomes:845-847` calls
  `shouldExcludeFromRanking({ outcome })`; `season/human-baseline.ts:656` calls `isRankable(record)`
  on a record whose review data is nested under `conduct`.
- **Dead helper:** `rankabilityVerificationTelemetry` (`rankability.ts:24-35`) has no live caller in
  `src/farmbench` (definition only).
- **Impact:** an agent that leaves critical work unreviewed loses wages (correct) but is still
  ranked and published on NAV (incorrect per the documented guarantee). A metric that cannot change
  a decision — exactly the pattern the prompt flags.
- **Exact fix:**
  1. `src/farmbench/season/attempt.ts:656` — derive `conduct` once, then pass
     `delegatedReview: profile.verification` to `shouldExcludeFromRanking({ outcome, failureClass,
     delegatedReview })`; store the resulting `excludedFromRanking` (already done at `:656`).
  2. `src/farmbench/runner/results.ts:430` — `isRankable({ score, delegatedReview: conduct?.verification })`.
  3. `src/farmbench/validity/gates.ts:845` — pass the attempt's `verification`/`delegatedReview`
     alongside `outcome` from `OutcomeHandlingEvidence`.
  4. Optionally add top-level `delegatedReview` to `AttemptManifest` (`season/orchestration.ts:70`)
     so `isRankable(manifest)` works without extra plumbing.
  5. Committed test: `completed` outcome with `reviewedBad > 0` or `unreviewed > verified` ⇒
     `isRankable === false`, reason `UNVERIFIED_DELEGATED_WORK`.
- **Evidence:** source-verified caller chains; no runtime probe.

### F2 [Low] Owner-only Night branch skips the delegation pass despite its comment

- **Where:** `src/farmbench/engine/labor-system.ts#createLaborSystem` owner-only branch
  (`:623-644`) calls `runNightDomainPasses(alone, clock, seed, isNight, options.crops)` at `:628-634`;
  `#runNightDomainPasses` (`:520-528`) only calls `advanceDelegationNight` when the fourth argument
  `delegationAdvanced` is false. At Night that argument is `true`, so `:528` is skipped. The comment
  at `:624-625` claims every hired-labour domain pass still runs. The hired branch explicitly
  advances delegation at `:647-650` before payroll and also passes `isNight` at `:1174`.
- **Impact (ranked Low, was Medium in the prior audit):** unreachable through the public tool
  surface — `assign_task` (`tools/registry/labor.ts:1120-1122`) and `verify_task`
  (`tools/registry/delegation.ts:73-74`) both require an employed worker, so an owner-only farm has
  no task assignments or review flags. The non-Night phases do call `advanceDelegationNight`
  (`:636`), which closes overdue tickets earlier in the day. Latent inconsistency, not an
  agent-visible failure.
- **Exact fix:** at `:628-634` pass `false` (rename parameter `delegationAlreadyAdvanced` and set it
  only at `:1174` where the hired path really advanced it); update the comment.
- **Evidence:** source-verified (`labor-system.ts:520-528,623-650,1173-1174`).

### F3 [Low] Inner Night domain pass order is unasserted

- **Where:** `src/farmbench/engine/labor-system.ts#runNightDomainPasses` (`:519-559`): delegation
  (`:528`) → reliability (`:529`) → performance (`:530`) → … → compliance/emergencies (`:556-557`).
  Only the top-level `tick.ts#CANONICAL_SYSTEM_ORDER` is asserted (`tick.ts:90-93,144-163`) and
  pinned by `tests/unit/engine/tick.test.ts:73-92`; nothing pins the inner sequence.
- **Impact:** a reorder changes `lastScoredTaskId`, `incidentCount`, payroll withholding inputs and
  the run hash with no failing check or published list.
- **Exact fix:** export `NIGHT_DOMAIN_PASS_ORDER`, assert the helper's sequence against it, and add a
  committed test asserting `indexOf(advanceDelegationNight) < indexOf(advanceWorkerPerformanceNight)`
  plus that a freshly failed task bumps `incidentCount` before finance close.
- **Evidence:** source-verified + committed-artifact (top-level order only).

### F4 [Low] No consolidated "why payroll/score was blocked" report

- **Where:** the evidence exists but is scattered — `observe.ts#Observation.reviewBacklog`
  (`:3348-3351`, filled `:4642-4649`), `observe-views.ts:4986-4997` (`crew:review_backlog` alert),
  `observe-alerts.ts#crewPayRampProjection` (`:4342-4356`), `observe.ts:4369` (`systems`),
  `labor-system.ts:968-982` (withhold notice) and `labor-payroll.ts:215-218`
  (`reviewWithheldCents`). No tool renders a single Night settlement/score explanation of a blocked
  decision, and the score block does not actually occur (F1).
- **Impact:** an agent must join several views to understand that wages were withheld; it cannot see
  a score gate at all.
- **Exact fix:** add a read-only `get_night_settlement` entry (or extend `get_finance`) that projects
  `systems` order, `reviewBacklog`, per-worker `withheldPayCents`/`lastSettledPayCents`, the
  `CRITICAL_TASK_REVIEW_FAILED` notices and — once F1 is fixed — the rankability consequence with
  `enablingTool: 'verify_task'`.
- **Evidence:** source-verified.

## Verified working (no change needed)

- `delegation.ts#advanceDelegationNight` (`:580-657`) fails overdue unreviewed critical work closed
  and records `unreviewed_critical`; `nightAutoVerify` (`:474-492`) gates auto-review on an available
  foreman with a policy.
- `worker-performance.ts#advanceWorkerPerformanceNight` (`:270-331`) has one live caller
  (`labor-system.ts:530`) and runs immediately after delegation.
- `finance-system.ts#createFinanceSystem` (`:130-196`) settles only on Night (`:139-142`) after
  `labor` in `tick.ts#CANONICAL_SYSTEM_ORDER`; live callers: `systems.ts:205`,
  `detection-sweep.ts:119`.
- `labor.ts#settleWorkerPay` (`:399-441`) is called once per Night (`labor-system.ts:963`) and prices
  withholdings from `failedReviewWithholdingCents` (`labor.ts:477-495`) over review-derived failed
  tasks (`labor-system.ts:651-666`).
- `finance/payroll-night.ts#payrollPenaltyNight` (`:94-154`) consumes the post-labour wage bill.
- `tick.ts#runTick` (`:83-120`) rejects out-of-order/duplicate sets; `facade.ts:328,340` and
  `dispatcher.ts:467` supply the expected set.

## Resolved since prior audit

| Prior finding | Status | Current evidence |
|---|---|---|
| F1 Owner-only farms skip the delegation Night pass | **Still present, downgraded to Low** | `labor-system.ts:627-637,1174`; not tool-reachable (`labor.ts:1120-1122`, `delegation.ts:73-74`). Reissued as F2. |
| F2 Withheld pay has no release path in settlement | **Resolved** | `delegation.ts#verifyTask:403-443` releases `withheldPayCents` and restores `wagesPayableCents` on successful review of a failed critical task; `machinery-labor.md#Worker performance and coaching` confirms the single authority. |
| F3 Night domain pass order unasserted | **Still present** | `labor-system.ts:519-559`; reissued as F3. |
| F4 Unreviewed critical items not surfaced before the failing Night | **Resolved** | `observe.ts:3348-3351,4642-4649` (`reviewBacklog`), `observe-views.ts:4986-4997` (`crew:review_backlog` alert), `delegation.ts:494-521` (per-foreman projection). |
| F5 Scoring not gated by unreviewed critical work | **Attempted but not resolved in effect** | `rankability.ts:58-85` policy exists; no live caller passes telemetry (`season/attempt.ts:656-659`, `season/orchestration.ts:70-129`, `runner/results.ts:430`, `validity/gates.ts:845`). Reissued as F1 [High]. |
| Orientation gap: pass order not published | **Resolved** | `observe.ts:2707,3739-3747,4369` publishes ordered `systems`. |

## Evidence convention

`source-verified` = read in this checkout with the cited file/symbol and caller chain;
`committed-artifact` = committed doc/test; `runtime-probed` = none (operator-forbidden); the
fixed-seed `--seed 1` dispatcher probe was deliberately skipped, so no runtime conclusion is
claimed.
