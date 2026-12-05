# 4 Delegation — work orders to hands/foremen

Evidence: source-verified.

| Gate | Exact source | Result |
|---|---|---|
| Registration | `delegate_work_order` `tools/registry/delegation.ts:276`, M/A/E, available only if external labor allowed + ≥1 employed (`:280-282`) | hidden pre-hire (correct) |
| Engine | `delegation.ts#delegateWorkOrder:668`: manager must supervise (`:679`); order must be queued/**proposed** (`:687-689`, proposed→queued `:716`); employed worker (`:690-693`); fatigue≥90 or injury → `OPERATOR_EXHAUSTED` (`:697-699`); foreman + spray/harvest → `FOREMAN_NOT_AUTHORISED` via `foremanCanAssignOrder:532`/`FOREMAN_BLOCKED_OPERATIONS:524` (`:700-702`); spend → `APPROVAL_REQUIRED` via `withinSpendAuthority` + `delegatedJobCostCents` (`:703-706`); qualification callback → `OPERATOR_NOT_QUALIFIED` (`:707-712`) | all gates enforced engine-side; handler passes `operatorQualifiedForOperation` (`registry/delegation.ts:296-297`) |
| Recovery hint (CRE-02) | `OPERATOR_EXHAUSTED` → `enablingTool:'rest_worker'` (`registry:317-318`); `rest_worker` (`labor.ts:792`) books `timeOffDays=max(1,ceil((fatigue-89)/12))`, Night sheds 12/rested night, no cash; owner tool `rest_until_fit` with workerId → `TOOL_NOT_AVAILABLE` + `rest_worker` hint (`labor.ts:857-872`) | **Not a dead end** — resolved |
| Persistence/scheduler | delegated `operatorId` preference persists on order; scheduler owns progress/fuel/wear, emits `WORK_ORDER_REASSIGNED` when hand unavailable (lat `scheduler#Supervisor hierarchy`); ops-log entry once-guarded (`delegation.ts:734-753`); notice `WORK_ORDER_DELEGATED` unique-id | Pass |
| Foreman chore allowlist | `FOREMAN_TASK_ALLOWLIST:506` (water_round(s), records_filing, parts_run, forage_cut_check, feeding_assist, fence_patrol, ditch_mowing, lane_culvert_check) + `foremanCanAssign:519` for chores; work-order blocklist separate above | Pass — two predicates, both published |

Error hints: `UNKNOWN_WORK_ORDER→get_work_orders`, `WORK_ORDER_NOT_QUEUED→activate_work_order`, `OPERATOR_NOT_QUALIFIED→manage_workforce` (`registry:313-321`). Verdict: **Pass** (source). Runtime completion of a delegated order under Night rest not probed.
