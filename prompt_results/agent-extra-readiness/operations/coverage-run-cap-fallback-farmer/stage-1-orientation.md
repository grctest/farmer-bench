# Stage 1 - Orientation

Before creating an order, the agent can read the coverage contract through the tool schemas and the observation:

- `start_work_order` (order 10, `src/farmbench/tools/registry/scheduler.ts:340-357`) accepts zone fields and `cellM`; the zoned creation path parses `cellM` in `src/farmbench/tools/registry-work-order-zones.ts:255-260`, accepting only 1, 5 or 10 (default 10).
- The observation exposes work orders with `progressPct`, `zoneProgress`, `doneAcres` and zone ids (`Observation.workOrders`, `src/farmbench/engine/observe.ts:2868`; `WorkOrderObservation` at `:1651`).
- Coverage geometry docs: `lat.md/scheduler.md#Coverage encoding and zone commits` and `lat.md/spatial-internals.md#Cell addressing and hashing`.

## What works

The agent can choose the raster resolution at order creation (`cellM`) and can see acres-exact progress afterwards - the resolution knob is genuinely agent-controlled, which is what makes the "cap-driven vs resolution-driven" question meaningful.

## What is missing

- The agent cannot see the encoded `doneRuns` or whether they are cell-mask or permille bands from the order view; only the transient notice reveals a fallback ([stage 6](stage-6-fallback-text.md), [stage 8](stage-8-evidence-settlement.md)).
- No orientation surface states the caps (`WORK_ORDER_MASK_RUN_CAP = 512`, `WORK_ORDER_MASK_CELL_CAP = 100_000`, `work-orders.ts:888-890`); the agent learns them only by hitting them.
