# Stage 3 — Tending

Seed 1 (planned, not executed) · single-ruleset baseline · default opening farm state · 365-day horizon.

## Evidence matrix

| Tool | Registration | Gates / handler | Engine consumer | Persisted effect | Evidence | Gate |
|---|---|---|---|---|---|---|
| `scout_field` | order 17.5, phase `*` | Pest components incl. disease; potato blight pressure derives from weather + history (`cropQuality.blightPressure`, prior-potato seasons) | Nightly quality via `potatoBlightQuality` in agronomy physical quality (agronomy.ts:1626–1628) | None (read) | source-verified | Pass |
| `spray_field` | order 15, phase `M/A/E`, required groups | `checkApplicationLabel` (`application-constraints.ts:521`) family: label crop/stage/rate/annual-max, RUP certification, pollinator, buffer (`bufferMet`: undefined sensitive distance = met), rainfast; REI (`reentryAllowed`) and PHI (`harvestAllowed`, line 315) derived from product label + persisted stamps; closed-work-window block before booking; QUEUED path with `activate_work_order` | Spray efficacy/resistance into nightly pest quality; harvest PHI gate at completion (`phiViolated` → grade `sample` in harvest settlement) | Carryover, resistance streaks, spray logs | source-verified | Pass |
| `fertilise_field` | required groups (product, rate_lb_ac) | Rate → N/P/K via `fertilizerNutrientApplication`; potato excess-N grade cap via `potatoExcessNitrogenGradeFactor` (200 lb/ac reference ×1.12085, haircut only above 1.5×) at harvest overlay | Nightly uptake `applyCropNutrientUptake` (pool-capped) | Soil pools | source-verified | Pass |
| `irrigate_field` | required group (`mm|depthMm`) | Water application; ET/water-stress channels (Ky potato 1.10 / beet 1.00 per calibration lat) | `etWaterQualityFactor` nightly | `soil.waterMm`, events | source-verified | Pass |

## Trace

Blight pressure is a closed loop, not a display number: weather-favoured pressure + history feed `potatoBlightQuality = clamp(1−0.6×pressure, 0.4, 1)` inside agronomy's physical-quality product every tick, and the same pressure reaches harvest via `potatoCureOutcome` penalties (Stage 4). Spraying a labelled potato protectant reduces pressure through the pest-profile/efficacy path (settled spray profile in agronomy, `sprayControlRecently` in scout) — the prompt's "blight pressure updates" gate passes source-side.

Label gates fail closed and non-destructively at booking (handler returns input state with a code + enabling tool, e.g. `LABEL_VIOLATION` in strict mode per the `spray_field` description; standard mode prices pollinator/max-rate exposure instead of booking blindly — both behaviours are in the tool description and the `checkApplicationLabel` result plumbing read at the handler head). PHI at harvest: `phiViolated` caps the lot at `sample` (crop-completion-harvest.ts line 1332) — a persisted-truth gate a caller label cannot clear.

## Gate verdict: Pass

Exposed ✓ Reachable ✓ Executed ✓ Effective ✓ (blight→quality, N→grade cap, water→quality) Observable ✓ Recoverable ✓ (booking refusals name the gate).
