# Stage 5 - Mutation block

Are ordinary mutating tools refused with a clear blocked code at the dispatcher?

## What works

- The gate is at the single choke point: `invokeToolCore` runs for `invokeTool`, every call in `invokeBatch` (via `invokeToolInternal`), and `invokeDirectTool` (`src/farmbench/runner/dispatcher.ts:924-939,1008-1015,1403-1417,1675-1700`).
- At Night, any tool that is not read-only and is not `end_phase`/`end_day` is rejected with `PHASE_NOT_ALLOWED` and a clear payload: `{tool, phase: 'night', reason: 'night is non-interactive; commit actions before end_phase'}` (`src/farmbench/runner/dispatcher.ts:1164-1184`).
- A reflection window is exempt (`phase !== 'reflection'`), and reflection has its own filtering: only memory tools, `end_day`, `reflect` and read-only tools are available (`src/farmbench/runner/dispatcher.ts:523-540`).
- Rejections are recorded: every call appends a transcript entry with `errorCode` equal to the rejection code (`src/farmbench/runner/dispatcher.ts:962-992`; `TranscriptObservation.errorCode`, `src/farmbench/engine/observe.ts:1798-1805`), so a Night refusal is auditable.
- Mutating tools with prerequisite or availability problems are also refused (though the Night reason may mask the more specific one, stage 2).

## What is broken or missing

- **`FB-02-02` (Low): the tools list advertises mutations the gate rejects.** `availableTools` at Night is `availableToolsForSession` -> `availableToolsForState(state, 'night')` -> every `'*'`-phase tool (`src/farmbench/runner/dispatcher.ts:1632-1656`; `src/farmbench/tools/registry.ts:955-984`). Most mutation tools are phase `'*'`, so they appear in `availableTools`/prompt tool names while the gate will refuse them. An unattended agent reads this list as permission and burns rounds/context on guaranteed refusals; three identical failures also lock the call for the phase (`src/farmbench/runner/dispatcher.ts:1250-1266`).
- The tool-level `phase` metadata is not the enforcement layer for Night - the dispatcher gate is. That is correct by design, but it means the published `availableTools` and the effective permission set diverge.

## How to fix

- Filter the Night tool list with the gate predicate, e.g. in `availableToolsForSession`: when the clock phase is non-interactive and not reflection, keep only `isReadOnlyTool(tool) || tool.name === 'end_phase' || tool.name === 'end_day'`.
- Optionally add the reason to the observation (`nightBlockedToolCount`) so the agent knows why the list is short.

## Evidence

- `src/farmbench/runner/dispatcher.ts:924-939,962-992,1008-1015,1164-1184,1250-1266,1403-1417,1632-1656,1675-1700`.
- `src/farmbench/tools/registry.ts:955-984`; `src/farmbench/engine/observe.ts:1798-1805`.
- `lat.md/simulation.md#Phase clock`.
- Runtime: not re-probed.
