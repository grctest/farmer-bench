# Gate 6 - Observable and actionable

**Verdict: PARTIAL**

**Evidence class:** source-verified.

The observation layer discloses origin, ids, deadline and enabling tool for most hops, and every sale refusal names a clearing tool through `livestockSaleEnablingTool`. Three gaps remain: acute herd disease has no alert naming its treatment tool, several notice codes are unmapped in `NOTICE_TOOL_BY_CODE`, and `WORKER_INJURY` points at `hire_worker` although `rest_worker` is the recovery action.

| Path | Earliest observation | Origin/id/severity | Deadline | Enabling tool | Verdict |
|---|---|---|---|---|---|
| Animal -> herd/cohort | `HERD_INFECTION` / `HERD_PREVALENCE` notices; `HerdDetailView` standstill/withdrawal; sale refusal | Yes | `daysRemaining` on standstill; prevalence is a percentage | No: both notices are unmapped; the sale refusal names `manage_livestock action:treat` / `action:standstill_status` | PARTIAL |
| Herd -> buyer/processor | Gate refusal payload (`code`, `reason`, `pathogen`, `daysRemaining`, `enablingTool`) | Yes | days remaining where applicable | Yes (`livestockSaleEnablingTool`) | PASS |
| Wet grain -> bin/dryer/buyer | `WET_HOLDING_LIMIT` and `SILO_HEATING` notices; `get_storage_status` risk view | Yes (lot id, limit hours, realized loss) | Limit hours | Yes: both map to `manage_storage` | PASS |
| Broken machine -> missed window | `MACHINE_BREAKDOWN`, `MACHINE_GROUNDED`; paused-order alert | Yes | `readyTick`, resume window | Yes: `repair_machine` + `activate_work_order`; `OVERDUE_ORDER` -> `get_work_order_resume` | PASS |
| Water -> soil -> crop | `BURST_PIPE` notice; `fieldDecisionProjection` `nextRejectionCode`; `WATER_REJECTION_SENTENCES` | Yes | Burst until day; winterisation day 280 | Refusal code maps `PIPE_BURST_ACTIVE` -> `repair_burst_pipe`; the notice itself is unmapped | PARTIAL |
| Air/drift -> neighbour | `SPRAY_DRIFT_COMPLAINT` notice; `complaintChain`; `fieldDecisionProjection` spray verdict | Yes (neighbour id, magnitude) | n/a | No mapping for the notice code; `respond_to_complaint` exists but is not named | PARTIAL |
| Shared people -> capacity | `WORKER_INJURY`, `WORKER_ILLNESS`; `OPERATOR_EXHAUSTED` refusal names `rest_worker` | Yes | Absence days | `WORKER_INJURY` -> `hire_worker`; `WORKER_ILLNESS` unmapped; the refusal path correctly names `rest_worker` | PARTIAL |
| Storage/finance -> NAV | `cashFlow`/`get_upcoming_obligations`; covenant alerts; `forcedWindowDeadline` | Yes | Due day, days until | Yes: `get_lender_status`, `sell_spot`, enabling tools on obligations | PASS |

`observe-alerts.ts#noticeEnablingTool` resolves only codes present in `NOTICE_TOOL_BY_CODE` (lines 4406-4532) and validates the reference through `enabling-tool-integrity.ts#isRegisteredToolReference`. A missing mapping is therefore an honest `undefined`, not a phantom tool - but it is still an unactionable notice for a text-only agent. See F-03-04.
