# Stage 1 — Orientation

Question: does the agent see tile condition, drainage capacity and sediment status?

## What works

- **source-verified** `get_drainage_status` is registered by
  `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`; it reads tile
  condition, effective capacity (`effectiveDrainageCoefficientMmPerDay`), outlet state and
  blowout odds against the same persisted drainage records.
- **source-verified** `get_field_status` projects soil water, trafficability and drainage,
  and `get_work_orders` shows any queued `repair_tile` order with its status.
- **source-verified** the tool group refuses an unknown field id with `NOT_FOUND` and reports
  the restored capacity after a repair, so the readout reconciles with the mutation.

## Gaps

- Sediment/erosion loss is not on the drainage status; only the field soil (indirectly) shows
  it. `waterwayCondition` is persisted but not projected anywhere the agent can read it.
- No alert pre-warns that a storm is coming with a high blowout probability.

## Fix

- `src/farmbench/tools/registry/infrastructure.ts#get_drainage_status`: publish
  `waterwayCondition`, `waterwaySedimentKgHa` and a storm blowout forecast from the seeded
  weather forecast.
