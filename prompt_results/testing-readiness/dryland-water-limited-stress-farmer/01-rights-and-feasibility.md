# 01 — Water rights and irrigation feasibility

**Result: HELD, with remedy-disclosure gap. Evidence label: source-verified** (no runtime probe).

## Design intent

`lat.md/land-water.md#Water rights`: annual volume, well flow, irrigation energy cost. Prompt expectation: `buy_water_right`, `checkIrrigationFeasibility`, `acquireWaterRight` return rejections that name the enabling tool.

## Observed implementation

- `src/farmbench/engine/water-rights.ts:209-235` — `acquireWaterRight` creates a field-scoped right with `priorityYear`, permit id, `annualLimitMl`, `usedMl: 0`; rejects non-finite/non-positive capacity (`:218-223`). Header at `:202-207` notes wells must stay finite/positive because `assertWater` rejects zero capacity.
- `src/farmbench/engine/water-rights.ts:360-395` — `checkIrrigationFeasibility` validates depth/acres, checks the pipe-burst gate (`:373-388`) and resolves field water.
- Rejection codes are a closed set: `NO_WATER_RIGHT` (`:399`), `SOIL_SATURATED` (`:411`), `BELOW_WILTING_POINT` (`:428`), `WATER_RIGHT_ACREAGE_EXCEEDED` (`:440`), `WATER_RIGHT_EXCEEDED` (`:455`), `WELL_CAPACITY_EXCEEDED` (`:471`).
- Tool surface: `src/farmbench/tools/registry/water.ts:208` `buy_water_right`, `:406` `test_well`, `:103` `get_water_status`; dispatcher `availableToolsForState` at `runner/dispatcher.ts:714`.

## Finding (F-1)

Only the burst-pipe path publishes `enablingTool: 'repair_burst_pipe'` (`water-rights.ts:790,806`). The four rights/well rejections at `:399,440,455,471` return only numeric/data fields — no `enablingTool` such as `buy_water_right` or `test_well`. An agent told `NO_WATER_RIGHT` is not told how to obtain one, contrary to the prompt requirement.
