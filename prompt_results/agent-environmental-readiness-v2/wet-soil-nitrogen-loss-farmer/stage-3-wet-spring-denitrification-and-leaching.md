# Stage 3 — Wet-spring denitrification and leaching

Saturated conditions must actually remove nitrate from the pool.

## What works
`dailyDenitrificationLossKgHa` (`soil.ts:845-893`) uses a squared anaerobic ramp over the WFPS band 0.50–0.75 and a temperature term, bounded by the nitrate pool. `updateSoilWithFlux` computes leaching as `min(0.15, drainage/50) × (nitrate − denitrification)` and debits both losses (`:562-601`), reporting them in `waterFlux`/`nitrogenProcessFlux` (`:603-612`). Runtime probe confirmed the leaching key exists internally.

## What is broken or missing for an agent
Observation publishes mineralization and denitrification but not `leachingKgHa` (`observe-views.ts:1638-1661`), and `get_nitrogen_balance` reports only today's denitrification. An agent reconciling a wet spring cannot see the leaching term.

## Fix
Add `leachingKgHa` to both reads (`findings-and-fixes.md#F3`); `lat.md/crops.md#Soil` should name the flux.

## Evidence
[S] source-verified, [R] runtime-probed.

## Renewal (current source)

Stage is fully functional: `dailyDenitrificationLossKgHa` and `nitrateLeachingKgHa` (`soil.ts`) debit the nitrate pool, and `observe-views.ts:1784` publishes the leaching term alongside mineralization/denitrification. The former "leaching invisible" finding is resolved.
