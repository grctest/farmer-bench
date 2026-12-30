# 01 — Orientation

**Question:** does the agent see the coverage-encoding and cell-addressing
contracts before creating orders?

## What the documentation promises

- `lat.md/scheduler.md#Coverage encoding and zone commits`: masks are
  run-length encoded up to `WORK_ORDER_MASK_RUN_CAP` (512), beyond which legacy
  permille bands are used with a logged fallback; progress stays acres-exact;
  `assertCoverageInvariants` checks sorted, non-overlapping runs.
- `lat.md/scheduler.md#Coverage and zones`: `coverageGridForOrder` synthesises a
  square grid from `order.acres` at `cellM` 1/5/10 and returns `null` past
  `WORK_ORDER_MASK_CELL_CAP` (100,000 cells).
- `lat.md/spatial-internals.md#Cell addressing and hashing`: one geometry
  authority (`gridGeometryFor`), `row * cols + col` addressing, 64-cell chunks.
- `lat.md/spatial-internals.md#Coverage masks`: coverage mask rasterization and
  the `WorkOrderCoverage` run contract.

## What the live agent surface exposes

- `lat.md/lat.md` and these two design docs are repository documentation, not
  something the runtime tool surface returns.
- The agent-facing `start_work_order` description is only "Create a proposed
  field work order. Fertilizing requires product_id and rate_lb_ac; the product
  must be in inventory." (`src/farmbench/tools/registry/scheduler.ts:347-357`).
  It says nothing about `zones`, `cellM`, the cell cap, the run cap, RLE runs
  or the permille fallback.
- `cellM` is accepted for `start_work_order` only through the generated schema
  fallback (`src/farmbench/tools/input-schema-fallbacks.json`); it has no
  description, no allowed-value note, and no mention that it is ignored without
  `zones`.
- `get_observation` for F-001 returns the field zones (`Z-01:20`, `Z-02:20`)
  but no coverage/mask/cell keys (`probe-02` `orientation.coverageKeysInField:
  []`, and the pre-booking observation has zero work orders).
- `get_grid_status` (`src/farmbench/tools/registry/grid.ts`) reports grid
  geometry, LOD/checksum/cache telemetry, active orders and `dirtyZones`, but
  not `runCap`, `cellCap` or `maxCols`.
- The cap contract is visible only to the web/UI observation layer
  (`src/_elysia/app/src/sessions/observation.ts:8142-8144`,
  `coverageCaps: { runCap, cellCap, maxCols }`), which is not an agent tool.

## Verdict

**Broken for agent orientation.** The contracts exist in `lat.md` and the
engine, but the agent has no in-band way to discover the coverage encoding,
the resolution domain, or the two caps before creating an order. In practice
the agent must discover them by trial and error after booking.

## Fix

1. Extend the `start_work_order` description in
   `src/farmbench/tools/registry/scheduler.ts` to state: zone scoping
   (`zones[]`/`zoneId`), `cellM ∈ {1,5,10}` (default 10; ignored without
   zones), `WORK_ORDER_MASK_CELL_CAP = 100_000` cells, `WORK_ORDER_MASK_RUN_CAP
   = 512` runs, and that crossing a cap publishes `coverageNote` /
   `WORK_ORDER_MASK_FALLBACK` and falls back to permille bands.
2. Add a bounded `coverageCaps` block (and `coverageNote` for orders) to
   `get_grid_status` so the cap contract is readable on the agent surface.
3. Validate `cellM` instead of silently coercing an invalid value to 10 in
   `planForZoneRequest` (`src/farmbench/tools/registry-work-order-zones.ts:262-265`).

## Evidence

- `source-verified`: `src/farmbench/tools/registry/scheduler.ts:347-357`,
  `src/farmbench/tools/registry/grid.ts`,
  `src/_elysia/app/src/sessions/observation.ts:8142-8144`.
- `runtime-probed`: `probes/probe-02-dispatcher-cap-order.seed1.out`
  (`orientation`) and `probes/probe-04-mid-order-observation.seed1.out`.

