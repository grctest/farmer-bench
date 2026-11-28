# Stage 1 — Orientation

Question: does the agent see panel capacity, contract terms and daily solarMj at the outset?

## Design intent

`lat.md/enterprise-economics.md` frames diversified energy enterprises as capital structures with capacity and contracts; `lat.md/weather.md` makes daily solar an observable field.

## What works (source-verified)

- `get_field_status` and `get_enterprise_status` are registered with fallback schemas; `diversification.ts#diversificationToolEntries` (`:92`) exposes convert (`:134`), settle (`:205`) and status (`:488`).
- Status publishes `capacityKw`, `performanceRatio`, `technology` and the static `energyPaybackYears` / NAV delta (`diversification.ts:517-563`).
- `weather.solarMjToday` and `diversified.energySites` are published by `observe-views.ts` (`:1429-1477`), so radiation and capacity are co-visible.

## What is broken / missing for an AI agent

- No `effectiveCapacityKw` or metered-kWh readout; status shows nameplate capacity and condition factor but not post-derate output.
- Contract terms (floor, price) are not broken out as agent-queryable fields in status.

## How to fix

Publish `effectiveCapacityKw`, estimated realized kWh and the contracted floor/price in `get_enterprise_status`.
