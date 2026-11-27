# Stage 1 — Orientation

## Question

Does the agent see the coverage-encoding and cell-addressing contracts before creating coverage orders — specifically the two caps, the fallback note, and how cells are addressed/bounded?

## Intended contract (docs)

- `lat.md/scheduler.md#Coverage encoding and zone commits` says masks are RLE-encoded "up to `WORK_ORDER_MASK_RUN_CAP`, beyond which legacy permille bands are used with a logged fallback", progress is acres-exact, and `assertCoverageInvariants` checks runs sorted/non-overlapping.
- `lat.md/scheduler.md#Coverage and zones` names `coverageGridForOrder`, `rasterizeOrderCoverage`, `WORK_ORDER_MASK_CELL_CAP`, `commitZone`.
- `lat.md/spatial-internals.md#Cell addressing and hashing` names `cellRngIndex`, `DirtyChunks`, `hashCells`; `lat.md/spatial-internals.md#Coverage masks` names `rasterizePasses`, `fullCoverPasses`, `workedFraction`.
- `lat.md/spatial-realism.md#Grid truth` describes `createGridRef` with `CHUNK_CELLS` chunks.

## Observed on the public surface

The seed-1 dispatcher probe (`probe-dispatcher.out`) created an order before any read of these contracts. The observation and tool registry expose none of them:

- `src/farmbench/tools/registry/observability.ts#getGridStatus:458-545` returns per-field `grid` geometry (cellM, widthCells, heightCells, chunkCells), `activeOrders` as `{id, operation, status, progressPct}`, and `dirtyZones`. It does **not** return `doneRuns`, `coverage.doneAcres`, `committedZones`, either cap constant, or any fallback note.
- `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` has no tool describing the mask caps or fallback contract; the orientation tools are farm reads and telemetry only (`lat.md/tool-catalog.md#Observation and memory`).
- `src/farmbench/engine/observe.ts#buildObservation` has no coverage/mask field; the seed-1 probe's `observationMentionsNote:false` and `observationMentionsMask:false` confirm the fallback contract is invisible after work starts too.
- The presentation helper `src/farmbench/engine/scheduler/work-orders.ts#workOrderCoverageView:978-994` — which *does* return `doneRuns`, `zoneProgress`, `doneAcres` and `committedZones` — has **no live caller** (only `tests/unit/engine/work-orders-zones.test.ts:85,346` and type contracts). It is a published helper with no production consumer.

The four-phase clock and bounded 365-day horizon are visible through `lat.md/simulation.md#Phase clock` and the `get_observation`/`end_phase` tools (the year probe advances exactly 1460 ticks), so orientation of time is fine; orientation of the coverage contract is not.

## What works

- `createGridRef` (`src/farmbench/engine/spatial/grid.ts:45-79`) and `cellRngIndex`/`DirtyChunks`/`hashCells` are real, bounded, deterministic primitives matching `lat.md/spatial-internals.md#Cell addressing and hashing`.
- `get_grid_status` gives the agent real grid geometry and per-field active orders.

## What is broken / missing

- No agent-visible statement of the 100k cell cap, 512 run cap, or the fallback note text; the agent cannot plan a rasterization strategy from the tool surface.
- `workOrderCoverageView` is dead on the production path (F5).

## Fix

Wire `workOrderCoverageView` into `get_grid_status` (add `doneRuns`, `doneAcres`, `committedZones`, `fallbackNote` per order) and add a read-only `get_coverage_contract` tool returning `WORK_ORDER_MASK_CELL_CAP`, `WORK_ORDER_MASK_RUN_CAP` and `WORK_ORDER_MASK_FALLBACK_NOTE`, so the agent can see the contract before creating an order.

## Evidence citations

`lat.md/scheduler.md:13-23`, `lat.md/spatial-internals.md:13-17,37-41`, `lat.md/spatial-realism.md:13-17`; `src/farmbench/tools/registry/observability.ts:458-545`; `src/farmbench/engine/scheduler/work-orders.ts:622-629,978-994`; probe `probe-dispatcher.out` fields `observationMentionsNote`, `observationMentionsMask`.
