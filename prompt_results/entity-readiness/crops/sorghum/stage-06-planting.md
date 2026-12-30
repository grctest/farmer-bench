# Stage 6 — Planting calendar: right, too early, too late

**Outcome:** partially functional (source-verified). The window, optimum, 12 °C soil
gate and day-170 final planting are live, but the whole-field and zoned planting-date
penalties disagree on early planting (**F-06, Medium**).

## Evidence matrix

| Check | Evidence class | Source symbol / path | Status |
|---|---|---|---|
| Full window May 15 – Jul 5, optimum May 25 – Jun 20 | source-verified | `sorghum.json` | pass |
| `PLANTING_SLOPES.sorghum` optimal day 145 (May 25), early 0.003/day, late 0.006/day | source-verified | `engine/timing-curves.ts#PLANTING_SLOPES` | pass |
| `CALIBRATED_PLANTING_WINDOWS.sorghum` optimal 145–171, late tier from 172 | source-verified | `timing-curves.ts#CALIBRATED_PLANTING_WINDOWS` | pass |
| `plantingDateYieldFactor` live for zoned path | source-verified | `engine/crop-zones.ts#plantZone` | pass |
| `calibratedPlantingYieldFactor` live for whole-field path | source-verified | `engine/crop-completion.ts` (line ~853) | pass |
| `soilTemperatureGate` 12 °C | source-verified | `timing-curves.ts#soilTemperatureGate`; `crop-zones.ts` line ~383 | pass |
| Final planting day 170 | source-verified | `timing-curves.ts#NON_RMA_FINAL_PLANTING_DAYS.sorghum = 170`; `finalPlantingDayForCrop` | pass |
| `FINAL_PLANTING_VOID_FACTOR = 0.7` applied post-deadline | source-verified | `crop-completion.ts` (lines ~863–868) | pass |
| Insurance prevented-planting uses day-170 calendar | source-verified | `timing-curves.ts#finalPlantingDayForCrop('sorghum') = 170`; but `calibrated-finance.ts#RMA_CROP_PROFILES` has no sorghum, so `tools/registry/insurance.ts` returns `UNSUPPORTED_CROP` | **F-07 (High)** |
| Replant rebinds seed/labour/machine and produces a new stand | source-verified | `crop-completion.ts#applyPlantCompletion` (replant); scheduler | pass |
| Early penalty parity whole-field vs zoned | source-verified | whole-field path calls `calibratedPlantingYieldFactor` (no early tier); zoned calls `plantingDateYieldFactor` (0.003/day early) | **F-06 (Medium)** |
| Jul 5 planting with 1,300 GDD can mature before frost | source-verified | source arithmetic: ~1,300 GDD at ~12–15 GDD/day ≈ 90–110 days; frost hardiness 2 °C in Oct | pass |

## End-to-end trace

- **Tools**: `plant_field`, `get_field_status`, `get_crop_guide`.
- **Handler**: `registry-work-order-planting.ts#createPlantWorkOrder`
  (window/soil-temp gates), `crop-completion.ts#applyPlantCompletion`.
- **Engine mutation**: `plantingFitness` from the date factor × soil gate; stand opened
  via `phenology.ts#createCropStand` with 1,300 GDD target.
- **Scheduler/Night**: planting work order completes on the day; `finalPlantingCoverage`
  voids insurance when post-170.
- **Persisted state**: stand `plantingDay`, `plantingFitness`, `gddTarget`.
- **Observation**: `get_crop_guide` and `get_field_status` publish window, optimum and
  `finalPlantingDay`.
- **Ledger/NAV**: seed/labour/machine cost; insurance coverage flag.
- **Invariants**: `assertStateInvariants`.

## Findings

- **F-06 (Medium)**: whole-field planting uses `calibratedPlantingYieldFactor`, whose
  sorghum table has only a late tier (returns 1 before day 172); the zoned path uses
  `plantingDateYieldFactor` (early 0.003/day). The same early planting day therefore
  settles differently by field shape. Fix: apply one planting-date authority (either
  add early-loss tiers to `CALIBRATED_PLANTING_WINDOWS.sorghum` or let both paths call
  `plantingDateYieldFactor`).
- **F-07 (High)**: `RMA_CROP_PROFILES` has no sorghum entry, so sorghum insurance
  enrollment fails with `UNSUPPORTED_CROP` and the day-170 final-planting calendar is
  never attached to a policy; prevented-planting claims for sorghum cannot be filed.
  Fix: add a provisional sorghum RMA profile with `finalPlantingDay: 170`.
