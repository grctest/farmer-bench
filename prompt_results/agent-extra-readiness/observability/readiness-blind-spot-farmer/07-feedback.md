# Stage 7 - Feedback

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- A settled care task writes the ledger timestamps `lastFedYearIndex/Day`,
  `lastWaterCheckYearIndex/Day`, `lastBedding...`, `lastVet...`,
  `lastInspection...` on the herd's `care` record, which `careStatus` reads back
  (care.ts:360-405, 400-451).
- Because the observation is rebuilt from state and cached by state identity
  (`cachedObservation`), the next read reflects the new ledger: the matching
  reason disappears (or its due day moves), and the row may leave `herdCare`
  entirely when every reason clears (observe-views.ts:4748-4757).
- Health changes from the task feed the welfare index and `neglected` on the
  next read (care.ts:447; livestock-welfare).

## What is broken or missing

- The reason list is recomputed, but there is no explicit "resolved" acknowledgment in the tool result (`husbandry_task` returns settlement data, not the updated readiness row), so the agent must re-read the observation to confirm.
- Reserve-empty reasons persist until reserves are refilled, which a care task may not do (feed chore consumes reserve), so a reason can survive the action and look like a failure.

## Fix

- Return the post-action readiness reasons for that herd in the tool result (or
  an `enablingTool` hint when the reason persists because a reserve must be
  refilled).
