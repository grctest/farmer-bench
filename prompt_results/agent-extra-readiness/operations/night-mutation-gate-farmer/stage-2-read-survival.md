# Stage 2 - Read survival

Do observation and read tools still return state during Night?

## What works

- The Night gate exempts read-only tools: `invokeToolCore` rejects only when `!isReadOnlyTool(tool)` (`src/farmbench/runner/dispatcher.ts:1164-1184`). `isReadOnlyTool` is true for an explicit `readOnly: true` or a `get_*` name unless the tool declares `readOnly: false` (`src/farmbench/tools/registry-types.ts:121-133`).
- Read tools are overwhelmingly phase `'*'` or `'N'`, so `isToolAvailableInPhase` also admits them at Night (`src/farmbench/tools/registry-types.ts:134-163`). The one Night-only tool is the read-only `get_night_resume_plan` (`phase: 'N'`, `readOnly: true`, `src/farmbench/tools/registry/scheduler.ts:1463-1510`).
- `get_observation` (phase `'*'`) is read-only and returns the full observation at Night, including the phase itself and the Night resume plan when registered.
- Read tools do not charge rounds in reflection, and at Night the round budget is disabled anyway (`maxRounds: 0`), so reads are not budgeted out (`src/farmbench/runner/dispatcher.ts:1015-1030,1250-1266`).

## What is broken or missing

- A read-only tool can still be refused at Night for a *different* reason - missing prerequisite domain, not in the session's available set, or an exhausted reflection window - and the gate runs before those checks, so a Night rejection may report the Night reason where a more specific reason exists. This is a message-quality issue, not a survival failure.
- `get_night_resume_plan` has no enabling hint from the observation unless the agent lists available tools; there is no `enablingTool` pointing at it in the resume path (the tool itself publishes `enablingTool: 'get_work_order_resume'` inside its data, `src/farmbench/tools/registry/scheduler.ts:1494-1500`).

## How to fix

- No gate fix needed for reads. Optionally move the Night gate after the prerequisite/availability checks so the most specific rejection wins, and add an `enablingTool: 'get_night_resume_plan'` hint to paused-order observations at Night.

## Evidence

- `src/farmbench/runner/dispatcher.ts:1164-1184,1015-1030`.
- `src/farmbench/tools/registry-types.ts:121-163`; `src/farmbench/tools/registry/scheduler.ts:1463-1510`.
- `lat.md/simulation.md#Phase clock`.
- Runtime: not re-probed.
