# Gate 07 — Recoverable at real cost

Chores, service, repair, re-test and disposal are reachable, priced once and bounded; history remains.

## Trace tuple

- **Public tool/action and schema**: `husbandry_task`, `manage_dairy`, `repair_machine`, `collect_waste`, disposal tools, `resume_work_order`.
- **Registration / availability predicate**: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]].
- **Handler**: registry handlers.
- **Engine mutation**: care stamps + bounded health gain, machine condition + service stamp, waste removal, work-order resume.
- **Scheduler/Night caller**: n/a for the paid action.
- **Persisted state**: `HerdState.care`, `MachineState.lastServiceEngineHours`/condition, `WasteState`, `WorkOrderState.status`.
- **Observation/alert**: recovery notice.
- **Recovery action**: the tool.
- **Buyer/disposal gate**: n/a.
- **Ledger/NAV settlement**: [[src/farmbench/engine/ledger.ts#postLedgerEntry]] for the paid action.
- **Exact source symbols**: [[src/farmbench/engine/care.ts#recordCareTask]], [[src/farmbench/engine/care.ts#careTaskClaimedThisTick]], [[src/farmbench/engine/care.ts#careTaskClaimedThisDay]].
- **Evidence class**: source-verified.

## Assessment

- Care recovery applies a bounded `spec.healthDelta` and pays once per day/task via the claim guards; history (`recentTasks`, last-done stamps) remains.
- Repair charges parts/labour, sets condition and `lastServiceEngineHours`, but engine hours/odometer keep their accumulated value, so the clock is not rewound.
- Waste collection is a paid logistics action; disposal charges the duty cost.
- Resuming a cancelled order is impossible (cancelled stays cancelled), so recovery means re-booking.

The claim guards are weakened by the bounded ring (F2): after 20 later records, a repeated task can be accepted again.

**Result: PASS with Medium caveat F2.**
