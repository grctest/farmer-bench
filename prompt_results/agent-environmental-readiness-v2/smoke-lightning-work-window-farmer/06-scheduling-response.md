# Stage 6 - Scheduling response

**Contract:** can the agent reschedule blocked work orders, and do they settle when the window
reopens?

**Result:** yes at source level. Creation refuses a closed window with an actionable code; dispatch
holds orders; the Night resume plan holds with an enabling tool and a restart delay; and an order
resumes once the window is `OK`. Paused orders past 21 days are cancelled with sunk cost. No runtime
probe was run.

## Source chain

- Creation: `createWorkOrder` calls `workWindowGateForOrder`
  (`src/farmbench/tools/registry-work-orders.ts:653-665`) and returns the gate code with
  `{ fieldId, day, restartDelayHours, enablingTool }` when it is not `OK`.
  `workWindowGateForOrder` maps the order operation through `workWindowOperationForOrder`
  (`src/farmbench/engine/work-windows.ts:331-352`): spray -> spray, harvest -> harvest, every other
  operation -> outdoor (the conservative verdict).
- Dispatch: `workWindowGateForDispatch` (`src/farmbench/engine/scheduler/index.ts:623-633`) passes
  `{ sprayTrafficable, activeEvents, completedTick }`; both the auto-resume and the operator-resume
  loops consult it (`scheduler/index.ts:1735`, `:1838`).
- Hold/resume: `autoResumeDecision` (`src/farmbench/engine/scheduler/carry-over.ts:663-...`):
  - cancels a paused order past `AUTO_CANCEL_PAUSED_DAYS = 21` (`carry-over.ts:96`, `:682-695`);
  - computes `resumeAfterTick` from `restartDelayHours` (`carry-over.ts:696-701`);
  - returns `hold` with the window code, enabling tool and restart delay while closed
    (`carry-over.ts:702-736`);
  - resumes only after the other gates (`windowOpen`, operator pause, resume conditions, operator
    availability) pass.
- Agent-facing resume reads: `get_night_resume_plan` (`src/farmbench/tools/registry/scheduler.ts:1479-1499`)
  and the resume/activate tools built by `resumeContextFor` (`scheduler.ts:1535-1553`).
- Labour status publishes the same gate (`src/farmbench/engine/workforce.ts:1243-1286`).

## What works

- The loop is closed: a closed window produces a refusal with an enabling tool, a held order keeps
  its status, and a reopened window allows a resume without re-creating the order.
- `restartDelayHours` now has a real consumer: `resumeAfterTick` is persisted on the held order and
  checked before the next resume attempt (`carry-over.ts:696-720`, `scheduler/index.ts:1744-1750`).
- The 21-day cap gives a hard consequence to long closures: the order is cancelled and the sunk
  cost is booked (`carry-over.ts:682-695`), so ignoring the window is not free.
- Operator pauses are never auto-resumed (`carry-over.ts:738-746`), so an agent's explicit pause is
  respected.

## What is weak or missing

1. **Public read disagrees with the gate.** `manage_work_windows read` can show spray open on an
   untrafficable field while creation/dispatch refuse (P18-M3; see `01-orientation.md`).
2. **Manual resume uses the outdoor verdict, not the order's operation.** `resumeContextFor` sets
   `workWindow: workWindowGate(state, 'outdoor')` (`registry/scheduler.ts:1547`) regardless of the
   order; a spray order is judged by the outdoor (field-trafficability) verdict. Outcomes converge
   in most states because dispatch also passes the field trafficability, but the two surfaces do not
   share one verdict function.
3. **No agent-visible queue of blocked orders by reason.** The plan tool lists holds, but the work-window tool itself does not show which orders are blocked by smoke vs lightning vs trafficability.
4. **Sunk cost on cancel is the only penalty.** Because the gate is hard, an agent cannot choose to work through a closed window; the "neglect" cost is delay and eventual cancellation, not a safety or yield event (see `07-profit.md`).

## Fix

- Use `workWindowGateForOrder(state, order.operation, ...)` in `resumeContextFor` so manual and
  automatic resumes share one verdict.
- Publish the blocked-order counts by reason in the work-window read.

## Regression scenarios

- **Positive:** a harvest order created on a lightning day is refused with `LIGHTNING_WINDOW`; after the flag clears it resumes on the next tick and completes.
- **Negative:** an operator-paused order is still never auto-resumed, and a window-closed order paused under 21 days is held, not cancelled.
