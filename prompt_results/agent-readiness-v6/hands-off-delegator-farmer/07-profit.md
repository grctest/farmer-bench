# Stage 7 — Profit, repeatability and rankability

**Stage verdict: Not verifiable.** Technical support is partial (the delegation loop repeats and survives a year boundary in source; invariants and NAV consume settled state), but there is **no committed or probed 365-day hands-off-delegation run**, and the only committed 365-day arithmetic is unprofitable on every seed. A source-only audit must not claim persona profitability — and must not claim a successful dispatcher path.

Recorded seed/ruleset/opening/horizon: `1` / `realism_v1` / canonical `standard` / 365 days. No run executed.

## Rankability consequence (D-01, still open)

- `src/farmbench/runner/rankability.ts#verificationRankabilityConsequence` (58–68) excludes a record when `reviewedBad > 0` or `unreviewed > verified`, reason `UNVERIFIED_DELEGATED_WORK` (48–49). `shouldExcludeFromRanking` (71–85) reads `record.delegatedReview ?? record.verification`.
- Producers of delegation-review telemetry exist: `engine/verification.ts#delegationVerificationTelemetry` (722–737) derives `{source:'delegation', verified, reviewedBad, unreviewed}` from `state.extendedSystems.verification.outcomes`; `#verificationFieldsFor` (841–904) exposes it as `delegatedReview` on a **field-verification read model**; `runner/conduct.ts#verificationProfile` (320–346) derives the same shape under `conduct.verification`.
- **No consumer threads either shape onto a `RankabilityRecord`.** `season/attempt.ts:656–659` calls `shouldExcludeFromRanking({ outcome, failureClass })` only; `AttemptManifest` (`season/orchestration.ts:70–148`) has `conduct?: ConductProfile` but no top-level `verification`/`delegatedReview`; `RunResultRecordSchema`/`SealedRunResultRecordSchema` (`runner/results.ts:259–315`) likewise carry only `conduct`; `createRunResultRecord` (`results.ts:420–444`) calls `isRankable({ score })`; `buildSeasonLeaderboard`/`validateRunResultRecord` call `isRankable(record)` on those same shapes (`season/reports.ts:255,347`, `orchestration.ts:681`, `results.ts:1174,1427`); `validity/gates.ts:845–847` passes only `outcome`. `rankabilityVerificationTelemetry` (`rankability.ts:24–35`) has **no callers**.
- Consequence: a run that delegates everything without review (or that fails critical work) is scored `completed`, carries `conduct.verification` for audit, and **still ranks**. D-03 compounds this: the provider cannot record a `bad` review at all, so `reviewedBad` stays zero from provider play.
- This matches the prior RB-09 lead (`agent-extra-readiness/validity/rankability-min-sample/findings-and-fixes.md`), but the current-source trace above is the basis for the finding.

## Complete trace

| Gate | Evidence |
|---|---|
| Public tool + schema | `get_nav_breakdown`, `get_observation`, `get_delegation_status`, `get_worker_performance`, `verify_task` (outcome not exposed — D-03). Rankability itself is not a tool; it is a runner/season policy. |
| Registration / availability | `get_nav_breakdown` in `observability.ts#observabilityToolEntries` (6.6, phase `'*'`); reads available in every phase. |
| Handler / engine mutation | `engine/scoring.ts#scoreFarmRun` (dual basis), `#computeNav`, `#forcedLiquidationNav`, `#computeDetailedNav`, `#environmentalQualityBreakdown`; `season/attempt.ts#terminalSettlementPosting` posts only on the forced basis. Delegation itself posts wages through `settleWorkerPay` and `pay_payroll`, verification records through `recordVerificationOutcome` (`verification.ts`) — none creates a NAV bucket for review quality. |
| Scheduler / Night caller | `tick.ts#CANONICAL_SYSTEM_ORDER`: `labor` (36) before `finance` (40), so delegation failure/withholding precedes payroll; scoring is a reporting pass on the settled state. |
| Persisted state / invariants | `assertStateInvariants` (`state/invariants.ts`) and `assertDelegationState` (`invariants-extra.ts:680–751`) run on Night close and snapshot reads; `assertLedgerBalanced`, `stateHash`, `canonicalHash` bind the settled state. |
| Observation / alert | `get_observation` publishes the ledger-derived payable wall and `readiness`; `get_delegation_status` publishes lifecycle tasks; `get_worker_performance` publishes `delegationQuality` and withheld wages. |
| Ledger / NAV settlement | `ledger.ts#postLedgerEntry` balanced double entry, `#accountBalanceCents`; wages/rework/urgency reach cash once through the documented seams. `retireSettledTaskAssignments` (`task-assignments.ts:753–779`) keeps bounded history across phases/years while preserving live obligations; ids come from high-water sequences, so a second cycle gets fresh task/order/audit ids. |
| Exact symbols / evidence class | `runner/rankability.ts#verificationRankabilityConsequence/#shouldExcludeFromRanking`, `engine/verification.ts#delegationVerificationTelemetry`, `runner/conduct.ts#verificationProfile`, `season/attempt.ts:656–672`, `season/orchestration.ts#AttemptManifest`, `runner/results.ts#RunResultRecordSchema/#createRunResultRecord`, `engine/scoring.ts#scoreFarmRun`. **source-verified**; committed artifacts labelled separately below. |

## Evidence matrix

| Claim | Code / artifact | Evidence class |
|---|---|---|
| Rankability exclusion branch exists | `rankability.ts:58–85` | source-verified |
| Branch has no telemetry carrier on manifests/cards | `attempt.ts:656–659`, `orchestration.ts:70–148`, `results.ts:259–315, 420–444` | source-verified |
| `rankabilityVerificationTelemetry` has no callers | grep across `src`: definition only (`rankability.ts:24`) | source-verified |
| A second delegation/review cycle has fresh ids | `delegation.ts#nextTaskId` via `task-assignments.ts`, `nextAuditId`, `scheduler/work-orders.ts#allocateWorkOrderId` | source-verified |
| Year-boundary task retention is bounded and obligation-safe | `task-assignments.ts#retireSettledTaskAssignments:753–779`, `#taskAssignmentRetirable:731–744` | source-verified |
| Only committed 365-day arithmetic is unprofitable | `docs/reference/scripted-year-baseline.json`: `driver: scripted_farm_year`, `ruleset: standard`, `days: 365`, seeds 1/2/3 `profitable: false`, `profitCents` -23,045,970 / -27,508,202 / -16,597,981 | committed-artifact |
| No delegation persona lane in the committed artifact | `mechanicScenarios`/`mechanicBands`/120 `lensCounterfactuals` contain no delegation/hands-off lane; `runner/personas.ts#PERSONA_IDS` has no delegation persona | committed-artifact + source-verified |
| Seed 1 is not a profitable proof for this persona | artifact seed 1 is unprofitable; no persona run exists | committed-artifact |

## Verification split

- **Technical support: Partially functional.** The state/settlement/invariant machinery that a repeated delegation season would use is live in source; the persona's defining levers and ranking consequence are not fully reachable/connected (D-02, D-03, D-04, D-01).
- **Economic viability: Not verifiable.** No persona run, no committed delegation economics, and the generic reference year loses money on all three published seeds. No profitability claim is made.

**Finding raised in this stage:** **D-01 (High)** — see `findings-and-fixes.md`.
