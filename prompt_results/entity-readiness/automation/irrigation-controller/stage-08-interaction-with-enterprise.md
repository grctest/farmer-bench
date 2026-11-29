# Stage 8 — Interaction with the enterprise it serves (`irrigation_controller`)

**Gate: partial (work-order path live; tuning seam dead).**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Water rights / pivot seam scope | `automation-assets.ts#scaleForAsset` (125–130), `automation-effects.ts#autoIrrigationTuning` (329–333) | source-verified |
| Control Night no-op | `automation.ts#runNightAutomations` (384–391, 627–641) | source-verified |
| Named downstream reads (feeder/milker) | `automation-effects.ts#autoFeed` (106–118), `#autoMilking` (229–237) | source-verified |

## Complete trace

- **Control case:** no asset, no power, no rule → no state change (maintenance, labour and power helpers return state untouched).
- **Named downstream reads:** the feeder writes `inventory −kg` against `feedReserveKg +kg` (106–118); the milker stamps `missedMilkings:0` / `lastMilkDay` (229–237). These confirm the pattern of real persisted deltas that the irrigation tuning seam is required to match — it does not, because I-F1 prevents execution.
- **Failed/unpowered controller:** emits `no_execution_seam` / `power_unavailable` with an enabling tool, so the enterprise is not silently declared served; but the timer work order can still be proposed without the controller, which is the documented separate path (518).
- **Evidence:** source-verified; runtime not probed.
