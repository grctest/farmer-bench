# Stage 7 — Bypass probe

## Question

Can a generic cancel path, an activation call, or a night pass skip the resume decision?

## Intended contract (docs)

`carry-over.ts:1-11` states that "every resume is re-validated" so a paused order can never execute a stale instruction. `lat.md/scheduler.md#Carry-over and resume:41` says `autoResumeDecision` is the re-validation state machine. The audit prompt explicitly suspects the resume decision is bypassed by generic cancel paths and night passes.

## What works

- Explicit `cancel_work_order` (`tools/registry/scheduler.ts:329-...`) does not need a resume decision: an agent-initiated cancel is a legitimate terminal action, and `cancelWorkOrder` (`work-orders.ts:580-593`) releases both bindings. No finding here.
- The night stale-pause and overdue-cancel branches do close stalled work (`index.ts:1029-1035,1058-1060`) with observable state and (for overdue) a notice.
- The read tool `get_work_order_resume` does call `autoResumeDecision` for a real order id (`scheduler.ts:898-917`).

## What is broken or missing for an AI agent

Four independent bypasses were reproduced at seed 1:

1. **`activate_work_order` ignores the resume decision.** The observation alert for a weather pause recommends this tool (`observe.ts:1640-1641`). Live caller chain: alert → `tools/registry/scheduler.ts:263-278` → `activateOperationWorkOrder` (`registry-work-order-activation.ts:60-...`); the paused-status branch at `:104` does not consult `autoResumeDecision`. Probe: order with `resumeConditions:{min_soil_temp:99}` → `OK`/`active` in one call.
2. **`resume_work_order` skips gates when observed args are omitted**, and trusts fabricated args when present (stage 3). Probe `scenario2`/`scenario3`.
3. **The phase/night scheduler auto-resumes without the decision** (`resumeWeatherPausedOrders`, `index.ts:740-915`), while the night `autoResumePlan` is telemetry-only with `windowOpen:true` (stage 4). Probe `probe-07-telemetry-only.ts` shows a read-tool `cancel` and a night `plannedResumes:1` on the same still-paused order.
4. **The decision's `cancel` action never mutates state or books cost** (stage 4): `resume_work_order` returns `WEATHER_WINDOW_CLOSED`, `action:'cancel'`, `sunkCostCents`, yet the order stays paused and 0 ledger entries are posted.

Two additional policy divergences matter to a tool-calling agent:

- `get_work_order_resume`'s legacy fallback (no `workOrderId`) uses `autoResumeAllowed(pausedKind, windowOpen)` (`scheduler.ts:889-896` ← `engine/operational-rule-helpers.ts:13-18`), which returns `allowed:true` for weather+windowOpen while ignoring conditions, the 21-day caps, machine hold, and operator availability. Probe: weather+windowOpen → `{allowed:true}`; the same state with a real order id and a past due day → `{action:'cancel', decisionCode:'WEATHER_WINDOW_CLOSED'}`.
- `workOrderResumePriority` (`operational-rule-helpers.ts:8-10`, probe returns `3` for `[1,3,2]`) and `canResumePausedOrder` (`commercial-helpers.ts:81-109`, probe true/false from the boolean argument) are published in `public/engine.ts:308,352` and `api-manifest.json:271,311,988` but have no live production caller; the real priority order is `sortPausedOrdersForResume` (`carry-over.ts:235-239`, called from `scheduler.ts:415`). `lat.md/agent-readiness.md:15,83` compounds the confusion by claiming `autoResumeDecision` itself has no caller, which the grep in stage 4 disproves.

## Fix

1. Funnel every resume entry point through one function: `activate_work_order` must detect paused status and delegate to `resume_work_order`/`autoResumeDecision` (with engine-derived observed state), not re-activate directly (`registry-work-order-activation.ts:104`).
2. Make `get_work_order_resume` and `resume_work_order` share both the derived context and the decision; delete the legacy `autoResumeAllowed` branch or mark it `advisory:true` in its response so an agent does not treat `{allowed:true}` as executable.
3. Execute (do not merely count) the night `autoResumePlan`; route the scheduler's own resume loops through the same decision (stage 4).
4. Apply the `cancel` action in `resume_work_order` via `cancelWorkOrder` + a `postLedgerEntry` for `sunkCostCents`, and add a regression test asserting no resume path can change `paused_weather → active` without a recorded decision.
5. Remove or wire the three orphan helpers, and correct the stale caller claims in `lat.md/agent-readiness.md`.

## Evidence citations

`src/farmbench/tools/registry/scheduler.ts:263-278,329,889-896,898-917,1029-1047`; `src/farmbench/tools/registry-work-order-activation.ts:60,104`; `src/farmbench/engine/scheduler/index.ts:740-915,1098-1124`; `src/farmbench/engine/operational-rule-helpers.ts:8-18`; `src/farmbench/engine/commercial-helpers.ts:81-109`; `src/farmbench/public/engine.ts:308,352`; `lat.md/agent-readiness.md:15,83`; probes `probe-07-loop.ts`, `probe-07-telemetry-only.ts`, `probe-07-paused-cancel.ts`, and the inline activation/legacy spot checks.
