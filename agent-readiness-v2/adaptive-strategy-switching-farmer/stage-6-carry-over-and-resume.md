# Stage 6 — Carry-over and resume

**Intended behavior (from docs).** After a pivot, paused/overdue orders must survive the night tick with bounded retention, resume gates must be expressible, and standing night automations must execute real work. `lat.md/scheduler.md#Carry-over and resume` defines `MACHINE_HOLD_DAYS`/`AUTO_CANCEL_PAUSED_DAYS` and `autoResumeDecision`; `lat.md/scheduler.md#Standing night automations` and `#Capital automation` define night rules.

## What works now

- Paused/overdue orders persist across `end_phase`/night; terminal statuses are filtered, and nightly operator/machine release only nulls bindings (`engine/scheduler/work-orders.ts`). `MACHINE_HOLD_DAYS = 5`, `AUTO_CANCEL_PAUSED_DAYS = 21` (`carry-over.ts:17,20`), and the night bump/cancel is applied (`scheduler/index.ts:960-1012`).
- `autoResumeDecision` encodes the intended policy correctly in isolation (`carry-over.ts:330-384`: closed window cancels with sunk cost, operator pause never auto-resumes, unmet gates hold). The real scheduler also excludes `paused_operator` from auto-resume.
- A `paused_operator` order with reason `machine breakdown` produces an alert naming `repair_machine` then `activate_work_order` (`observe.ts:655-660`).
- Probe: 1 full pivot day advanced cleanly through night with invariants OK and 4 night notices (lifecycle/wellbeing/property-tax).

## What is broken or missing now

1. **Night automation results are discarded by carry-over (runtime-confirmed).** `scheduler/index.ts:928-936` captures `automation.state` and `:937-952` adds `AUTOMATION_EXECUTED` notices to `working`, but the default-on carry-over block rebuilds from the original `state` (`:957-959`) and ends with `working = { ...state, workOrders, notices }` (`:1015`). Probe: an enabled `irrigation_timer` (`triggerPct:100`) produced **0** `WO-AUTO` orders and **0** execution notices after the night tick. Standing automations are no-ops under default config. **Fix:** seed carry-over from `working` and merge notices (S3).
2. **No tool to set resume conditions; gates are dead even if set.** `setResumeConditions`/`clearResumeConditions` exist only in `carry-over.ts:90,98` + public exports; `schedulerToolEntries` has no setter (`tools/registry/scheduler.ts:206,226,272,792`). `autoResumeDecision`/`autoResumePlan` have no engine caller (`carry-over.ts:330-395`; references only in `public/*`). The `get_work_order_resume` tool is caller-trusting — it takes no `workOrderId` and computes `allowed` from caller args `pausedKind`/`windowOpen` (`:792-806`) — NEW finding N2. **Fix:** add set/clear tools, call the gates in real resume paths, make the read tool state-derived (S4/N2).
3. **Off-by-one/magic-number drift.** Night pause-cancel uses literal `>= 21` (`scheduler/index.ts:964`) while `autoResumeDecision` uses `> AUTO_CANCEL_PAUSED_DAYS` (day 22) (`carry-over.ts:343`). **Fix:** import and share one comparator (S4).
4. **Cancellation/recourse settles no sunk cost.** Night stale/overdue cancels are explicitly sunk-cost-free (`scheduler/index.ts:966,982,977-979`), and `cancelWorkOrder` posts nothing (`work-orders.ts:555-567`), even though `autoResumeDecision` computes `sunkCostCents` (S4).
5. **Disabling carry-over also disables night work-order hygiene** (the bump/cancel block is gated by `enabled !== false`, `scheduler/index.ts:953-956`), and there is no bulk cancel-all for an abandoned enterprise. **Fix:** split the flags and add a bulk cancel tool.
6. **`paused_zone_blocked` activation gap** and preemption-stranding from v1 were not re-verified as fixed here; treat them as unverified legacy risks.

## Agent-facing guidance

Until S3 is fixed, treat night automation as advisory: a standing `irrigation_timer`/`auto_feeder` rule will not change state. Do not use `setResumeConditions` (unreachable) and do not trust `get_work_order_resume` (caller-trusting). Manage pause/resume manually with `pause_work_order` + `activate_work_order`, and explicitly cancel orders belonging to an enterprise you have exited.
