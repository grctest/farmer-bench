# 01 — Orientation

## Question
Do observations surface deadlines and any active three-strike locks before the agent acts?

## Documented intent
`lat.md/tools.md#Observations`: deadlines are projected; `lat.md/error-model.md#Tool result codes`: lock refusals report `lockedUntilPhase`.

## Source-verified trace
`src/farmbench/engine/observe.ts#buildObservation` projects `deadlines` (`:2210`, `:2435`, `:2768`, `:2830`) and notices/work orders. A grep of `observe.ts` for `lockedCalls`, `lockedUntilPhase`, `failureCounts`, `activeLocks` returned no matches. Locks live only in `src/farmbench/runner/dispatcher.ts#ToolSession:286-287` (`failureCounts`, `lockedCalls`), which is not an input to `buildObservation`.

## Verdict
**GAP (Medium).** Deadlines are visible; an active three-strike lock is only discoverable by re-invoking the tool, not from the briefing.

## Fix
Add an `activeLocks` section to `buildObservation` fed from `session.lockedCalls`, and include it in the observation cache key.

**Evidence:** source-verified (`observe.ts#buildObservation`, `dispatcher.ts#ToolSession:286-287`). No post-lock observation probe was run for this stage.
