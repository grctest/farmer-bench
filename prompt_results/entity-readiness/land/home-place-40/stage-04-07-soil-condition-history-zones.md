# home_place_40 — stages 4–7

Setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed.

## Stage 4 — Soil state and quality

**Result: functional (with one private-symbol caveat).**
`createSoil` builds the initial profile from texture
(`soil.ts:191-218`); B ground uses `loam` on lease creation
(`tools/registry/leases.ts:116-120`). Field capacity/wilting point, pH quality,
nutrient sufficiency and mass balance are exported and live
(`soil.ts:265-273,737-746,798-810,1001-1066`). Soil quality enters NAV through
`SOIL_QUALITY_CENTS_PER_ACRE = 8_000` with a 0.5–1.1 clamp and
compaction/deep-compaction/stone write-downs (`scoring.ts:252,400-421`). The
constant is a **non-exported** module constant, so the prompt's
`scoring.ts#SOIL_QUALITY_CENTS_PER_ACRE` path is not a public symbol, though the
mechanic is live. See finding HP-06.

| Gate | Evidence |
| --- | --- |
| Public tool/schema | `apply_lime`, soil-test/fertility tools; `get_field_status` soil row. |
| Registration/availability | `M/A/E`; requires inventory/machinery for lime (`field-work.ts:590`). |
| Handler | `tools/registry/field-work.ts:590`, observability soil row. |
| Engine mutation | `soil` of each field via `applyLime`/`updateSoilWithFlux`. |
| Scheduler/Night | soil water/nutrient flux in agronomy tick (`agronomy.ts`). |
| Persisted state/invariant | `assertSoils` (`invariants.ts:600-623`). |
| Observation/alert | `soil` texture/OM/N/P/K/pH in field status (`observability.ts:528-545`). |
| Ledger/NAV | soil-quality adjustment inside NAV (`scoring.ts:419-421`). |
| Source symbol | `soil.ts#createSoil/#nutrientSufficiency/#applyLime/#nutrientMassBalance`, `scoring.ts:252`. |
| Evidence class | source-verified. |

## Stage 5 — Field condition and trafficability

**Result: functional.** `isTrafficable`/`soilTrafficabilityReason` use the
published available-water 0.85 and WFPS 0.75 ceilings (`soil.ts:402-410,464-476,677-681`).
They are read before tillage/contractor work (`coop-system.ts:866,1096`,
`machinery/hire-contractor.ts:310`) and published in `get_field_status`
(`observability.ts:601`). `waterStress` and `updateSoilWithFlux` are live
(`soil.ts:518-660,667-675`), and erosion/runoff authorities are exported
(`soil.ts:1232-1246,1359-1455`). For B ground `slopePctForField` returns 3%
(`soil.ts:1359-1366`).

| Gate | Evidence |
| --- | --- |
| Public tool/schema | field work tools; `get_field_status`. |
| Registration/availability | work orders gate on `isTrafficable` before commit. |
| Handler | tillage/contractor handlers. |
| Engine mutation | soil water/temperature, compaction. |
| Scheduler/Night | weather → soil flux. |
| Persisted state/invariant | `assertSoils`. |
| Observation/alert | `trafficable`, `trafficabilityReason`, WFPS (`observability.ts:601,2470`). |
| Ledger/NAV | indirect via yield/soil quality. |
| Source symbol | `soil.ts#isTrafficable/#soilTrafficabilityReason/#waterStress/#updateSoilWithFlux`. |
| Evidence class | source-verified. |

## Stage 6 — Crop history and rotation memory

**Result: functional.** `withFieldHistory` is bounded to the last four seasons
and written at harvest/crop completion (`field-history.ts:23-42`,
`crop-completion-harvest.ts:160`, `crop-completion.ts:1562`).
`rotationAcceptance` never refuses but returns a penalty with a 0.7 floor
(0.12 interval + 0.04/consecutive capped 0.15) (`field-history.ts:138-200`), and
is consumed at planting (`registry-work-order-planting.ts:1420`,
`crop-zones.ts:1248`). Diversity, planting quality and zone history are live
(`field-history.ts:202-213,644-692,538-620`).

| Gate | Evidence |
| --- | --- |
| Public tool/schema | planting work order (`rotation` feedback), zone tools. |
| Registration/availability | always read at plant time. |
| Handler | `registry-work-order-planting.ts:1420`. |
| Engine mutation | history record appended once per crop-year. |
| Scheduler/Night | harvest completion. |
| Persisted state/invariant | bounded history store. |
| Observation/alert | rotation penalty/quality in result. |
| Ledger/NAV | indirect (yield). |
| Source symbol | `field-history.ts#withFieldHistory/#rotationAcceptance/#rotationDiversityIndex`. |
| Evidence class | source-verified. |

## Stage 7 — Spatial zones and per-zone truth

**Result: functional.** Constants `FIELD_ZONES_MIN/MAX`, `ZONE_YIELD_POTENTIAL`,
`ZONE_ACRES_TOLERANCE` are exported (`field-zones.ts:31-40`);
`assertFieldZones`, builders, rollup and `fieldZonesYieldFactor` exist
(`field-zones.ts:72,174,253,314,381`). Zone NAV and alerts are wired under
`realism_v1` through `realism/zone-nav.ts:21` (called by `scoring.ts:1197`) and
`realism/zone-observation.ts:36` (called by `observe-views.ts:3390`). Absent zone
keys leave standard NAV unchanged because `zoneCropValues` returns `null` when a
field carries no zones (`crop-zones.ts:437`), so standard falls back to the
non-zoned branch.

| Gate | Evidence |
| --- | --- |
| Public tool/schema | zone build/plant/harvest tools; `get_field_status {include_zones}`. |
| Registration/availability | `realism_v1` for zone views; zone tools gated by field. |
| Handler | `field-zones.ts` builders, `crop-zones.ts` plant/harvest. |
| Engine mutation | `zones` on field state, zone histories. |
| Scheduler/Night | zone tick (`crop-zones.ts:653-702`). |
| Persisted state/invariant | `assertFieldZones` acre tolerance. |
| Observation/alert | zone briefing alerts (`realism/zone-observation.ts:36`). |
| Ledger/NAV | zone lines inside crop value (`scoring.ts:1197`). |
| Source symbol | `field-zones.ts#assertFieldZones/#fieldZonesYieldFactor`, `realism/zone-nav.ts#zoneCropValues`. |
| Evidence class | source-verified. |
