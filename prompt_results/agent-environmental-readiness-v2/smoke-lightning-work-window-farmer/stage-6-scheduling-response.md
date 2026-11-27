# Stage 6 — Scheduling response

**Question:** can the agent reschedule blocked work orders, and do they settle when the window reopens?

## Source-verified caller chain

1. `create_work_order` / operation owners → `src/farmbench/tools/registry-work-orders.ts:416-436` refuse spray/harvest with `SMOKE_RESTRICTED` / `LIGHTNING_WINDOW` / `TRAFFICABILITY` and return `restartDelayHours` and `enablingTool`.
2. `src/farmbench/tools/registry/scheduler.ts#resumeContextFor` (:1402-1420) builds resume context with `observed: { ...observedWorkWindow(state), ... }` and `workWindow: workWindowGate(state, 'outdoor')`.
3. `src/farmbench/engine/scheduler/carry-over.ts:535-553` turns a non-OK `context.workWindow` code into `{ action: 'hold', code: LIGHTNING_WINDOW | FIELD_NOT_TRAFFICABLE | SMOKE_RESTRICTED, enablingTool, restartDelayHours }`. A paused order is *not* cancelled or silently resumed.
4. `autoResumePlan` is consumed by the scheduler read at `scheduler.ts:1345-1365` and by resume/activate paths at `scheduler.ts:349,1107,1247`. When the window returns to `OK`, the hold condition disappears and the order can be resumed through the normal resource-binding path.

## Verified capability

- Agent-facing rescheduling is genuine: `pause`, `resume`, `activate` and status tools are in `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` (`lat.md/tool-catalog#Field and animals`, `lat.md/tool-domains#Work-order tools`).
- The hold reason and enabling tool are published back to the agent (`carry-over.ts:550-552`, `scheduler.ts:1352-1362`), so a blocked order is not a silent dead end.

## Gaps / broken

- **No automatic resume:** `restartDelayHours` (2 h on lightning) is carried into the decision record but no Night/phase system applies it; an agent must poll and re-call resume. `lat.md/scheduler` describes Night standing rules for water/automation, not work-window auto-resume.
- `carry-over.ts:527-534` cancels a paused order when the *agronomic* window (`context.windowOpen`) closes; a smoke hold therefore becomes a permanent cancellation if the crop window expires while smoke persists — there is no replanning hint beyond the generic `WEATHER_WINDOW_CLOSED` code.
- New `outdoor` orders are not work-window gated at creation (stage 3/4), so the agent can only rely on the resume-time hold.

**Verdict:** works for held orders and eventual settlement; timer-driven rescheduling and indoor/outdoor creation parity are missing. **Runtime-probed: none.**
