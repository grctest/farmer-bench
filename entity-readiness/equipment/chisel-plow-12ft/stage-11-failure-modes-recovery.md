# Stage 11 — Failure modes and recovery

**Verdict: Partially functional.** Rejection codes are specific and non-destructive, and observation names enabling tools. Recovery paths exist for breakdown, fuel, weather and repair; the missing-pillow cases are the unattached-till accept path (CP12-002) and the skipped wear/fuel on a rejected-but-queued order.

## Evidence matrix

| Failure mode | Rejection / recovery evidence | Source | Evidence class | Result |
|---|---|---|---|---|
| Underpowered tractor | `IMPLEMENT_INCOMPATIBLE` reason names required vs offered hp | `machinery.ts:483-497`; `machinery-configure.ts:154-160` | source-verified | Pass only when `attachmentId` supplied (CP12-002) |
| No-till field | `TILLAGE_SYSTEM_CONFLICT` + `tillageConflictReason`; invariant re-assert | `registry-work-orders.ts:203-213`; `invariants-extra.ts:1443` | source-verified | Pass |
| Wet/frozen field | order paused with reason `'weather'`; no fuel/wear post; `trafficOverride` actionable | `scheduler/index.ts:549-565`; `work-orders.ts` pause | source-verified | Pass |
| Missing operator | binding loops operators or queues `phase_capacity` / `NO_CAPABLE_EQUIPMENT` | `registry-work-order-zones.ts:296-305,342-362` | source-verified | Pass |
| Grounded or broken plow | `MACHINE_OUT_OF_SERVICE` at activation; `machine breakdown` pause at tick | `machine-capability.ts:74-92`; `machinery-system.ts:262-275` | source-verified | Partial (CP12-005) |
| Failed cold start | `coldStartRiskPct` alert with `refuel`/`lay_up_machine` enabling tools | `observe-alerts.ts:927-937` | source-verified | Pass (power unit only, CP12-014) |
| Rejected repair | every failure branch returns unchanged state | `machinery-repair.ts:45-59,65-71,97-114,123-140,197-199` | source-verified | Pass |
| Failed auction | `not_sold` + `NEEDS_RELIST` guard + 7,500¢ relist | `auction.ts:138-147,199-222,337-347,388-405` | source-verified | Pass |
| Retry rebinds without double-charging | idempotency key + binding loop; scheduler posts costs only on progressed hours | `dispatcher.ts:775-793`; `registry-work-order-zones.ts:324-340`; `postWorkOrderCosts:1212` | source-verified | Pass |
| Rejected order changes soil/stand/mints cash | completion gated on `done`; no-till rejected before creation | `crop-operations.ts:1000-1044` | source-verified | Pass |
| `buildObservation` discloses next enabling tool | `validateRegisteredToolReference` gates each published tool name | `observe.ts:264-267`; `observe-alerts.ts:359-372` | source-verified | Pass |

## Full trace

- **Public tool/action + schema.** `activate_work_order`, `resume_work_order`, `get_work_order_resume`, `get_night_resume_plan`, `repair_machine`, `refuel`, `lay_up_machine`, `relist_machine_auction`. All admit the IDs they need via generated schemas (`input-schema-fallbacks.json`).
- **Registration/availability predicate.** Each registered once; scheduler tools phase M/A/E; `get_work_order_resume` is a read; `availableToolsForState` applies phase/domain predicates.
- **Dispatcher path.** `invokeTool` applies round budgets, bankruptcy gate (`invoke-guards.ts#isTerminatedCallBlocked`), validation, idempotency and transcript recording; `dry_run` available for machinery/markets/finance/labor domains only (`registry.ts:198-212`).
- **Handler.** Work-order creation and activation return typed result codes (`TILLAGE_SYSTEM_CONFLICT`, `IMPLEMENT_INCOMPATIBLE`, `NO_CAPABLE_EQUIPMENT`, `QUEUED`, `MACHINE_IN_USE`); paused orders resume through `autoResumeDecision` (`scheduler/carry-over.ts`) invoked by `activate_work_order` and the Night plan (`registry-work-order-activation.ts:309-343`).
- **Engine mutation.** Rejections return the same `state` object; pauses mutate only `workOrders[].status`/`pauseReason`; breakdown/repair mutate `outOfService`/`readyTick`; auctions mutate listing status only on settlement.
- **Scheduler/Night caller.** `runScheduler` re-validates gates every tick; `applyResumeDecisionPlan` (`scheduler/index.ts:1262-...`) cancels/resumes with state writes; `completeReadyRepairs` returns machines to service.
- **Persisted state + invariants.** Notices use `uniqueNoticeId` (`core/ids.ts`) to avoid same-day collisions; `assertStateInvariants` runs at tick and read boundaries; ledger postings are append-only (`persistence/snapshot-storage.ts` read-time verification).
- **Observation/alert.** `MACHINE_BREAKDOWN → repair_machine` (`observe-alerts.ts:1499`), weather pause alerts naming `activate_work_order`, `get_night_resume_plan` exposes the Night resume decision; `buildObservation` trims alerts by severity while preserving enabling tools (`remediation-state.md:19-21`, committed-artifact of design intent, source path at `providers/prompt.ts#buildDayPrompt`).
- **Ledger/NAV settlement.** No cash on rejected calls; single posts on repair/refuel/auction; retry uses the same progress-based posting so a second cycle cannot double-charge fuel or double-till.
- **Evidence class:** source-verified; no runtime probe.

## Gaps carried forward
CP12-002 (the main "unattached till is accepted" failure), CP12-005 (broken implement not observed when it is the attachment). See `findings-and-fixes.md`.
