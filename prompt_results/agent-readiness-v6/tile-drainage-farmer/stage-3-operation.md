# Stage 3 - Operation

Set controlled-drainage outlets and block/unblock tile, then trace actual soil-water removal and trafficability.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `manage_water_ops` actions `outlet`, `block`, `unblock`, `status`. |
| Reachable | Pass | Requires an installed drainage record; refusals name `install_tile`. |
| Executed | Pass | Outlet writes `outletControl`/`outletSetDay`; block/unblock writes `outletBlocked`. |
| Effective | Partial | Retention and blocking change the effective coefficient, but ponding relief reads the design coefficient instead of the effective one. |
| Observable/recoverable | Pass | Status shows mode, set day, blocked state, retention and effective mm/day. |
| Settled/durable | Pass | Settings persist on the drainage record. |
| Repeatable/economical | Partial | Free toggles; physical benefit is bounded by the coefficient. |

## Trace

- **Tool/schema:** `manage_water_ops` (`M/A/E`, action metadata `manage_water`) in `src/farmbench/tools/registry/water-operations.ts:83-356`.
- **Registration/availability:** `waterOpsToolEntries`; actions are dispatched by `action`.
- **Handler:** `outlet` validates `mode` free/controlled and calls `setDrainageOutlet`; `block`/`unblock` calls `setDrainageBlocked` for location validation, then maps fields through `setOutletBlocked` (`water-operations.ts:248-309`).
- **Engine mutation:** `setDrainageOutlet` writes mode and set day (`src/farmbench/engine/water-operations.ts:637-674`). `setDrainageBlocked` only locates/validates; `setOutletBlocked` is the pure writer (`src/farmbench/engine/tile-drainage.ts:170-177`). `controlledDrainageRetention` is 0 for free, else `min(0.6, 0.35 + min(age,30)/100)` (`src/farmbench/engine/water-operations.ts:703-716`).
- **Live soil-water path:** `settleFieldWeatherAndSoil` computes retention and calls `tileDrainageForSoilWater`; the quarter-day flux is the sole writer of tile drainage to soil water (`src/farmbench/engine/agronomy-field-weather.ts:308-335`).
- **Scheduler/Night caller:** agronomy tick; `advanceDrainageNight` via `runNightAutomations` publishes Night effects (`src/farmbench/engine/automation.ts:280-330`).
- **Persisted state/invariants:** `outletControl`, `outletSetDay`, `outletBlocked`; bounded outlet mode.
- **Observation/alert:** status row includes mode, set day, blocked, retention and effective coefficient (`src/farmbench/tools/registry/infrastructure.ts:927-932`).
- **Ledger/NAV:** no cash move for outlet/block.
- **Source symbol:** `src/farmbench/engine/water-operations.ts#setDrainageOutlet`; `#controlledDrainageRetention`; `src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay`.
- **Evidence class:** source-verified.

## Stage result

Outlet and block/unblock are live and persisted. Controlled drainage genuinely holds water back through the retention factor, and blocking cuts the effective coefficient to 25%. The separate ponding-relief calculation still uses design capacity (IC-63-2).
