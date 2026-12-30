# Stage 06 — Planting calendar: right, too early, too late

**Verdict: Functional (source-side)** — window, gate, deadline, void factor and replant path are live.

## Evidence matrix

| Gate | Verification | Source symbol | Evidence |
|---|---|---|---|
| Exposed | Full window Mar 25–Apr 30, optimal Apr 1–20; `PLANTING_SLOPES.sugar_beet` optimal day 100, 0.002/day early, 0.008/day late, 4 °C gate; `CALIBRATED_PLANTING_WINDOWS.sugar_beet` optimal 91–110, late tier 111+ at 0.008/day | `catalog/data/crops/sugar_beet.json`, `engine/timing-curves.ts:110,378` | source-verified |
| Reachable | `get_crop_guide` publishes the windows, `finalPlantingDay: 130`; `get_field_status` publishes the planting window run-days | `tools/registry/observability.ts:1971,1087-1135` | source-verified |
| Executed | Planting completion uses `calibratedPlantingYieldFactor` (sugar beet is a calibrated crop) and `finalPlantingCoverage` → `FINAL_PLANTING_VOID_FACTOR = 0.7`; the 4 °C gate feeds `germinationFactor`/`plantingSeedbedAssessment` (blocks only at zero seed quality) | `engine/crop-completion.ts:842-870`, `tools/registry-work-order-planting.ts:215-231,1494-1512` | source-verified |
| Effective | Too early: cold seedbed lowers `seedQuality`/population and crusting risk; too late: 0.008/day yield slope plus 0.7 void factor after Jan-DOY 130 (≈May 10) and `past_final_planting` warning | `engine/timing-curves.ts:402,1020,1033`, `tools/registry-work-order-planting.ts:398-404` | source-verified |
| Effective | Replant: `replantTriggered` (23,000 threshold, day-125 deadline) → `replant` plant order re-binds seed, labour and machine; `replantEconomics` quotes the trade-off; a failed stand is re-planted through the normal planting path | `engine/timing-curves.ts:484-575`, `engine/crop-zones.ts:2035-2060`, `tools/registry-work-order-planting.ts:876-918` | source-verified |
| Observable | `get_field_status` publishes `plantingWindowRunDays`, `finalPlantingDay`; `get_crop_guide` publishes `soilTempGatesC`, `plantingWindow`, `optimalWindow` | `tools/registry/observability.ts:1087-1135,1838-1900` | source-verified |
| Settled | Planting settlement writes the stand with `plantingDay`/`plantingYear`, `gddTarget`, `yieldPotentialPerAcre`, valuation terms; `assertStateInvariants` validates | `engine/crop-completion.ts:1120-1180`, `engine/state/invariants*.ts` | source-verified |

## Trace notes

- Insurance prevented-planting uses the same catalog window (`harvestWindowBlock`/`preventedAcres` gate in the harvest path).
- "Too late misses the 1,550 GDD target" is not true in the default weather path: a May 30 planting still accumulates ~2,430 GDD by Nov 15 (source-derived arithmetic). The late cost is the calibrated slope + 0.7 void factor.
- The whole-field 4 °C seedbed gate is enforced via `PLANTING_SLOPES.minSoilTempC`/`germinationFactor`; `soilTemperatureGate`/`calibratedPlantingSoilTempGate` are used by the zoned path. Value is consistent.

## Relevant findings

- F-12 (Low): late planting still reaches the GDD target; the "missed maturity" claim is a calibration note.
