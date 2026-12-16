# Stage 5 - Replant or write-off

## What works (source-verified)

- A drowned stand is marked `failed` with `deathCause: 'drown'` and
  `dailyQuality: 0` by the agronomy pass (`src/farmbench/engine/agronomy.ts`
  lines 1922-1935), so the loss is a real state change.
- `plant_field` accepts a replant of a failed stand (`replant: true`) with
  priced seed and a fresh window; the incident playbook also offers a
  `replant_field` action with `REPLANT_YIELD_FACTOR = 0.85`.
- Writing off is implicit: a failed stand stops development, and harvest
  refuses it (`ZONE_FAILED` for zones); the field can be replanted or terminated
  (`createTerminateWorkOrder` allows a failed stand, `NOT_A_COVER` only for a
  healthy non-cover stand).

## Gaps for an agent

- **The water-ops replant seam is dead.** `src/farmbench/engine/water-operations.ts#applyReplantFieldCompletion`
  is called only by `#replantFieldWorkOrderAlias`, which has no caller and is
  not registered as a tool (grep-verified) - the prompt's High caveat. An agent
  following a water-ops "replant" path gets nothing; only `plant_field` works.
- The playbook replant is field-agnostic and keeps the old population target
  (see the crusting audit, findings L2/L3).
- No tool compares the expected value of replanting versus terminating a
  drowned stand (the GDD-feasibility read `replantFeasibleForDay` exists only in
  `get_replant_advice`).

## Fix

Register `replantFieldWorkOrderAlias` as a `manage_water_ops` action (with its
`NO_FAILED_STAND` code) or delete both functions and point the playbook/docs at
`plant_field replant:true`.

## Verdict

**Partially functional**: the real replant path works; the water-ops seam is
dead code.
