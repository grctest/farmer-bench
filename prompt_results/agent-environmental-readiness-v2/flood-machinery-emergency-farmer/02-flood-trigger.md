# Stage 2 — Flood trigger

Question: does floodwater actually rise with weather?

## What works

- **source-verified** flood is a catalog event with `annual_probability` 0.08, `duration_ticks` 12 and severity `high` (`src/farmbench/catalog/data/events/events.json` ~L48-57); every catalog event has non-zero probability, so a flood is reachable in a 365-day run.
- **source-verified** the event system rolls per-phase catalog probability (`src/farmbench/engine/events.ts#createEventSystem` ~L774-814); `events.ts#rollEvents` (~L497-519) is the pure mirror of the same roll.
- **source-verified** `EVENT_MAGNITUDES.flood` is `{ low: 0.65, high: 1.25 }` (`src/farmbench/engine/events-breadth.ts` ~L26) and feeds the displayed magnitude in `summarizeEventBreadth` (~L167-191) and `eventLossCents` (~L127-149).
- **source-verified** `CALIBRATED_EXTREMES` declares `major_flood` as "over 48-hour inundation", 1-in-10..15 years, with `zeroTrafficabilityDays` 14-21 (`src/farmbench/engine/calibrated-weather.ts` ~L336-345); `majorFloodDurationTicks` (~L477-486) gives armed floods ~70 ticks.
- **source-verified** staged `EVENT_WATCH`/`EVENT_WARNING` notices forecast the seeded roll days ahead with `daysUntilOnset` (`events.ts#stagedEventNotices` ~L300-355), so a flood is schedulable rather than a surprise.

## Gaps

- **F3 still present**: the catalog says `"trigger": "weather"`, but neither roll reads precipitation, soil saturation or ponding. A flood can fire in a dry spell and a soaking week need not flood. `major_flood` has no `liveTrigger` (unmodelled), so for flood `CALIBRATED_EXTREMES` is metadata only.
- `EVENT_MAGNITUDES.flood` is display-only: asset damage uses `eventSeverityMagnitude` (`events.ts` ~L443-453), the severity band × compound factor, not the flood magnitude band.
- An armed flood lasts ~70 ticks (`armCatalogEvent` ~L362-370) while a rolled flood lasts 12 ticks (`events.json`): two duration authorities.
- `flood` is absent from `STORM_OUTAGE_EVENT_IDS` (`events.ts` ~L413-426), so floodwater never cuts grid power even though cold stores depend on it.

## Fix

- `events.ts#createEventSystem`: gate or scale flood probability by accumulated precipitation and soil saturation (use the same `weatherForRunDay`/`waterFilledPoreSpace` reads the agronomy path uses) and record the gate on the event for observation.
- Use one duration authority: either arm at the catalog `duration_ticks` or give the catalog flood the calibrated multi-day duration.
- Decide whether flood joins the outage ids or gets its own power-loss path.
