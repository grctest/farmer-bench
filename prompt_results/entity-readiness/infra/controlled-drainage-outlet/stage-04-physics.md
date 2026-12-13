# Stage 4 — Physics

**Result: Partially functional.** Outlet state changes real drainage and soil water, but the controlled-retention ramp is applied inconsistently (CD-M1).

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Coefficient authority | `effectiveDrainageCoefficientMmPerDay` = design × condition × blowout × blocked × control × asset service | `src/farmbench/engine/tile-drainage.ts:185-203` | source-verified |
| Blocked effect | `outletBlocked` → ×0.25 | `src/farmbench/engine/tile-drainage.ts:192` | source-verified |
| Controlled effect | `outletControlFactor` = `1 − controlledDrainageRetention(field, currentDay ?? outletSetDay ?? 0)` | `src/farmbench/engine/tile-drainage.ts:8-18` | source-verified |
| Age at coefficient read | `currentDay` is not supplied by any coefficient caller, so age is always 0 → retention 0.35 | `src/farmbench/engine/tile-drainage.ts:14-16`; callers `:185-203`, `:293-...`, `:368-...` | source-verified |
| Soil-water retention | the agronomy tick passes the **age-ramped** retention into `tileDrainageForSoilWater` and `updateSoilWithFlux` | `src/farmbench/engine/agronomy-field-weather.ts:306-327` | source-verified |
| Soil effect | raised effective field capacity (`waterMm − fieldCapacity × (1 − retention)`) and reduced tile capacity | `src/farmbench/engine/tile-drainage.ts:229-244`; `src/farmbench/engine/soil.ts:540` | source-verified |
| Status readout | status/observation publish the age-ramped retention | `src/farmbench/tools/registry/infrastructure.ts:954-964`; `src/farmbench/engine/observe-views.ts:637-652` | source-verified |
| Trafficability gain | `drainageTrafficabilityGain` derives from the effective coefficient (age-0 retention) | `src/farmbench/engine/tile-drainage.ts:368-...` | source-verified |
| Invariant | `assertDrainageState` bounds tile design and optional condition/pond/gain; it does **not** validate `outletControl`, `outletBlocked`, `outletSetDay` or `assetServiceFactor` | `src/farmbench/engine/state/invariants-extra.ts:2068-2130` | source-verified |

## Finding CD-M1 (Medium) — the retention ramp reaches soil water and status but not the coefficient

`controlledDrainageRetention` is age-ramped: `min(0.6, 0.35 + min(age,30)/100)` (`water-operations.ts:763-777`). The agronomy path and the status readouts pass the current day, so after 30 controlled days they use 0.60. `outletControlFactor` calls the same function without a current day (`tile-drainage.ts:13-16`), so `effectiveDrainageCoefficientMmPerDay`, `drainageTrafficabilityGain` and `drainedWaterloggingFactor` always use the day-0 value 0.35. The agent sees `retentionPct: 60` while the coefficient is cut by only 35%, and the ramp has no effect on the trafficability/quality legs. Fix: thread the resolved retention (or the current day) into `effectiveDrainageCoefficientMmPerDay`'s callers so one retention value governs the threshold and the coefficient; do not change the default when no clock is available. Regression: after 30 controlled days, the status fraction and the retention implied by the effective coefficient agree; on day 0 both are 0.35.

## Finding CD-L2 (Low) — outlet fields are outside the drainage invariant

`assertDrainageState` validates the tile design envelope and the optional condition/pond/trafficability values, but not `outletControl` (must be `free|controlled`), `outletBlocked` (boolean), `outletSetDay` (1..365) or `assetServiceFactor` (0..1). A corrupt persisted outlet state would pass the hub. Fix: add those bounds to the same loop. Regression: an invalid mode or out-of-range set day fails validation; valid state passes unchanged.
