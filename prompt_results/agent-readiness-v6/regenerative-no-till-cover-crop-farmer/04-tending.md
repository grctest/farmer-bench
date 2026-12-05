# Stage 4 — Tending

Seed 1 (planned, not executed) · single-ruleset baseline · default opening farm state · 365-day horizon. `graze_cover_crop` is out of scope for this persona and is not required by any gate below.

## Evidence matrix

| Tool / schema | Registration & availability | Handler → mutation | Night caller | Persisted state | Observation | Ledger / NAV | Evidence | Gate |
|---|---|---|---|---|---|---|---|---|
| `scout_field` | `fieldWorkToolEntries` order 17.5, phase `*` | Read-only pest/weed/disease components (`pestPressureComponents`, threshold, recent-control suppression) | — | None | scout report | None | source-verified | Pass |
| `spray_field` `product_id`, `rate_l_ac` (+ machine/operator) | order 15, phase `M/A/E`, hand schema, `REQUIRED_TOOL_ARGS` groups | Creates spray work order; closed-window block first; label/PHI/REI/buffer gates state-derived (`checkApplicationLabel` family in `application-constraints.ts`); QUEUED without qualified operator, `activate_work_order` path named | Scheduler completion → spray efficacy/resistance stamps in agronomy | `herbicideCarryover`, resistance streaks, spray logs | Work-order + field status | Chemical/fuel via scheduler | source-verified (handler head + lat/enumerated gates) | Pass |
| `fertilise_field` `product_id`, `rate_lb_ac` | order ~16 in same entries, `REQUIRED_TOOL_ARGS` groups | Work-order creation; rate converted by `fertilizerNutrientApplication` (`fertilizer.ts`) into N/P/K pools via `applyNutrients` at completion | Uptake nightly (`applyCropNutrientUptake`) | Soil pools | `get_soil_status`/`get_field_status` | Product inventory/cash at booking-completion seam | source-verified | Pass |
| `irrigate_field` `mm|depthMm` | `REQUIRED_TOOL_ARGS` group present | Irrigation work order/event; water stress channel in agronomy (`etWaterQualityFactor`, Ky stages) | Nightly ET/water quality | `soil.waterMm`, irrigation events | Field status water budget | Water/fuel costs | source-verified | Pass |
| `get_amendment_status` | order 24.96, phase `*` | Reports records + factors | Factors live (below) | Reads amendments | Is the observation | — | source-verified | Partial (F22-05) |

## Trace — amendment/cover effects with live Night consumers

All three amendment factors have a live agronomy caller in `src/farmbench/engine/agronomy.ts#createAgronomySystem` (a `TickSystem` installed by `systems.ts#createStandardSystems` line 176, order 10):

- `amendmentUptakeFactor(field, clock)` multiplies physical quality (line 1713), capped at `MAX_AMENDMENT_UPTAKE_FACTOR` 1.2 — neutral (exactly 1) with no active record.
- `amendmentWaterFactor(field, clock)` multiplies the water-quality channel (line 1961), uplift capped +0.3 — neutral 1 when absent.
- Slow N: `amendmentNitrogenCreditPerTick` (`crop-nutrients.ts#amendmentNitrogenCreditPerTick`) credits `profile.nitrogenCreditKgHa / (durationDays × 4)` per tick inside the authored window only, applied via `applyNutrientFlux` before uptake (agronomy lines 1309–1320). One application can therefore never bank more than its published credit — no per-tick inflation. The status tool, however, reports `amendmentNitrogenCredit(...)` = the **full lifetime** credit (e.g. compost 18 kg/ha) with no per-tick qualifier — F22-05.
- `intercropFactor(field, clock)` multiplies quality (line 1715): profile competition (0.9–0.97; cover_mix 0.6, documented in lat.md/crops.md) for the first 60 days, then 1. Neutral with no active companion.
- Rotation: `refinedRotationQualityFactor(field.fieldHistory, cropId)` × `zonedRotationPenaltyFactor` form management quality (lines 1984–1999). History is written at harvest/termination (Stage 6), so the loop is closed.
- Nutrient ledger is single-pool: soil N/P/K in `SoilState`; uptake drawn by `applyCropNutrientUptake` capped by pool (`uptake = min(demand, pool)`), harvest export bounded by remaining pool in `settleCropNutrientsAtHarvest`. Cover/amendment credits enter through `applyNutrients`/`applyNutrientFlux` (the flux-invariant path), not side pools.
- Work windows: spray/irrigate/harvest handlers check `closedWindowBlock` before booking; agronomy trafficability gates scheduler dispatch with priced `trafficOverride` (scheduler/index.ts lines 2282–2298).

Nitrate leaching is computed in the soil flux (`soil.ts#nitrateLeachingKgHa`, capped 15% of leachable N per tick at 50 mm drainage basis) and surfaced in soil status/observation derived views (`observability.ts` line 2588, `observe-views.ts` line 2265) — advisory readout over the same pool the Night pass drains.

## Gate verdict: Pass with friction

Exposed ✓ Reachable ✓ Executed ✓ (work orders + Night agronomy) Effective ✓ (uptake/water/N/competition/rotation all consumed) Observable ✓ except F22-05. Settled ✓ (single nutrient pool, bounded harvest export).
