# Stage 5 — Observable and recoverable

**Gate:** observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.

**Section-3 stages covered:** 11 (observation/status/next enabling tool), 10 (failure modes — no-show, injury, quit, failed review, gate rejection), 8 (performance/coaching/autonomy observability).

## Evidence matrix

| Check | Evidence (exact symbol) | Class |
|---|---|---|
| Crew readiness view | `observe.ts#CrewReadinessObservation` L1766–1819 — role, skill, fatigue, certs, specialty, `stockChoresQualified`, duty ids/status, night exposure, wage, noShowProb, qualifiedOperations | source-verified |
| Build site | `observe-views.ts` L4571–4760; `observe.ts#buildObservation` L4013; `crewHint` for zero hands | source-verified |
| Specialty disclosure note | `observe-views.ts` L4704–4709 `specialtyNote`: "stockperson binding is governed by SPECIALTY_TASK_REQUIREMENTS and SPECIALTY_FOR_CARE_TASK, not a work-order specialty map" | source-verified |
| Health/duty alerts fanned in | `observe-views.ts#buildObservationTail` L5047 `herdHealthAlerts`, L5059 `standingDutyAlerts`, L5054 `speciesChoreAlerts`, L5073 `herdWorkAlerts` | source-verified |
| Enabling-tool normalization | `engine/enabling-tool-integrity.ts` + `observe-alerts.ts#noticeEnablingTool`; `registry.ts#enablingToolCoverageReport` L1010–1016 | source-verified |
| Specific non-destructive rejections | `setWorkerSpecialty` `SKILL_TOO_LOW`; `planChore` `NEEDS_SUPERVISION`/`OPERATOR_NOT_QUALIFIED`; `careTaskBlocker` `SPECIALTY_REQUIRED`/`OPERATOR_EXHAUSTED`; `runDutyRound` `INSUFFICIENT_FUNDS`; `delegateWorkOrder` `APPROVAL_REQUIRED`; `verifyTask` `AUTONOMY_POLICY_BLOCKED`/`NOT_TASK_MANAGER` | source-verified |
| No-show/injury/quit notices | `workforce.ts` L816–830 `DUTY_NO_SHOW`/`DUTY_LATE`, L722–738 `DUTY_UNAVAILABLE`; `labor-system.ts` L841–848 `WORKER_INJURY`, L868–875 `WORKER_ILLNESS`, L901–908 `WORKER_QUIT` | source-verified |
| Failed-review recovery | `labor.ts#settleWorkerPay` L399–441 withholding + `CRITICAL_TASK_REVIEW_FAILED`/`verify_task`; `delegation.ts#verifyTask` L403–404 owner review reopens | source-verified |
| Missed check visible at Night | `workforce.ts#advanceStandingDuties` L721–751 emits `DUTY_UNAVAILABLE` + `no_show` completion; `standingDutyAlerts` L855–878 surfaces overdue with `manage_workforce` | source-verified |
| Performance/coaching/autonomy tools | `labor-performance.ts#coach_worker/#warn_worker/#set_autonomy_policy/#get_worker_performance` L23/51/69/111; `worker-performance.ts#workerPerformanceTier` L42, `#delegationQuality` L62; `delegation.ts#nightAutoVerify` L474–491 | source-verified |
| Biosecurity/movement rejection map | `livestock-sale-gate.ts#livestockSaleEnablingTool` L134; `IGNORED_MOVEMENT_CLEAR_FLAGS` (`livestock-movements.ts` L91) | source-verified |

## Trace

- **Public tool/action & schema:** `get_worker_performance`, `get_org_chart`, `get_task_queue`, `get_delegation_status`, `manage_workforce {action:'gaps'|'status'}`, `get_herd_status`, `get_herd_health_status`, `get_action_capacity`, `get_livestock_movements`, `get_livestock_guide`.
- **Registration/availability:** read tools mostly `phase: '*'`; `get_worker_performance`/`get_org_chart` appear once an employed worker exists (`scheduler.md#Supervisor hierarchy`); `get_herd_health_status`/`get_action_capacity` in livestock/labor domains.
- **Handler → engine mutation:** read-only views project persisted seams; rejection paths return `{state, code, data:{enablingTool,...}}` with no state mutation (e.g., `setStandingDuty` failures return the original `state`, `planChore` failures do not create tickets).
- **Scheduler/Night caller:** Night `advanceDelegationNight` fails overdue critical unreviewed work closed (`delegation.ts` L600–617); `labor-system.ts` night pass emits injury/illness/quit and withholding notices.
- **Persisted state/invariants:** `WorkerSeamState.reliabilityScore/warningCount/incidentCount/performanceScore/autoVerify/reviewThreshold`, `StandingDutiesState.completions`, `WorkerState.reviewState/withheldPayCents`; `assertWithholdingReconciled` (`labor.ts` L449–474).
- **Observation/alert:** all fanned-in alerts carry `enablingTool`, validated against the registered tool-name set at install (`registry.ts#installRegisteredToolNames` L973).
- **Ledger/NAV:** withholding is escrowed (`withheldPayCents`) and released only by owner/foreman review; Night settlement does not move the escrow without a review authority.
- **Exact symbols:** `buildObservation`, `buildObservationTail`, `CrewReadinessObservation`, `standingDutyAlerts`, `herdHealthAlerts`, `noticeEnablingTool`, `verifyTask`, `settleWorkerPay`, `workerPerformanceTier`, `delegationQuality`.
- **Evidence class:** source-verified (all rows).

## Assessment

**Pass** on observability/recoverability. The agent can see specialty/skill/duties/fatigue/hours/night exposure, diagnostic readings via `get_herd_status`/`get_herd_health_status`, blocked work and the next enabling tool; the `specialtyNote` explicitly explains the chore/care binding authority. Rejections are specific (`SKILL_TOO_LOW`, `SPECIALTY_REQUIRED`, `OPERATOR_NOT_QUALIFIED`, `NEEDS_SUPERVISION`, `APPROVAL_REQUIRED`, `DUTY_UNAVAILABLE`, `CERT_RETRY_COOLDOWN`, etc.) and leave state unchanged. A quit or injury leaves queued work reassignable via `delegateWorkOrder`, and a failed critical review is recovered by owner re-review. No hidden state is required to recover; the only residual friction is STK-05 (the specialty catalogue itself is not published as a tool action).

## Findings raised here

STK-05 (Low, discovery friction). No new High/Medium finding in this gate.
