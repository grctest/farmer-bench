# Stage 1 — Tool exposure

Persona step: confirm the observe tool is registered, routed and callable from a fixed-seed run.

## Source-verified

- `get_observation` is defined in `src/farmbench/tools/registry/observe.ts#observeToolEntries` (order 0, phase `*`) and calls `buildObservation(state, {includeYesterday, seed})`; its data includes `noticeCount`, `notices`, `noticesDropped`, `actionableNotices`.
- `src/farmbench/tools/registry.ts#TOOL_REGISTRY` assembles the entry; `findTool`/`availableToolsForState` resolve it; `src/farmbench/runner/dispatcher.ts#invokeTool` gates it by phase/budget. `get_notices` (order 4) is a separate paginated raw-notice tool.
- `buildObservation` re-exports `MAX_OBSERVED_NOTICES` from `observe-views.ts` (`observe.ts:2262-2265`).

## Runtime probe (seed 1)

`createRun({seed:'1'})` → `createSession` → `invokeTool('get_observation')` → `OK`, `noticeCount:0`, `notices:[]`. After three `end_phase` calls, `noticeCount:6`, visible notices 6, and `get_notices` was callable. A synthetic 150-notice burst (state injected into `buildObservation`, not a dispatcher call) produced a truncated view — see stages 3–5.

## What works / what is broken

- **Works**: observe and raw-notice tools are live; caps are applied in the observation builder used by the tool.
- **Broken**: none on exposure.
- **Fix**: none required.
