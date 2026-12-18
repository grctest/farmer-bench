# Stage 2 — Best and worst assignments and working conditions

**Gates assessed:** Exposed, Executed, Effective. **Result: Pass with caveat (F-M2, F-H3).** Evidence class: **source-verified**.

## Evidence matrix

| Check | Evidence (file:symbol) | Class |
|---|---|---|
| Chore allowlist is the published "best" set | `engine/delegation.ts#FOREMAN_TASK_ALLOWLIST` :660-670 (water_round/water_rounds, records_filing, parts_run, forage_cut_check, feeding_assist, fence_patrol, ditch_mowing, lane_culvert_check); `foremanCanAssign` :673-675 | source-verified |
| Spray/harvest are blocked operations | `FOREMAN_BLOCKED_OPERATIONS` :678; `foremanCanAssignOrder` :686-688 | source-verified |
| Allowlist enforced, not just noticed | `tools/registry/labor.ts#assign_task` :1201-1207 returns `FOREMAN_NOT_AUTHORISED` for a non-allowlisted chore under a foreman manager | source-verified |
| Blocklist enforced on both binding paths | `delegateWorkOrder` :859-861 and `scheduler/index.ts#operatorQualifiedForOperation` :303-305 both call `foremanCanAssignOrder` | source-verified |
| Blocked assignment rejects specifically | `FOREMAN_NOT_AUTHORISED` at :860; registered `tools/tool-codes.ts:504`; no state mutation on refusal | source-verified (code quality caveat F-H3) |
| Hours/fatigue still apply | `engine/labor.ts#updateWorkerDay` :178-199 with `fatigueGainForHours` :170-175; `planChore` :953-965 books hours; Night recovery `NIGHT_FATIGUE_RECOVERY_POINTS` :371 | source-verified |
| Certification cannot bypass blocklist | `operatorQualifiedForOperation` checks role block **before** certs (:303 before :330-371); `attemptCertification` is seeded (`workforce.ts:1032-1177`) | source-verified |

## Complete trace

- **Public tool/action + schema:** `assign_task` (labor, M/A/E, order 48.5) with `kind`, `workerId`, `hours`/`duration`, `targetId`, `instructionText`/`instruction`, `stopRule`, `managerId`/`manager_id`; `delegate_work_order` (order 120) with `workOrderId`, `workerId`, `managerId` (schema gap F-H2).
- **Registration/availability:** `laborToolEntries` and `delegationToolEntries` each spread once (`tools/registry.ts:190,194`); `assign_task` and `delegate_work_order` gate on an employed worker (`labor.ts:321-...`, `delegation tool :280-282`).
- **Handler:** `assign_task` checks exhaustion/injury (:1171-1195), manager supervision (:1196-1200), allowlist (:1201-1207), then calls `planChore`; `delegate_work_order` checks manager, worker, exhaustion, blocklist, spend authority and qualification before binding.
- **Engine mutation:** chore ticket via `planChore`/`taskAssignments`; work order `operatorId` set on the queued order (`delegation.ts:875-895`).
- **Scheduler/Night caller:** `scheduler/index.ts#operatorQualifiedForOperation` re-applies the blocklist at bind and every tick; Night `advanceDelegationNight` closes overdue chores.
- **Persisted state/invariants:** `taskAssignments`, `workOrders`, `workerSeams`; `assertStateInvariants` → `assertDelegationState`.
- **Observation/alert:** `foremanAllowlist`, `foremanBlockedOperations`, `taskKindMinSkill` in `observe-views.ts:4884-4891`; `crew:foreman_blocked_order` alert with `enablingTool:'delegate_work_order'` (:5007-5033).
- **Ledger/NAV:** worked hours accrue pay (`labor.ts#updateWorkerDay`), settled once at Night and paid through `pay_payroll`.
- **Exact source symbols:** `FOREMAN_TASK_ALLOWLIST`, `FOREMAN_BLOCKED_OPERATIONS`, `foremanCanAssign`, `foremanCanAssignOrder`, `planChore`, `updateWorkerDay`, `operatorQualifiedForOperation`.
- **Evidence class:** source-verified.

## Assessment

The best/worst assignment distinction is enforced on the real chore and work-order paths. Caveats: (1) the allowlist applies only to chores while the work-order side uses only a blocklist, which is broader than the published "allowed tasks" (F-M2); (2) a blocked work-order delegation returns an overloaded code without an enabling tool (F-H3); (3) specialty requirements for `ditch_mowing` are published but not bound (F-M4, stage 3). No money mint or crash path found.
