# Stage 6 — Stand recovery and yield effect

Final population must feed yield factors so the crust penalty is real and reconciled at harvest.

## What works
`cropWeatherStress` returns `emergedPlants` and `crustEmergenceFactor` (`crop-zones.ts:1460-1467`), persisted as stand telemetry with quality history (`agronomy.ts:1431-1455`). Yield is computed from `yieldPotentialPerAcre × cumulativeQuality` with stress channels including ET deficits and soil/grazing memory (`src/farmbench/engine/yield.ts`, `lat.md/crops.md#Yield and harvest`). Rolling can break a crust and recover emerged plants through `crop-operations.ts:1670-1704`.

## What is broken or missing for an agent
The rolling-recovery formula divides by a floored surviving fraction without an upper clamp (`crop-operations.ts:1687-1696`), so a near-total prior loss can overstate recovery. The effect is bounded by the stand target in practice but not guaranteed by code.

## Fix
Clamp `recoveredEmerged` to the stand target and assert the invariant in the crop-operations test suite.

## Evidence
[S] source-verified. No golden/reference artifact was regenerated [A].

## Renewal (current source)

Stage is functional with one boundary gap: `cropWeatherStress` (`crop-zones.ts:1491-1574`) feeds emerged population and `crustEmergenceFactor` into yield telemetry via `agronomy.ts`, and rolling recovery mutates the stand at `crop-operations.ts:1670-1705`. The `recoveredEmerged` formula (`:1690-1697`) still lacks an upper clamp — the sole remaining mechanics finding (F2).
