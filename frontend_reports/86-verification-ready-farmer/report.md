# The verification-ready farmer

## Verdict
**Playable with manual fallback** - audit, verification, and log tools all exist and render in Manual, but Guided Farm has zero audit surface and no dedicated dashboard makes duties, chain rows, checks, or priced findings visible in one place.

## Player loop
- Orient: lifecycle duties, chain-audit rows, records status, task queue, observation alerts.
- Execute the tools each duty names (husbandry, assign task, domain actions), then record chain audit evidence with a valid chain id/duty id.
- Run verification checks (dig, stand count, coverage, spray card, loss, bin probe, feed audit, calibration) against real work orders.
- File log entries; review delegated tasks; close findings before they price.
- Compile the audit packet, keep the cycle clean, and repeat.

## Required actions
- Reads/orientation: `get_lifecycle_duties`, `get_chain_audit`, `get_records_status`, `get_task_queue`, `get_observation`.
- Duty execution: `husbandry_task`, `assign_task`, domain actions named by each duty, `record_chain_audit`.
- Verification: `verify_field` with eight check kinds, `verify_task`.
- Records: `file_log_entry`, `compile_audit_packet`.
- Advance: `end_phase`, `advance_one_day`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
| --- | --- | --- | --- | --- |
| Lifecycle duty list | No | Yes (`get_lifecycle_duties` inbox) | Partial | No duty board |
| Chain audit rows/record | No | Yes (`chainId`/`dutyId` typed) | Partial | No picker for chain/duty ids |
| Records status/log entry | No | Yes (`file_log_entry`) | Partial | No records-due card |
| Verification checks | No | Yes (`verify_field`, `checkKind` enum) | Partial | No check wizard or outcome summary |
| Task review | No | Yes (`verify_task`, task id typed) | Partial | No task queue in Guided |
| Audit packet | No | Yes (`compile_audit_packet`) | Partial | No clean-audit feedback |
| Priced findings/notices | No | Partial (inbox/ledger text) | Partial | No finding list with price |
| Fixed-seed replay | No | No | Yes | Human creation exposes only blind seed |

AI note: `/ai` can run an autonomous model with the same tools, but it cannot load this persona prompt or take over the session; the cockpit is a job runner, not an audit assistant.

## Critical gaps
1. **No Guided coverage at all.** None of the audit verbs (`get_lifecycle_duties`, `record_chain_audit`, `verify_field`, `file_log_entry`, `verify_task`, `compile_audit_packet`) appear in `action-catalog.ts`. The scenario is invisible in the primary mode.
2. **No audit dashboard.** Duties due, missing chain rows, completed work without records, critical unreviewed tasks, and priced findings are scattered across read-tool inbox entries and observation fields. There is no "what needs evidence today" view.
3. **Ids are hand-typed.** `chainId`, `dutyId`, and `taskId` have no entity pickers (only fields, herds, work orders, machines, workers, housings, crops, products). The player must copy them from inbox text/raw JSON. Work-order ids do have a picker, so `verify_field` is the easiest of the group.
4. **No verification outcome history.** Each `verify_field` envelope is text; there is no list of checks by field/work order, no finding price, and no follow-up order status.
5. **No records coverage view.** `get_records_status` output is prose; the player cannot see which actions lack logs or which logs were machine-filed versus agent-filed.
6. **No task review queue in Guided.** `get_task_queue` and `verify_task` are Manual-only; the delegation side of conduct is invisible.
7. **No audit packet feedback.** `compile_audit_packet` returns data but there is no clean-audit credit, certification effect, or stewardship signal in the UI.

## Recommended UX
- Add an **Audit card** to Guided: duty rows with due window and the enabling tool, missing chain rows, records due, critical unreviewed tasks, and priced findings.
- Add Guided actions for `record_chain_audit`, `verify_field`, `file_log_entry`, and `verify_task`, each with entity pickers (chain/duty/task ids from read output).
- Turn `get_lifecycle_duties` and `get_chain_audit` into structured tables (duty, window, status, last evidence, missing/waived counts) instead of inbox prose.
- After a check, show the outcome, finding price, follow-up order, and notice in one row.
- Add a records-coverage strip (actions vs logged vs auto-logged).
- Expose the audit-packet button and the resulting clean-audit signal.

## Priority
**P1** - the persona is fully playable only through Manual and has no feedback loop for evidence or findings. The Audit card is the first Guided surface worth building.

## Acceptance script
1. Start Guided Farm; confirm no audit, verification, records, or task-review actions exist.
2. Open Manual mode; run `get_lifecycle_duties` and `get_chain_audit`; read the inbox.
3. Record a chain audit by typing the chain/duty ids; run `file_log_entry`; run `verify_field` with a work-order id and `checkKind=dig_check`.
4. Run `get_records_status` and `verify_task` (typing a task id from the queue).
5. Run `compile_audit_packet`; check whether any clean-audit credit or finding price is visible in the UI.
6. Open `/ai` and launch a run; confirm no persona prompt or audit-specific cockpit exists.

## Core dependencies (out of scope)
- No core tool is missing: the lifecycle, chain-audit, records, verification, task-review, and audit-packet tools all exist in `src/farmbench`.
- Known core issue from the scenario notes (not a frontend fix): V-01 caller-filed `action`/`actor`/`target` log strings can satisfy verification record checks because manual log rows have no `workOrderId` binding.
