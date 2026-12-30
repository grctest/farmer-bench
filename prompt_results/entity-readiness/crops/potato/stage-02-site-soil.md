# Stage 02 — Site and soil: best and worst ground

**Verdict: Functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | What was verified | Source symbol | Evidence |
|---|---|---|---|
| Exposed | `get_fields`/`get_field_status` publish soil texture, class, pH, compaction, deep compaction, rooting depth, stone load, trafficability, WFPS/saturation band and soil-trafficability reason | `src/farmbench/engine/observe-views.ts` field projection (`saturationBand`, stone block ~5320); `src/farmbench/tools/registry/observability.ts` `get_field_status` | source-verified |
| Reachable | Planting refuses a non-trafficable field with `FIELD_NOT_TRAFFICABLE` and `soilTrafficBlock`; `trafficOverride` is an audited free-will flag | `src/farmbench/tools/registry-work-order-planting.ts` `soilTrafficBlock` at ~921/1901; `src/farmbench/engine/soil.ts#soilTrafficabilityReason:466`; `#isTrafficable:684` | source-verified |
| Executed | Soil class ceiling is read at planting completion into yield potential; pH quality feeds the daily agronomic quality sample; compaction/deep compaction/rooting/stone enter `soilGradingQualityFactor` at harvest | `src/farmbench/engine/crop-completion.ts:835,1056`; `src/farmbench/engine/agronomy.ts:2052,2343` (`phQualityFactor`); `src/farmbench/engine/crop-completion-harvest.ts` gradingFactor (~985) | source-verified |
| Effective | `soilClassYieldMultiplier` from `catalog/data/realism/grading.json`; `phQualityFactor`; `stoneLoad` raised to `stoneDockage` (crop sensitivity) and bruise overlay; compaction/rooting depth enter `soilGradingQualityFactor` | `src/farmbench/engine/soil-grading.ts#soilClassYieldMultiplier:83`, `#soilGradingQualityFactor`; `src/farmbench/engine/soil.ts#phQualityFactor:754`; `src/farmbench/engine/harvest.ts#stoneBruiseDockagePct` | source-verified |
| Effective | Rotation: `ROTATION_INTERVAL_YEARS.potato = 3`. Planting warns `rotation_interval_short:potato:Xof3y`; the daily quality factor applies `1 - 0.08 * rotationPathogenPressure` over the last 6 seasons and an extra 0.96 for a potato in the last 2; the blight pressure adds up to +0.25 for prior potato seasons | `src/farmbench/engine/crop-quality.ts#ROTATION_INTERVAL_YEARS:1778`, `#rotationPathogenPressure:1820`, `#refinedRotationQualityFactor:680`; `src/farmbench/engine/agronomy.ts:2071`; `src/farmbench/engine/crop-quality.ts#potatoBlightPressure:87` | source-verified |
| Effective | Solanaceous successor pressure is folded into harvest blight pressure (`+ solanaceousSuccessorPressure*0.5`) and published on the harvest report | `src/farmbench/engine/crop-completion-harvest.ts:1180-1190,1610`; `src/farmbench/engine/crop-quality.ts#solanaceousSuccessorPressure` | source-verified |
| Effective | Mandatory next-season plow: potato harvest sets `plowRequiredNext:true`; the planting tool refuses the next planting with `PLOW_REQUIRED` until a completed current-year till pass exists; observation raises a plow alert; the 0.85 settlement penalty remains only as a legacy-helper path | `src/farmbench/engine/crop-completion-harvest.ts:538`; `src/farmbench/tools/registry-work-order-planting.ts:1526` (`PLOW_REQUIRED`); `src/farmbench/engine/observe-alerts.ts:1426`; `src/farmbench/engine/field-history.ts#plowObligationFromHistory:842`; `src/farmbench/engine/crop-completion.ts:1022` | source-verified |
| Observable | Stone-bruise readout: `stoneBruiseRiskPct`, `stoneCeilingByCrop`, `stoneAfterPick`, and a `crop:handling_risk` alert naming `process_harvest_lot` when `stoneLoad > 0` | `src/farmbench/engine/observe-views.ts:5320`; `src/farmbench/engine/observe-alerts.ts:1812` | source-verified |

## Trace notes

- Deep, loose, stone-free, well-drained ground is preferred through all four live channels (yield multiplier, trafficability gate, grading factor, bruise dock). Shallow/compacted/stony/wet field state is rejected or priced.
- pH is read through `phQualityFactor(soil.ph)` on the agronomic daily quality path; lime recovers pH with a staleness clock (`limeStaleStatus` / `LIME_STALE_DAYS_WITHIN_HORIZON`) in `soil-grading.ts`.
- Rotation is priced (and surfaced as a warning), not a hard block — consistent with "agent free will" design. The 3-year interval is enforced as a real pressure, not a label.
- The mandatory plow is a hard plant-time prerequisite (not advisory).

## Relevant findings

- None specific to this stage beyond F-05 (digger/stone bruise is partly input-wired) and F-06 (blight pressure observation).
