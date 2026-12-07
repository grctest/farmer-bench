# Stage 6 - Field payoff

Verify earlier trafficability and work windows reach real field operations, yield, erosion/sediment loss and harvest.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | Field status, work-window alerts and agronomy expose trafficability. |
| Reachable | Pass | A tiled wet field. |
| Executed | Pass | `tileReopensField` is called in the agronomy soil gate; `drainedWaterloggingFactor` is in the quality path. |
| Effective | Partial | Tile water removal and trafficability are live, but ponding relief ignores blowout/blocked/condition. |
| Observable/recoverable | Pass | Work-window alerts name `install_tile`; field status shows water. |
| Settled/durable | Pass | Soil water is persisted by the flux; trafficability gain persists on drainage. |
| Repeatable/economical | Partial | Physical benefit is real; economic benefit is not shown. |

## Trace

- **Tool/schema:** no new tool; agronomy and work windows.
- **Registration/availability:** agronomy system and work-window gate in `src/farmbench/engine/work-windows.ts`.
- **Handler/engine mutation:** `tileDrainageForSoilWater` removes excess above field capacity adjusted by retention, capped by effective coefficient (`src/farmbench/engine/tile-drainage.ts:229-245`). `tileReopensField` requires the 0.95 trafficability threshold to clear within design capacity; frozen soil (<2 C) never reopens (`387-428`). `drainedWaterloggingFactor` relieves WFPS by `0.05 * reliefShare` (`293-330`). `drainageTrafficabilityGain` caps at 0.25 (`368-380`).
- **Scheduler/Night caller:** agronomy per tick; Night drainage effects via automation.
- **Persisted state/invariants:** soil water, `trafficabilityGain`, `pondDepthMm`.
- **Observation/alert:** work-window alerts for trafficability name `install_tile` (`src/farmbench/engine/work-windows.ts:249`, `275`, `293`).
- **Ledger/NAV:** none directly.
- **Source symbol:** `src/farmbench/engine/tile-drainage.ts#tileDrainageForSoilWater`; `#tileReopensField`; `#drainedWaterloggingFactor`; `#wetSpotPondingDays`.
- **Evidence class:** source-verified.

## Ponding-relief defect

`wetSpotPondingDays` computes `drainedShare` from `field.tile.drainageCoefficientMmPerDay` rather than `effectiveDrainageCoefficientMmPerDay(field)` (`src/farmbench/engine/tile-drainage.ts:346-354`). A blown-out tile (15% effective), blocked outlet (25%) or failed infrastructure asset therefore gets the same ponding relief as a fully working design. This is IC-63-2.

## Stage result

The main trafficability and yield-quality paths are live and bounded. Ponding relief is not consistent with the effective drainage coefficient.
