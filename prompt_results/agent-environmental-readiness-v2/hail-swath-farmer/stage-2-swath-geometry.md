# Stage 2 — Swath geometry

## What the agent needs

A hail day must produce a directional swath whose path depends on wind, not a uniform regional hit.

## What works

- `hailSwathIntensity` (`weather.ts:1287-1329`) computes a seeded banded footprint: perpendicular offset ±3000 m, along-track ±10000 m, width ≥50 m, orientation from `windDirectionDeg`; fields outside the band return 0. [source-verified]
- `hailSwathForDay` (`spatial/weather-field.ts:70-104`) computes a per-day swath from wind with a seeded centre/width/peak; `cellDelta` applies linear falloff per cell. [source-verified]
- [runtime-probed] Seed 1 day 3: f2 intensity 0.46 while f1/f3 = 0; day 6: f1 0.52 while f2/f3 = 0 — damage is genuinely field-specific.

## What is broken or missing

- **H-01 (High, partial):** [runtime-probed] 0 hail rolls on seed 1 across 365×4 draws (catalog p=0.20), so the default season is silent. NEW [source-verified]: `arm_disaster_campaign` with `eventId:'hail'` (`tools/registry/events.ts:228-262`) now publicly stages a hail event; `isEventActive('hail')` then activates the swath math (`agronomy.ts:927-931`). Reachability is fixed; default-seed occurrence is not.

## How to fix

Make the audit seed reach hail via a scenario pack or published arming flow; assert an event with two centroids producing different damage.

## Renewal (current source)

Stage is functionally complete when active: `hailSwathIntensity` (`weather.ts:1287-1329`) and `hailSwathForDay` (`spatial/weather-field.ts:70-104`) produce a wind-oriented per-day band, and `arm_disaster_campaign(eventId:'hail')` is public (former H-01 resolved). Default-seed reachability remains a proof gap.
