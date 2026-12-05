# 5 Task lifecycle — review, blockers, refusal, reinstruction

Evidence: source-verified.

| Tool | Registration | Engine (`delegation.ts`) | Night/observation |
|---|---|---|---|
| `verify_task` `registry/delegation.ts:69` | M/A/E + employed gate | `verifyTask:226`: haul-order path (operator seam + verification outcome `:239-283`); lifecycle path: terminal except failed-critical reopen (`:300-308`); manager checks (`:309-318`); foreman needs seam policy + `autoVerify` + score≥floor else `FOREMAN_NOT_AUTHORISED`/`AUTONOMY_POLICY_BLOCKED` (`:322-339`); owner unconditional, releases withheld pay on failed→ok bounded (`:358-401`, `assertWithholdingReconciled`) | `advanceDelegationNight:420`: overdue critical w/o review → `failed` (fail-closed), or auto-`verified` only if manager seam `autoVerify` + score≥floor (`:447-453`); verification outcomes recorded once (`:478-500`) |
| `report_task_blocker` `:163` | M/A/E + employed | `reportTaskBlocker:560` bounded 200ch, ≤8 msgs (`MAX_TASK_MESSAGES:537`) | visible in `get_task_queue` |
| `request_task_clarification` `:190` | same; empty → `VALIDATION_ERROR` | `requestTaskClarification:574` | recorded as blocker |
| `refuse_task` `:221` | same; empty reason rejected | `refuseTask:591` → status `refused`, bounded reason | holds for reinstruction |
| `reinstruct_task` `:248` | same | `reinstructTask:609`: non-terminal only (`TASK_NOT_REINSTRUCTABLE` for done/verified/failed `:624-630` — note `refused` *is* reinstructable by design); re-scores via `scoreTaskInstruction`, appends audit, clears blockers, status `accepted` | instruction quality re-scored + audited |

Separation of scores (prompt §4): reliability `task-assignments.ts#reliabilityScoreFor` (neutral `DEFAULT_RELIABILITY_SCORE`) ≠ performance `worker-performance.ts#performanceScore` (neutral `DEFAULT_PERFORMANCE_SCORE`) ≠ delegationQuality review discipline — fed to conduct once via `runner/conduct.ts#deriveConductProfile:425` (`delegationQualityPct`), per lat `machinery-labor#Worker performance and coaching`. Caller-attestation note CRE-V6-06 (Low): `verify_task`/`reinstruct_task` accept caller `reviewerId`/`managerId` (`registry:82-93,259-260`); engine validates that named supervisor's seam policy, but in a single-agent session the owner *asserts* the foreman identity. Bounded, not a privilege mint (checks are real), but undocumented attestation.
