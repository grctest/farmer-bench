# Stage 7 — Profit

Scope: compare calibrated autonomy with blind trust under the same fixed seed through task
quality, rework, withheld wages, urgency cover, scheduler capacity, and sales/NAV. Verify a
second delegation/review cycle, year-boundary task retention, hierarchy/task invariants, and
terminal settlement without assuming profitability.

## Verdict for this stage (post-remediation)

**Technical gap fixed; economic result still not measured.** D-01 is implemented and
verified: delegated-review telemetry now drives `excludedFromRanking`, so a blind-trust run
with reviewed-bad or unreviewed critical work is excluded from ranked leaderboards. No
fixed-seed 365-day dispatcher run was executed in this pass, so the economic comparison is
not claimed.

### Pre-remediation snapshot (2026-12-29)

**Not established.** No fixed-seed 365-day dispatcher run was executed, so no economic
comparison is claimed. Source evidence identifies the settlement paths that would carry the
delta and one correctness gap (D-01) that keeps a blind-trust run rankable.

## What the source says would move money (source-verified)

| Channel | Engine path | Where it lands | Evidence |
|---|---|---|---|
| Task wage accrual | `planChore` → `worker.payAccruedCents` | payroll `wagesPayableCents` → `pay_payroll` cash debit | source-verified |
| Withheld failed review | `settleWorkerPay` with once-keyed `failedReviewWithholdingCents` | `withheldPayCents`; released on `verify_task` into `wagesPayableCents` | source-verified |
| Vague instruction penalty | `planChore` 1.5× effective hours | more wage + fatigue hours; `choreHoursToday` reserve reduces schedulable capacity | source-verified |
| Rework | `recordVerificationOutcome` `reworkHours: 1` on bad/unreviewed | `verification.outcomes`; no direct cash posting | source-verified |
| Urgent cover | `hireSurgeMultiplier` / `hiringCostCents` | hiring cost debit (cash) | source-verified |
| Scheduler capacity | `capacityResourcesForState` (1 + employed crew), overhead reserve, chore hours | fewer slots while chores are reserved | source-verified |
| Work-order fuel/wear | `postWorkOrderCosts` | `fuel`/`repairs` debit, `cash` credit | source-verified |
| Sales/NAV | `scoreFarmRun` reading `state` | NAV includes cash, inventory, livestock, machinery at holding/forced basis | source-verified |
| Delegation quality | `delegationQuality` → `conduct.delegationQualityPct` | **non-scoring conduct telemetry** (never NAV) | source-verified |

## Second cycle / year boundary

- `advanceDelegationNight` treats `task.yearIndex < clock.yearIndex` as overdue, so prior-year
  unreviewed critical tickets fail closed at the first Night of the new year rather than
  persisting forever.
- `retireSettledTaskAssignments` bounds history (`maxTaskAssignments = 120`, retention 80)
  and only retires earlier-day tickets, so year-boundary state stays within the invariant
  bound.
- `assertDelegationState` runs every validated tick, so a second cycle cannot leave a
  hierarchy or task invariant broken.
- Terminal settlement (`terminalSettlementPosting`) applies only on the forced-liquidation
  basis; delegation itself never writes NAV.

## Rankability consequence (D-01, still open — High)

- `isRankable` / `shouldExcludeFromRanking` (`runner/rankability.ts:133`) computes
  `verificationRankabilityConsequence(record.delegatedReview ?? record.verification)`, which
  excludes when `reviewedBad > 0` or `unreviewed > verified` (reason
  `UNVERIFIED_DELEGATED_WORK`).
- In production, however, `AttemptManifest` is built at `season/attempt.ts:651-665` with
  `shouldExcludeFromRanking({ outcome, failureClass })` only — no `delegatedReview` field is
  ever populated. `rankabilityVerificationTelemetry` has no non-test caller, and
  `delegationVerificationTelemetry` is only read by `get_verification_status`.
- Consequence: a "blind trust" 365-day run whose critical delegated tasks are
  `reviewed_bad`/`unreviewed_critical` **still ranks normally**. The economic comparison
  between calibrated autonomy and blind trust is therefore not enforced by the benchmark
  policy today.

## Economic result

- **Not measured.** No seed, ruleset, opening scenario or 365-day horizon was run in this
  pass.
- Reference profitability from other audits or a fixed seed 1 does **not** establish this
  persona's profitability.
- Source cannot prove either profitability or a loss for this strategy.

## Runtime status

Not re-probed. Procedural blocker: no operator authorisation for a fixed-seed public
dispatcher probe was supplied.

