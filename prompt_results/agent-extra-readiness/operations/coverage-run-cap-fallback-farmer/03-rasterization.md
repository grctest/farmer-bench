# Stage 3 — Rasterization

Question: does the scheduler rasterize field operations into encoded coverage runs?

## What works

- **source-verified** `advanceWorkOrder` (work-orders.ts:1146-1320) accumulates `doneAcres`
  per zone, recomputes the whole mask with `rasterizeOrderCoverage` (fresh `Float32Array` each
  call, zone column strips, worked prefix per column), then encodes with `encodeMaskRuns`
  (row runs merged vertically when spans match).
- **source-verified** the live scheduler calls it with an `onNote` sink and consumes the
  resulting order (`scheduler/index.ts:1120-1140,1195`).
- **source-verified** `assertCoverageInvariants(next)` runs at the end of every advance
  (work-orders.ts:1323).

## Gaps

- The mask geometry is the synthesized square from `coverageGridForOrder(order)`; the real field
  width/length geometry (and polygon path) has no live caller (see the sorting-rasterization audit). So the encoded runs are geometrically approximate for non-square fields.

## Fix

- Pass the field geometry from the scheduler tick (`state.fields`) into `coverageGridForOrder`.
