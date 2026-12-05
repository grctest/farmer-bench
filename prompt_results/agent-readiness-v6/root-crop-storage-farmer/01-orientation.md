# Stage 1 — Orientation

Seed 1 (planned, not executed) · single-ruleset baseline · default opening farm state · 365-day horizon.

## Evidence matrix

| Tool | Registration / availability | Handler → reads | Persisted truth read | Observation value | Evidence | Gate |
|---|---|---|---|---|---|---|
| `get_field_status` | `observabilityToolEntries` order 1.5, phase `*` | Per-field soil (N/P/K/pH/water), stand, trafficable, `tillageSystem`, last-4 history, rotation pathogen pressure; potato cure forecast when stand is potato (line 811); sugar-beet-specific readout when stand is beet (line 922) | `FieldState.soil`, `cropStand`, `fieldHistory`, `stoneLoad` | Planting/harvest windows are in the guide (below); rotation pressure surfaced per field | source-verified | Pass |
| `get_soil_status` | order 1.8 alias of `get_soil_report`, phase `*` | Soil-test history + texture prior | Soil tests | pH/N/P/K prerequisites before planting | source-verified | Pass |
| `get_crop_guide` | phase `*`, `observability.ts:1565` | Catalog bulletin: potato/beet windows/GDD/stages (lines 1907–1944 special-case potato vine-kill alias and beet stages) | Catalog rows | Planting windows (potato Mar 25–May 5, beet Mar 25–Apr 30), harvest windows (potato Aug 15–Oct 15, beet Sep 20–Nov 15) from crop JSONs | source-verified | Pass |
| `get_weather_forecast` | observe group, phase `*` | Seeded forecast incl. blight-favoring wet/mild signals (weather stream) | — | Spray/harvest window planning | source-verified (existence) | Pass |
| `get_profit_levers` | `profit-levers` group | Lever readouts | State | Storage vs immediate-sale framing (advisory) | source-verified (existence) | Pass |
| Observation tail | `observe.ts#buildObservation` | `rootHoldingAlerts(inventory, clock)` spread (observe.ts:408) → alerts when a root lot exceeds its catalog short-term holding window, enabling tool `sell_spot` | Lot `storageQuality` ordinals | Storage deadline disclosure (see F24-05 on window semantics) | source-verified | Pass |

## Trace

Root price units are discoverable before planting: potato catalog `base_price {1200, cwt}`, yield ceiling 550 cwt/ac; sugar_beet `base_price {4800, t}`, ceiling 35 t/ac (crop JSONs read in full). Storage prerequisites are discoverable: `store_root_crop` requires a root handling profile + `storageQuality` with storability/stored ordinals (harvest-stamped, Stage 4), and structure capacity is in the lot's weight unit. Rotation pressure for potato (3-year solanaceae interval, `ROTATION_INTERVAL_YEARS`) and beet (3 years) is published in `crop-quality.ts` and surfaced via field status pathogen pressure.

## Gate verdict: Pass

All reads exposed/reachable/read-only-effective. The holding-window alert semantics issue is recorded at Stage 5/7 (F24-05), not orientation exposure.
