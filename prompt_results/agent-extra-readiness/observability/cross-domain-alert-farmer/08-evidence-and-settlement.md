# Stage 8 - Evidence and settlement

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; committed-artifact: lat.md; runtime-probed: none.

## What works

- Deterministic: all feeds are pure state readers, the sort is total and the merge has no randomness, so a fixed seed reproduces the exact list
  (observe.ts:4678-4686).
- Evidence can be gathered from public surfaces: the merged list from `get_observation` and the individual feeds from their domain tools.
- The prompt's own dedupe/drop counts (`alertsDropped`, `droppedCriticalAlertIds`) give a second observable.

## What is broken or missing

- No committed probe asserts merge order, uniqueness or late-domain retention. The unit tests around `alertPriority`/`selectPromptAlerts` cover pieces, not the fan-in contract.
- The observation has no `alertsDropped` (the prompt does), so truncation at the prompt is invisible to the agent's own view.

## Fix

- Add a unit test over `buildObservation` with synthetic duplicate and critical-late alerts asserting (a) no duplicate ids, (b) critical first, (c) late-domain critical retained; and publish the prompt drop counts into session telemetry.
