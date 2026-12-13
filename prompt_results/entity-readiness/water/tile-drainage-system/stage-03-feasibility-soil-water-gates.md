# Stage 3: Drainage feasibility and soil-water gates

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed; source-verified.

| Gate | Behaviour | file:line | Evidence |
|---|---|---|---|
| Design coefficient | `effectiveDrainageCoefficientMmPerDay` = design x condition x blowout(0.15) x outlet(0.25) x control x asset service | `src/farmbench/engine/tile-drainage.ts:185-203` | source-verified |
| Daily removal | `dailyTileDrainageMm` caps at the effective coefficient x hours/24 | `tile-drainage.ts:206-221` | source-verified |
| Live soil-water seam | `tileDrainageForSoilWater` removes only water above `fieldCapacityMm*(1-retention)` | `tile-drainage.ts:229-243`; Night caller `src/farmbench/engine/agronomy-field-weather.ts:315-320` | source-verified |
| Reopen gate | `tileReopensField` returns false below 2 C soil temperature or without a tile | `tile-drainage.ts:387-426`; caller `src/farmbench/engine/agronomy.ts:1428-1441` | source-verified |
| Blocked-outlet setter | `setOutletBlocked` pure seam reached via `manage_water_ops block/unblock` | `tile-drainage.ts:171-183`; `src/farmbench/tools/registry/water-operations.ts:286-345` | source-verified |

Each gate is a pure predicate: no rejection mutates state, and a blocked outlet
or blowout only throttles (never inverts) drainage. Frozen soil never reopens a
field even with sound tile. Stage verdict: **fully functional**.
