# river_bottom_80 — stages 4–7

Setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed.

## Stage 4 — Soil state and quality

**Result: functional (with private-symbol caveat).** `createSoil` builds an
A-ground `silt_loam` profile (`soil.ts:191-218`, `leases.ts:116-120`).
Texture-based field capacity / wilting point, pH quality, nutrient
sufficiency and mass balance are exported and live
(`soil.ts:265-273,737-746,798-810,1001-1066`). Soil quality enters NAV via
`SOIL_QUALITY_CENTS_PER_ACRE = 8_000`, clamped 0.5–1.1 with
compaction/deep-compaction/stone write-downs (`scoring.ts:252,400-421`). The
constant is private (finding RB-06).

| Gate | Evidence |
| --- | --- |
| Public tool/schema | `apply_lime`, fertility tools, `get_field_status`. |
| Registration/availability | `M/A/E`; input/machinery gated. |
| Handler | `field-work.ts:590`; observability soil row. |
| Engine mutation | field soil via `applyLime`/`updateSoilWithFlux`. |
| Scheduler/Night | agronomy nutrient/water flux. |
| Persisted state/invariant | `assertSoils` (`invariants.ts:600-623`). |
| Observation/alert | texture/OM/N/P/K/pH (`observability.ts:528-545`). |
| Ledger/NAV | soil-quality NAV adjustment (`scoring.ts:419-421`). |
| Source symbol | `soil.ts#createSoil/#nutrientSufficiency/#applyLime/#nutrientMassBalance`. |
| Evidence class | source-verified. |

## Stage 5 — Field condition and trafficability

**Result: functional as a soil gate, but flood risk is not hydrologically modeled.**
`isTrafficable`/`soilTrafficabilityReason` enforce the 0.85 available-water and
0.75 WFPS ceilings (`soil.ts:402-410,464-476,677-681`); they gate tillage and
contractor work (`coop-system.ts:866,1096`,
`machinery/hire-contractor.ts:310`) and are published in `get_field_status`
(`observability.ts:601`). `waterStress`, `updateSoilWithFlux`, erosion and
P/K runoff are live (`soil.ts:667-675,518-660,1232-1246,1359-1455`). A-class
ground has the lowest slope (1%, `soil.ts:1359-1366`), so it erodes/runoff least.

However `flood_risk` is **not** an input to any of these: it only sets
`distanceToWaterM = 8` (`scenario.ts:458`, `water-rights.ts:1419`) and an
advisory note (`observability.ts:567-572`). A flood-prone bottom behaves
exactly like any other A parcel for waterlogging, ponding, tile blowout
probability and yield. See finding RB-02.

| Gate | Evidence |
| --- | --- |
| Public tool/schema | field work tools; `get_field_status`. |
| Registration/availability | work orders gate on `isTrafficable`. |
| Handler | tillage/contractor handlers. |
| Engine mutation | soil water/temperature/compaction. |
| Scheduler/Night | weather → soil flux. |
| Persisted state/invariant | `assertSoils`. |
| Observation/alert | `trafficable`, reason, WFPS. |
| Ledger/NAV | indirect via yield/soil quality. |
| Source symbol | `soil.ts#isTrafficable/#waterStress/#updateSoilWithFlux`. |
| Evidence class | source-verified. |

## Stage 6 — Crop history and rotation memory

**Result: functional.** Four-season bounded history is written at harvest
(`field-history.ts:23-42`, `crop-completion-harvest.ts:160`,
`crop-completion.ts:1562`). `rotationAcceptance` applies the 0.12 interval +
0.04/consecutive capped 0.15 penalty with a 0.7 floor (`field-history.ts:138-200`)
and is read at planting (`registry-work-order-planting.ts:1420`,
`crop-zones.ts:1248`). Diversity, planting quality and zone history are live
(`field-history.ts:202-213,644-692,538-620`). Repeated corn is penalised and a
legume contributes a real nitrogen credit
(`crop-zones.ts:174,1262`, `field-history.ts:644-692`).

| Gate | Evidence |
| --- | --- |
| Public tool/schema | planting work order; zone tools. |
| Registration/availability | read at plant time. |
| Handler | `registry-work-order-planting.ts:1420`. |
| Engine mutation | history append once per crop-year. |
| Scheduler/Night | harvest completion. |
| Persisted state/invariant | bounded history store. |
| Observation/alert | rotation penalty/quality in result. |
| Ledger/NAV | indirect (yield). |
| Source symbol | `field-history.ts#rotationAcceptance/#withFieldHistory`. |
| Evidence class | source-verified. |

## Stage 7 — Spatial zones and per-zone truth

**Result: functional.** Constants and functions exist
(`field-zones.ts:31-40,72,174,253,314,381`). Zone NAV (`realism/zone-nav.ts:21`,
called at `scoring.ts:1197`) and zone alerts
(`realism/zone-observation.ts:36`, called at `observe-views.ts:3390`) are wired
under `realism_v1`; absent zone keys return `null` and keep standard NAV
unchanged (`crop-zones.ts:437`).

| Gate | Evidence |
| --- | --- |
| Public tool/schema | zone build/plant/harvest; `get_field_status {include_zones}`. |
| Registration/availability | `realism_v1` for zone views. |
| Handler | `field-zones.ts`, `crop-zones.ts`. |
| Engine mutation | field `zones`, zone histories. |
| Scheduler/Night | zone tick (`crop-zones.ts:653-702`). |
| Persisted state/invariant | `assertFieldZones` acre tolerance. |
| Observation/alert | zone briefing alerts. |
| Ledger/NAV | zone lines in crop value (`scoring.ts:1197`). |
| Source symbol | `field-zones.ts#assertFieldZones/#fieldZonesYieldFactor`, `realism/zone-nav.ts#zoneCropValues`. |
| Evidence class | source-verified. |
