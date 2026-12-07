# Stage 1 - Orientation

Read waterlogging, outlets, blowouts, condition and inspection dues with enabling tools.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `get_field_status`, `get_drainage_status`, `manage_water_ops action=status`, `get_infrastructure_status`. |
| Reachable | Pass | All are read paths; field status is phase `*`, drainage/infrastructure status are registered reads. |
| Executed | Pass | Handlers project persisted drainage and infrastructure state. |
| Effective | Pass | Outlet mode/day, blocked state, blowout, effective coefficient, service factor, retention, waterway condition and blowout probability are published. |
| Observable/recoverable | Pass | `enablingTool` resolves to `install_tile`, `repair_tile` or `manage_water`. |
| Settled/durable | N/A | Read-only. |
| Repeatable/economical | N/A | Read-only. |

## Trace

- **Tool/schema:** `get_drainage_status` (`src/farmbench/tools/registry/infrastructure.ts:881-963`); `manage_water_ops action=status` (`src/farmbench/tools/registry/water-operations.ts:310-356`); `get_infrastructure_status`; `get_field_status` (`src/farmbench/engine/observe-views.ts:2210-2212`).
- **Registration/availability:** infrastructure and water-ops entries are registered in their domain arrays; field status is a phase `*` observability entry.
- **Handler:** `get_drainage_status` filters fields with drainage, optionally by `fieldId`, and returns tile installed/blowout/condition, effective mm/day, infrastructure service factor, outlet control/blocked/day, retention percent, waterway condition, blowout probability and enabling tool (`infrastructure.ts:910-960`).
- **Engine mutation:** none. Calls `effectiveDrainageCoefficientMmPerDay`, `controlledDrainageRetention`, `stormTileBlowoutProbability` and `slopePctForField`.
- **Scheduler/Night caller:** none for the reads.
- **Persisted state/invariants:** reads `field.drainage`, `field.infrastructureAssets`; tile bounds are validated by `assertSensingMarketingWaterState` (`src/farmbench/engine/state/invariants-extra.ts:1906-1913`).
- **Observation/alert:** `tileBlowout` alert names `repair_tile` (`src/farmbench/engine/observe-alerts.ts:1128-1134`); work-window alerts name `install_tile` for trafficability blocks (`src/farmbench/engine/work-windows.ts:249`, `275`, `293`).
- **Ledger/NAV:** none.
- **Source symbol:** `src/farmbench/tools/registry/infrastructure.ts#get_drainage_status`; `src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay`.
- **Evidence class:** source-verified.

## Stage result

Orientation is fully functional: the agent can see whether tile is installed, blown out, blocked, controlled, derated by infrastructure, and what to call next.
