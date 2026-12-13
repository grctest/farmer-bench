# Stage 5 - Wildfire events: do smoke events fire and reach the apiary?

Verdict: **WORKS**.

## Evidence

- `wildfire_smoke` is a catalog event with a non-zero annual probability
  (`catalog/data/events/events.json`; `lat.md/weather.md#Seed and rate
  authority` lists 0.12), armed and rolled on seeded coordinates
  (`events.ts#createEventSystem`, 780-830).
- When triggered, it raises the cached work-window smoke index to
  `WILDFIRE_SMOKE_INDEX = 80` (`events.ts` 739, 1005-1014).
- The apiary tick reads the work-window smoke index, and falls back to 80 when
  the `wildfire_smoke` event is active and no seam exists
  (`bees.ts` 1136-1140). So the event reaches forage, taint and health.

## What is broken for an agent

- The apiary's fallback event value is a fixed 80 rather than the event's
  severity band, and when a work-window seam exists the apiary ignores the
  active event entirely (`??` at 1137-1140). If the event starts after the
  night cache, the apiary can lag the event until the next night. See F40-04.
- There is no apiary alert naming the wildfire-smoke event or the taint risk;
  the generic smoke alert fires from `apiaryAlerts` only on taint >= 55
  (`bees.ts` 908-916), not on the event itself.

## Fix

- Read the effective smoke index (cached max event) and surface the event in
  the apiary alert (F40-04).
