# Stage 4 — Rumour reliability — advice-rumour-price-signal farmer

**Status: BANDS WORK on a live path; the items are observation-only by design.**

## What works
- `RUMOUR_RELIABILITY` (`engine/info-network.ts:166-174`) publishes 0.35 weather claim to 0.75 land/equipment sale; `rumourItem` (`:208-232`) scales the band by the seeded draw (`confidence = reliability × draw`) and marks staleness against the claim day. (**source-verified**)
- `seededBriefingRumours` (`:254-268`) draws on the `advice` stream keyed by year/day/tag; `tools/registry/observe.ts:318` calls it on the live briefing path. Probe (seed 1): price 0.38, local_yield 0.34, elevator_queue 0.03, contractor 0.57, land/equipment 0.68, programme 0.07, weather 0.02. (**source-verified** + **runtime-probed**)
- Design anchor: `lat.md/information-programs.md#Advice and rumours` (rumour tags and bands). (**source-verified**)

## Broken / missing
- Every `RumourItem` sets `stateChange:false` (`:185-199`); no sale tool accepts a rumour reference. Published accuracy/bias/lag cannot directly improve an executed sale. (**source-verified**)
- Some seed-1 rumours have very low realized confidence (0.02–0.07), so the band is honest but often uninformative. (**runtime-probed**)

## Fix
- Either define a bounded rumour-to-decision bridge (e.g. a provisional price signal with a wide band and short life) or document rumours explicitly as colour, not an edge.

## Evidence
- `engine/info-network.ts#RUMOUR_RELIABILITY`, `#rumourItem`, `#seededBriefingRumours` with caller `tools/registry/observe.ts#get_observation`.
