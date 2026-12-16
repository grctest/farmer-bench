# Stage 7 - Feedback

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- The observation is rebuilt from state on the next read and cached by state
  identity (`cachedObservation`), so acting on a lever (for example buying a
  sensor) changes the availability inputs and the feed re-ranks accordingly.
- `get_profit_levers` re-evaluates the full list with the same helpers, so the agent can compare before/after.
- Relevance/availability coverage is enforced at module load, so a removed lever cannot leave a stale case.

## What is broken or missing

- There is no "since last observation" opportunity delta: the agent cannot see that a lever appeared or disappeared, only the new list (the observation delta covers notices/work orders/alerts/postings, not opportunities - see `observationDelta`, observe.ts:4722-4806).
- No rotation history is persisted, so the same eight can be shown every phase.

## Fix

- Include `opportunities` in the delta (added/removed ids) or persist a bounded `lastShownPhase` per lever for rotation.
