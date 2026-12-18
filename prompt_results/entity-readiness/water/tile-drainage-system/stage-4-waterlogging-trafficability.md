# Stage 4 — Waterlogging and trafficability — tile drainage system

**Verdict: Fully functional.** `drainedWaterloggingFactor` (WFPS onset 0.55, full 0.8) and `drainageTrafficabilityGain` (cap 0.25) are live in agronomy settlement, and tile drainage actually changes persisted soil water through the single writer `soil.ts#updateSoilWithFlux`. An undrained control field uses the undrained stress curve. The coefficient is not merely a status view. Evidence class: **source-verified**.

## Complete trace

- **Public tool/action + exact schema:** No dedicated "drain now" tool. Reached via `install_tile` (stage 2), `manage_water_ops` outlet controls (stage 3) and the agronomy/scheduler tick; read via `get_field_status` / `get_drainage_status`.
- **Registration & availability predicate:** n/a for the physics helpers; tools as in stages 2–3.
- **Handler:** `drainedWaterloggingFactor` computes `reliefShare = clamp(effectiveDrainageCoefficient / design, 0, 1)` and reduces WFPS by `0.05 × reliefShare`, then applies the 0.55→0.8 stress band. `drainageTrafficabilityGain` returns `round(min(0.25, 0.25 × effective/design), 4)`.
- **Engine mutation:** `agronomy-field-weather.ts#settleFieldWeatherAndSoil:309-326` computes `tileDrainageMm` and passes it into `updateSoilWithFlux`; `soil.ts#updateSoilWithFlux` is the sole writer of drainage to `field.soil.waterMm`. `automation.ts#advanceDrainageNight` persists `pondDepthMm` and `trafficabilityGain` on `field.drainage` through `#drainageNightEffects`.
- **Scheduler/Night caller:** agronomy system in `runTick`; Night `runNightAutomations` ← `runScheduler`.
- **Persisted state & invariants:** `field.soil.waterMm`, `field.drainage.pondDepthMm`, `field.drainage.trafficabilityGain`; `invariants-extra.ts:2284-2300` bounds them 0..1 / non-negative.
- **Observation/alert:** one-time `DRAINAGE_NIGHT` notice reports applied mm; `get_field_status` publishes `effectiveDrainageMmPerDay × 10` and drainage-derived trafficability (`observability.ts:670`, `observe-views.ts:3615`).
- **Ledger/NAV settlement:** none at this stage; yield-quality effect is stage 6.
- **Exact source symbols:** `tile-drainage.ts#drainedWaterloggingFactor#drainageTrafficabilityGain#tileDrainageForSoilWater#pondDepthMmForField#wetSpotPondingDays#drainageNightEffects`, `agronomy.ts:1461/1823`, `agronomy-field-weather.ts:309-326`, `soil.ts#updateSoilWithFlux`, `validity/metamorphic.ts:108-109` (drained ≥ undrained invariant).

## Evidence matrix

| Gate | Status | Source evidence | Evidence class |
|---|---|---|---|
| Exposed | Pass | Helpers exported and consumed; no shadow registration | source-verified |
| Reachable | Pass | Installed field drives both curves on every agronomy tick | source-verified |
| Executed | Pass | `tileDrainageMm` passed to `updateSoilWithFlux`; Night seam persists gain/pond | source-verified |
| Effective | Pass | `drainedWaterloggingFactor` worsens with blowout/blocked outlet via effective coefficient; gain capped 0.25; undrained control uses `waterloggingStressFactor` at `agronomy.ts:1817-1822` | source-verified |
| Observable and recoverable | Pass | `DRAINAGE_NIGHT` notice and status rows; repair/unblock restore the coefficient | source-verified |
| Settled and durable | Pass | Persisted soil water and drainage gain survive tick; metamorphic check asserts monotone relief | source-verified |
| Repeatable and economical | Pass | Pure deterministic curves; guard paths throw `RangeError` on invalid WFPS/fractions | source-verified |

## Findings at this stage

- None. Specifically, the coefficient is **not** status-only: `drainedWaterloggingFactor` and `drainageTrafficabilityGain` both call the persisted `effectiveDrainageCoefficientMmPerDay`, and drainage depth is written to soil water before WFPS/yield quality are derived.

## Resolved since prior audit

- Night-persisted trafficability gain and pond depth are current source behavior (`drainageNightEffects` ← `advanceDrainageNight`), matching the prompt's post-remediation note; no finding here.
