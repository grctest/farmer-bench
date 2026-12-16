# Stage 1 - Tool exposure

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `get_observation` is a registered read-only tool (order 0, phase `'*'`) in
  `src/farmbench/tools/registry/observe.ts#observeToolEntries`, so the notice
  list is reachable from a fixed-seed run through the dispatcher.
- `get_notices` (paged, cursor/limit capped at 200) is also registered there
  (`lat.md/tool-catalog.md#Observation and memory`), so the agent can page the
  full notice store when the capped observation slice drops something.
- The observation tool's result passes through `boundToolResultData`
  (`src/farmbench/runner/dispatcher-transcript.ts`), so an oversized notice
  payload is bounded again at the result layer.

## What is broken or missing

- `get_notices` paging is the recovery path, but no notice in the observation
  says "more notices exist - call get_notices"; the agent must already know
  from `noticesDropped`.
- The 100-notice observation cap and the 25-notice prompt cap are different
  limits, and only the first is reported to the agent.

## Fix

- When `noticesDropped > 0`, append one synthetic notice row (or a field hint)
  naming `get_notices`, and record the prompt-side drop count in the prompt
  window so both caps are visible.
