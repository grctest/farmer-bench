# hill_quarter_160 — stages 4–7

Setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed.

## Stage 4 — Soil state and quality

**Result: functional (private-symbol caveat).** C ground is created as
`clay_loam` (`leases.ts:116-120`, `soil.ts:191-218`). Texture field
capacity/wilting point, pH quality, nutrient sufficiency, `applyLime` and mass
balance are exported and live (`soil.ts:265-273,719-746,798-810,1001-1066`).
Soil quality enters NAV via `SOIL_QUALITY_CENTS_PER_ACRE = 8_000`, clamped
0.5–1.1 with compaction/deep/stone write-downs (`scoring.ts:252,400-421`). The
constant is private (finding HQ-06). For C ground the amendment path (lime,
nutrients) is the main lever to lift the quality factor back toward 1.

| Gate | Evidence |
| --- | --- |
| Public tool/schema | `apply_lime`, fertility tools, `get_field_status`. |
| Registration/availability | `M/A/E`; lime inventory + spreader kit (`field-work.ts:590`). |
| Handler | `field-work.ts:590`; observability soil row. |
| Engine mutation | field soil via `applyLime`/`updateSoilWithFlux`. |
| Scheduler/Night | agronomy nutrient/water flux. |
| Persisted state/invariant | `assertSoils` (`invariants.ts:600-623`). |
| Observation/alert | texture/OM/N/P/K/pH (`observability.ts:528-545`). |
| Ledger/NAV | soil-quality NAV adjustment (`scoring.ts:419-421`). |
| Source symbol | `soil.ts#createSoil/#applyLime/#nutrientSufficiency`. |
| Evidence class | source-verified. |

## Stage 5 — Field condition and trafficability

**Result: functional, and C ground is materially distinct.** Trafficability
ceilings (0.85 available water, 0.75 WFPS) gate work and are published
(`soil.ts:402-476,677-681`, `observability.ts:601`). `waterStress`,
`updateSoilWithFlux`, erosion and P/K runoff are live
(`soil.ts:667-675,518-660,1232-1246,1359-1455`). Unlike the other two
entities, C soil returns `slopePct = 6` (`soil.ts:1359-1366`), which raises both
`runoffForField` transport and `erosionLossKgHaPerYear` relative to B (3%) and A
(1%). The erosion/runoff exposure the prompt asks about is therefore
source-verified as real for this parcel.

| Gate | Evidence |
| --- | --- |
| Public tool/schema | field work tools; `get_field_status`. |
| Registration/availability | work orders gate on `isTrafficable`. |
| Handler | tillage/contractor handlers. |
| Engine mutation | soil water/temperature/compaction, erosion debit. |
| Scheduler/Night | weather → soil flux. |
| Persisted state/invariant | `assertSoils`. |
| Observation/alert | `trafficable`, reason, WFPS. |
| Ledger/NAV | indirect via yield/soil quality. |
| Source symbol | `soil.ts#slopePctForField/#runoffForField/#erosionLossKgHaPerYear`. |
| Evidence class | source-verified. |

## Stage 6 — Crop history and rotation memory

**Result: functional (with dead advisory helpers).** Four-season bounded
history at harvest (`field-history.ts:23-42`, `crop-completion-harvest.ts:160`,
`crop-completion.ts:1562`); `rotationAcceptance` penalty (0.12 interval +
0.04/consecutive capped 0.15, floor 0.7) read at planting
(`field-history.ts:138-200`, `registry-work-order-planting.ts:1420`,
`crop-zones.ts:1248`). Zone history is live through
`zonedRotationPenaltyFactor` (`field-history.ts:538-620`), but
`rotationDiversityIndex`/`rotationDiversityAdvisory`
(`field-history.ts:202-213`) and `plantingRotationQuality`/
`withPlantingHistoryQuality` (`:644-692`) have no production caller
(corrected in the enhancement pass). A legume returns a real N credit
(`crop-zones.ts:174,1262`).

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

**Result: functional.** Constants/functions are present
(`field-zones.ts:31-40,72,174,253,314,381`); zone NAV
(`realism/zone-nav.ts:21` via `scoring.ts:1197`) and zone alerts
(`realism/zone-observation.ts:36` via `observe-views.ts:3390`) are wired under
`realism_v1`; standard runs with no zone keys stay unchanged
(`crop-zones.ts:437`). `zonedRotationPenaltyFactor` reads zone history
(`field-history.ts:538`).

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
