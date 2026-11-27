# Stage 7 — Starvation check

## Question

With strict priority, do late-submitted or low-priority enterprise orders eventually run rather than being starved forever?

## Intended contract (docs)

`lat.md/scheduler.md#Carry-over and resume`: overdue orders gain a nightly priority bump up to `OVERDUE_BUMP_CAP` and cancel at `OVERDUE_AUTO_CANCEL_DAYS`; "paused or overdue orders carry forward with bounded auto-cancel and explicit resume rules." The prompt's lens is specifically that a strict comparator may starve the first/late enterprise.

## What works

- With **finite** high-priority work, low-priority orders do run. `probe-arbitration.ts` `progressOrder` (1 machine/1 crew, `runScheduler` each tick): tick 1 `LOW queued@0%`, `HIGH1 active@0%`, `HIGH2 queued@0%`; tick 2 `HIGH1 complete`, `HIGH2 active`, `LOW still queued@0%`; tick 3 `LOW active@0%`, both highs complete; tick 4 `LOW complete@100%`. So strict priority delays but does not permanently block the low tier when high work drains.
- Same-priority enterprises are not starved: `probe-arbitration.ts` `sameTierRotation` firstActivatedEachTick `["A1","A2","B1","B2"]` and all four reached `complete`/`active` by tick 4; `probe-units.ts` `selectionSameTierPicks` `["A1","B1","A2","B2"]`.
- The intended anti-starvation primitives exist in code: `isOverdue` (work-orders.ts:1140-1149), `OVERDUE_BUMP_CAP = 7` and `OVERDUE_AUTO_CANCEL_DAYS = 21` (carry-over.ts:27,36), and the night pass that bumps overdue priority by +1 up to the cap (index.ts:1058-1089).

## What is broken or missing for an AI agent

- **The only cross-tier aging is `dueDay`-gated and unreachable from the tool surface.** The night bump requires `isOverdue(order, day)`, which returns false when `dueDay === null` (work-orders.ts:1145). No work-order creation or edit tool sets `dueDay`: grep finds `dueDay` in `input-schema-fallbacks.ts:350` but not in any work-order handler; the probe passed `dueDay:80` to `start_work_order` and the stored order had `dueDay:null`. Therefore every agent-created order is undated and can never earn an overdue bump, no matter how long it waits.
- **No fallback aging exists.** `compareWorkOrderUrgency` has no wait-age term (stage 3); `selectNextQueuedOrder` always starts from `sortWorkOrders(queued)[0]` (stage 5). Under sustained high-priority inflow, the low-priority order's `priority` never changes and it is never selected. This is not a theoretical gap: the persona's explicit test — queue a high-priority and low-priority enterprise and keep supplying high-priority work — has no engine mechanism that guarantees the low order a slot.
- **Preemption makes starvation permanent rather than temporary** (stage 4): when arbitration does try to make room, the displaced order is parked in an unrecoverable `paused_operator` state, so it neither runs nor returns to the queue.
- **`autoResumeDecision` re-validation is advisory in the live loop.** `index.ts#createSchedulerSystem:1098` calls `autoResumePlan` but uses the result only to count `plannedResumes` for resume telemetry (1105-1107, 1114-1116). Actual auto-resume (`resumeWeatherPausedOrders:740-915`) checks field/machine/operator but never `resumeConditionsMet` (carry-over.ts:111-143). So `set_resume_conditions` gates do not govern automatic carry-over; they are consulted only by the manual `get_work_order_resume`/`resume_work_order` tools (`registry/scheduler.ts:898,1029`). A published re-validation state machine therefore does not change what the live scheduler resumes.

## Fix

1. Make `dueDay` settable on work orders (forward it in all creation handlers and add `due_day` to `reorder_work_order`), which activates the existing overdue-bump path.
2. Independently add a wait-age priority escalation not dependent on `dueDay`, capped like `OVERDUE_BUMP_CAP`, so an undated low-priority order cannot starve forever.
3. Return preempted orders to `queued` (stage 4 fix) so they re-enter the fair queue instead of dying.
4. Drive night auto-resume from `autoResumePlan` decisions (filter `action === 'resume'`) or call `resumeConditionsMet` inside `resumeWeatherPausedOrders` with observed field conditions, so the re-validation state machine has a live effect.
5. Add a sustained-inflow regression probe: inject a new high-priority queued order every tick for 25 ticks and assert the low-priority order reaches `complete` within a published bound.

## Evidence citations

`src/farmbench/engine/scheduler/work-orders.ts#isOverdue:1140-1149`, `#compareWorkOrderUrgency:1069-1085`; `src/farmbench/engine/scheduler/carry-over.ts#OVERDUE_BUMP_CAP:36`, `#OVERDUE_AUTO_CANCEL_DAYS:27`, `#autoResumeDecision:330-384`, `#autoResumePlan:387-395`, `#resumeConditionsMet:111-143`; `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem:1058-1089,1098-1116`, `#resumeWeatherPausedOrders:740-915`; `src/farmbench/tools/registry/scheduler.ts#set_resume_conditions:924`, `#resume_work_order:986`; `src/farmbench/tools/input-schema-fallbacks.ts:350`; probe `probe-arbitration.ts` field `progressOrder`, probe `probe-preempt-strand.ts`, probe `probe-live.ts` orientation row `due:null`.
