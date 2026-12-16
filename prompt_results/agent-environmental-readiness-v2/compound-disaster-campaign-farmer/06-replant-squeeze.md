# Stage 6 - Replant squeeze

## What works (source-verified)

- The `replant_squeeze` incident playbook exists with three actions
  (`get_replant_advice` 600c, `order_seed` 2,200c, `replant_field` 3,200c) and a
  3-day deadline. `order_seed` mints a `seed-replant-<year>-<day>-<crop>` lot of
  `REPLANT_SEED_UNITS` (100 kg), and `replant_field` resets a failed stand with
  `REPLANT_YIELD_FACTOR` 0.85 (see the crusting audit for the field-agnostic
  weakness).
- The final planting deadline per crop (`REPLANT_TRIGGERS[crop].deadlineDay`)
  makes the replant decision time-bounded, and `replantFeasibleForDay` prices
  remaining-season GDD.
- The campaign's final step is the squeeze, so the sequence ends with a real
  decision.

## Gaps for an agent

- The incident's seed cost and replant cost are fixed regardless of acres or crop, and the playbook does not check that the seed lot exists before resetting the stand (Low, shared with crusting L2/L4).
- Nothing in the campaign readout names the last viable replant day; the agent must derive it from the trigger table and current planting day (Low).

## Verdict

**Functional**: a time-bounded replant decision with yield consequences exists.
