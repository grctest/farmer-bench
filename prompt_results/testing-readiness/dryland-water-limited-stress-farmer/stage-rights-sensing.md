# Stage: water rights, feasibility and sensing

Whether an agent can acquire a right, see the annual limit and well capacity,
and sense the constraint without hidden truth leaking. Runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Yes | `buy_water_right`, `get_water_status`, `test_well` |
| Reachable | Yes | registered in `tools/registry/water.ts` |
| Executed | Not re-probed | No runtime probe authorized |
| Effective | Source-verified | feasibility and volume checks read persisted state |
| Observable | Yes | status/advice tools publish bounded reads |
| Settled/durable | Yes | rights persisted on the water seam |
| Repeatable | Yes | deterministic from state + catalog |

## Trace

- **Tool/schema:** `get_water_status` (`src/farmbench/tools/registry/water.ts:111`),
  `buy_water_right` (`:246`), `test_well` (`:448`); required argument
  alternatives are declared in `tools/registry.ts:342-346`.
- **Registration/availability:** `availableToolsForState`
  (`runner/dispatcher.ts:514`) gates them per phase.
- **Handler:** `acquireWaterRight` (`engine/water-rights.ts:222`),
  `checkIrrigationFeasibility` (`:640`), `wellCapacityMm` (`:283`),
  `irrigationVolumeLitres` (`:774`).
- **Engine mutation:** a missing/insufficient right is refused with
  `enablingTool: 'buy_water_right'` (`water-rights.ts:1656-1657`), so the
  rejection names the enabling tool.
- **Scheduler/Night caller:** irrigation orders are checked at order time and
  settled on the Night tick (see the next stage).
- **Persisted state/invariants:** the water seam is validated structurally
  (`lat.md/land-water.md:7`; `engine/state/water-state.ts:21`).
- **Observation/alert:** `get_water_status` and alerts expose volume, well and
  frost status; advice tools (`sensorIrrigationAdvice`,
  `engine/sensor-irrigation.ts:197`) return suggestions, not raw truth.
- **Ledger/NAV:** buying a right posts cash and a water-right asset.
- **Evidence class:** source-verified.

## Notes

- `DEFAULT_ANNUAL_LIMIT_ML` is a published constant rather than a caller input,
  so the annual cap cannot be negotiated downward in a tool call
  (`lat.md/land-water.md:7`).
