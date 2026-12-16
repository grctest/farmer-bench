# Stage 2 — Routing

Question: does `yardRunoffRouting` derive a conveyance share from rain and containment, not a caller flag?

## What works

- **source-verified** `yardRunoffRouting({yardRunoffTowardDitch, contained, rainMm, runoffNutrientLossKgHa})` returns `routedToDitch: false` and zero risk when contained or not directed at the ditch; otherwise `contaminationRisk = min(1, 0.3 + rainMm/50 + nutrientLoad/100)` rounded to two decimals, with a warning string. It validates rain.
- **source-verified** the nutrient load is computed by the Night caller from `runoffForField` (P+K kg/ha), so the risk is state-derived once the routing is enabled.
- **source-verified** the risk rises with rain and nutrient load, bounded at 1.

## Gaps

- The routing outcome depends on `yardRunoffTowardDitch` and `contained`, both caller booleans; nothing derives them from yard design, slope or ditch proximity.
- The "share" is a 0..1 risk score, not a mass split - no kilograms are allocated between contained and ditch-bound paths.

## Fix

- Derive `contained` from a built containment structure (or its condition) and `yardRunoffTowardDitch` from the yard's slope and distance to the ditch; split the runoff mass by the resulting share.
