# Stage 1 — Orientation

Question: does the agent see the coverage-encoding and cell-addressing contracts before creating orders?

## What works

- **source-verified** the order coverage view (`workOrderCoverageView`, work-orders.ts:1389-1408)
  publishes `doneRuns`, `doneAcres`, `zones`, `zoneProgress`, `committedZones` and a bounded
  `mapNote` (`mapState`, `reason`, `capValue`), and `observe-views.ts:2069` adds it to the
  observation.
- **source-verified** the constants are agent-discoverable through the tool schema/description
  and the public exports (`WORK_ORDER_MASK_CELL_CAP`, `WORK_ORDER_MASK_RUN_CAP`,
  `WORK_ORDER_MASK_FALLBACK_NOTE`, `COVERAGE_GRID_COLS`).
- **source-verified** `MAX_COVERAGE_COLS` is published to the web observation as `maxCols`
  (`_elysia/app/src/sessions/observation.ts:4321`).

## Gaps

- The observation does not spell out the encoding contract (runs are `r0/r1/c0/c1`, exclusive ends, lexicographic order) and the fallback ordering (run cap checked before the invariant writes), so an agent cannot predict when a mask will degrade.

## Fix

- Add a static `coverageContract` block to the order view: caps, unit of columns, and the fallback precedence (`unsupported-resolution` → `cell-cap` → `run-cap`).
