# Stage: zones, grid truth, coverage masks and zone commits

Sub-field zoning, 1 m grid truth, work-order coverage encoding and proportional
zone commits. Runtime not re-probed; source-verified.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Yes | `get_zone_detail`, `get_grid_status`, zone args on field tools |
| Reachable | Yes | tool registry exposes zone ids and grid status |
| Executed | Not re-probed | No runtime probe authorized |
| Effective | Source-verified | masks cap at cells/runs; zone factor composes |
| Observable | Yes | `zone-observability.ts`, `get_grid_status` |
| Settled/durable | Yes | coverage + grid persisted on order/field |
| Repeatable | Yes | deterministic encoding, sorted runs |

## Trace

- **Tool/schema:** `get_zone_detail` is registered at
  `src/farmbench/tools/registry/observability.ts:1186`; `get_grid_status` at
  `src/farmbench/tools/registry/grid.ts:138` backed by
  `src/farmbench/persistence/grid-snapshots.ts:160`. Field tools accept
  `zoneId`/`zones[]` (`src/farmbench/tools/registry/field-work.ts:207-264`).
- **Registration/availability:** `availableToolsForState` gates tools per phase
  (`src/farmbench/runner/dispatcher.ts:514`).
- **Handler:** `coverageGridForOrder`
  (`src/farmbench/engine/scheduler/work-orders.ts:911`) returns `null` when
  `cells > WORK_ORDER_MASK_CELL_CAP` (`:957`). Caps are
  `WORK_ORDER_MASK_CELL_CAP = 100_000` (`:875`) and
  `WORK_ORDER_MASK_RUN_CAP = 512` (`:877`); encoding falls back to legacy
  geometry above the run cap (`:1257`) or cell cap (`:1268`).
- **Engine mutation:** `assertCoverageInvariants`
  (`work-orders.ts:1379`) validates stored coverage; it is called on encode
  (`:1292`) and from the invariant hub (`engine/state/invariants.ts:168`).
  Zone commits use `zoneFactor(legacyFactor, fraction)`
  (`engine/scheduler/zone-commit.ts:43`) and
  `applyProportionalFieldEffect` (`:99`), so `factor^(zoneAcres/orderAcres)`
  composes to the whole-field legacy effect.
- **Scheduler/Night caller:** the scheduler advances orders and commits zones
  each tick (`engine/scheduler/index.ts`); the run-cap fallback is noted at
  `:1036`.
- **Persisted state/invariants:** coverage mask and grid refs are persisted on
  the work order/field; grid deltas persist through `grid-snapshots.ts`.
- **Observation/alert:** `zone-observability.ts` publishes zone alerts with
  `get_zone_detail` as the enabling tool (`:501,518`).
- **Ledger/NAV:** zone commits apply proportional field effects; no separate
  ledger entry is invented.
- **Evidence class:** source-verified.

## Notes

- The prompt cites `get_grid_status` under `tools/registry/observability.ts`;
  it actually lives in `tools/registry/grid.ts`. `get_zone_detail` is correctly
  in `observability.ts`.
