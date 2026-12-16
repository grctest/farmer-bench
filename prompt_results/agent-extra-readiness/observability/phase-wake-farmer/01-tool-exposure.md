# Stage 1 - Tool exposure

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- The sleep surface is the clock tools: `end_phase` (order 78), `end_day` (79) and `reflect` (80), registered by `src/farmbench/tools/registry/clock.ts#clockToolEntries` (`lat.md/tool-plumbing.md#Time and foundation`).
- The handlers validate `wake_in_days` (integer 1-30) and `interrupt` (`critical|none`) and return a preview; the dispatcher owns the actual transition (`lat.md/tool-plumbing.md#Time and foundation`; `src/farmbench/runner/dispatcher.ts#invokeToolCore` clamps sleeps to the attempt horizon via `clampSleepToHorizon`).
- `src/farmbench/runner/phase-controller.ts#parseSleepRequest` (phase-controller.ts:45-58) is the shared parser.
- All three are callable from a fixed-seed run in every interactive phase.

## What is broken or missing

- The clock tool preview computes wake ids but does not say *why* a sleep would be shortened beyond listing ids (see stage 4); the agent has to map ids to alerts.
- `wake_in_days` is validated against 30 days, but the attempt horizon clamp is a separate limit that is not disclosed in the tool schema.

## Fix

- Include the wake reason and each alert's enabling tool in the sleep preview, and mention the horizon clamp in the `wake_in_days` description.
