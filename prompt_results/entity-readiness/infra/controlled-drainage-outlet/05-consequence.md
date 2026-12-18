# Stage 5: Consequence

**Stage verdict: Partially functional** — evidence class **source-verified** (no runtime probe was performed).

**Claim tested.** The changed water state reaches a work window and a yield factor, not just a status readout, and settles once across the year boundary.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | The consequence is observable through `get_drainage_status`, `get_drainage_risk`, `get_field_status` and the field observation block. |
| Reachable | PASS | Any tile-drained field with an outlet setting feeds the work-order and yield paths from the opening. |
| Executed | PASS | `field.trafficable` is written each tick and consumed by scheduler/work-window gates; `physicalQualityRaw` uses the drainage-derived waterlogging factor. |
| Effective | **PARTIAL** | Source proves the channels exist; their magnitude for controlled-vs-free is unmeasured (no fixed-seed paired run). |
| Observable and recoverable | PASS | `workWindow` verdicts carry `code: 'TRAFFICABILITY'` and `enablingTool: 'install_tile'` in `work-windows.ts#assessWorkWindow`; field observation publishes `trafficabilityReason` and drainage limits. |
| Settled and durable | PASS (with caveat) | Soil water and `field.drainage` persist across ticks; no cash double-post; **caveat** `outletSetDay` has no year stamp (`CD-YEAR-SETDAY`). |
| Repeatable and economical | NOT VERIFIED | No fixed-seed controlled-vs-free comparison (F-D2 / `CD-NO-COMPARISON`). |

## Complete trace

| Element | Source symbol / value | Evidence class |
|---|---|---|
| Work-window authority | `src/farmbench/engine/work-windows.ts#assessWorkWindow:189-297` and `#workWindowGate:304-329` — `TRAFFICABILITY` code, `enablingTool: 'install_tile'`, `status: 'closed'` when trafficable=false | source-verified |
| Trafficability source | `src/farmbench/engine/agronomy.ts:1458-1467` — `isTrafficable(soil) || tileReopensField(..., field.drainage)` → `field.trafficable`; `src/farmbench/engine/soil.ts#isTrafficable:684-685`, `#soilTrafficabilityReason:466` | source-verified |
| Work-order gate | `src/farmbench/engine/scheduler/index.ts:604-605` `#workWindowGateForOrder`; field-trafficability blocks at `:971,1249,1811,1889`; `registry-work-orders.ts:1058` | source-verified |
| Yield factor (waterlogging) | `src/farmbench/engine/agronomy.ts:1814-1849` — `drainedWaterloggingFactor(wfps, field.drainage, ...)` folds into `physicalQualityRaw` → daily quality product → biological yield. Adjacent staleness caveat: it reads `field.drainage` rather than the locally settled `drainage` on a blowout night (`CD-BLOWOUT-QUALITY-STALE`). | source-verified |
| Yield factor (water stress) | `src/farmbench/engine/yield.ts#WATER_STRESS_KY`, `#etDeficitYieldFactor`, `#waterStressStageFor`, `#kyForCropStage`; soil water from `updateSoilWithFlux` drives ETa/ETm. `waterStressFactor` remains advisory with no production caller (per `lat.md/crops.md`). | source-verified |
| Leaching consequence | `src/farmbench/engine/observe-views.ts:3665-3678` — `nitrateLeachingKgHa` uses `effectiveDrainageCoefficientMmPerDay(field.drainage)`; `src/farmbench/engine/soil.ts#nitrateLeachingKgHa:516` scales by `drainageMm/basis`. Source-verified as a published read; no paired fixed-seed delta. | source-verified |
| NAV fold | `src/farmbench/engine/scoring.ts#computeNav:1032-1038` via `navCore`/`assembleNav` — yield reaches NAV through harvested inventory / growing-crop buckets and soil-quality overlays; there is **no dedicated outlet NAV line** (the benefit is indirect). | source-verified |
| Observation | `src/farmbench/tools/registry/work-windows.ts:48` `assessWorkWindow(state, field?.trafficable ?? true)`; `observe-views.ts:2387,2396,3720` publish `trafficable` and window verdicts | source-verified |
| Ledger effect | No direct cash posting from outlet state; only tile install/maintenance/repair post cash. Consequence is bounded by `tileAnnualMaintenanceCents`/`waterwayAnnualMaintenanceCents` (`automation.ts:384-399`). | source-verified |
| Year boundary | `outletControl` persists on `field.drainage`; `advanceDrainageNight` decays tile condition on day 1 but does not reset outlet. `outletSetDay` is a within-year day only, so the retention ramp restarts from the 0.35 floor after rollover (`CD-YEAR-SETDAY`). | source-verified |

## Entity-specific checks

- **Changed water reaches a work window.** Yes — `field.trafficable` is gated by `tileReopensField` (which reads blocked/controlled coefficient) and consumed by `workWindowGateForOrder`; a retained field can be closed for field work. Source-verified, not runtime-probed.
- **Changed water reaches a yield factor.** Yes — `drainedWaterloggingFactor` reads the persisted drainage coefficient, and soil water drives the live ET-deficit path. Source-verified, not runtime-probed.
- **Not just a readout.** Yes — both paths are live in `agronomy.ts`/`scheduler/index.ts`, not advisory-only helpers.
- **Retained water changes work windows and yield once, surviving the boundary.** State survives; the *magnitude* and one-shot settlement are not demonstrated without a paired fixed-seed run. Caveat: `outletSetDay` year nuance.

## Findings

- `CD-NO-COMPARISON` **Medium**, `CD-YEAR-SETDAY` **Low**, `CD-BLOWOUT-QUALITY-STALE` **Low (adjacent)** — see [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).
