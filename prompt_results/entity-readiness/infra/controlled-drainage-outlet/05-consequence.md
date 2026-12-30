# 5. Consequence

## Scope

The changed water state must reach a work window and a yield factor, and a value path, not stop at a status readout.

## Gate

**Pass (source-verified) with one documentation discrepancy (F-O3) and no fixed-seed comparison (F-O4 / F-D2).** Runtime path not re-probed; audit configuration seed `scenario-farm-year`, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365 days.

## End-to-end trace

| Trace element | Current source | Evidence class |
|---|---|---|
| Soil water → trafficability | `soilTrafficabilityReason` returns `saturated` on WFPS/available-water thresholds (`src/farmbench/engine/soil.ts:466-476`); `isTrafficable` wraps it (`:684`) | source-verified |
| Tile reopen rule | `tileReopensField` reopens one saturated field when the excess fits the persisted trafficability gain and the effective coefficient, never when soil < 2 °C (`src/farmbench/engine/tile-drainage.ts:469-509`) | source-verified |
| Trafficable write | Agronomy writes `field.trafficable = !floodActive && (isTrafficable(soil) || tileReopensField(...))` (`src/farmbench/engine/agronomy.ts:1491-1504`, `:1597`) | source-verified |
| Work-window gate | `workWindowGate` closes spray/harvest/outdoor windows with code `TRAFFICABILITY` when the field is not trafficable (`src/farmbench/engine/work-windows.ts:188-300`, `:304-327`) | source-verified |
| Scheduler pause | Non-trafficable fields pause active orders and skip queued dispatch, which moves the work window and therefore the timeliness path (`src/farmbench/engine/scheduler/index.ts:984-1000`, `:1263-1266`) | source-verified |
| Yield factor | `drainedWaterloggingFactor` computes relief share from `effectiveDrainageCoefficientMmPerDay / design`, subtracting `0.05 × reliefShare` from WFPS before the waterlogging stress curve; agronomy multiplies it into `physicalQualityRaw` (`tile-drainage.ts:375-410`, `agronomy.ts:1852-1870`) | source-verified |
| Leaching | `updateSoilWithFlux` computes `nitrateLeachingKgHa` from the same drainage depth and applies the N loss to the soil pool (`soil.ts:607-628`) | source-verified |
| Value/NAV | `fieldTileValueCents` prices installed tile at `installCost × acres × condition × effective/design` (`src/farmbench/engine/scoring.ts:823-843`, consumed at `:883` inside `computeNav`, `:1141`) | source-verified |
| Learned gap | No fixed-seed controlled-vs-free yield/work-window/leaching comparison exists in `src/` or in the committed reports (F-O4 / F-D2) | source-verified (absence) |

## Evidence matrix

| Gate item | Required | Observed | Class |
|---|---|---|---|
| Water state reaches a work window | Trafficability closes `spray`/`harvest`/`outdoor` and pauses orders | yes: `work-windows.ts:304-327`, `scheduler/index.ts:984-1000` | source-verified |
| Water state reaches a yield factor | Waterlogging stress uses effective coefficient | yes: `agronomy.ts:1858` → `tile-drainage.ts:375-410` | source-verified |
| Water state reaches nutrients | Leaching uses the same drainage depth | yes: `soil.ts:607-628` | source-verified |
| Water state reaches value | Tile value in NAV uses `effectiveDrainageCoefficientMmPerDay` | yes: `scoring.ts:823-843` | source-verified |
| Trafficability gates GDD as `lat.md` claims | GDD only checks frost/soil temp, not `trafficable` | **No** — doc/code mismatch (F-O3) | source-verified |
| Controlled-vs-free outcome measured | Fixed-seed comparison | **No** — absent (F-O4 / F-D2) | source-verified (absence) |
| Survives tick and year boundary | State persisted; no per-tick reset | yes | source-verified |

## Verdict for this stage

**Pass** at source level: outlet state reaches the work window, the waterlogging yield factor, leaching and NAV. Two caveats: `lat.md/crops.md` claims GDD accrues only while trafficable, which the agronomy source does not implement (F-O3); and no fixed-seed controlled-vs-free comparison has been executed, so the direction and size of the economic effect are source-derived, not measured (F-O4 / F-D2). Runtime not re-probed.
