# Stage 1 - Orientation

## What works (source-verified)

- Daily weather carries tMin/tMax, wind and humidity; the forecast tool publishes 1-7 day bands including temperature.
- `get_herd_status` publishes feed and water reserves, bedding condition, welfare band and the herd detail view, and `get_action_capacity` the crew/owner hours.
- Housing assignment state (`herd.housingId`, pasture paddocks) and the housing guide are readable; `get_upcoming_obligations`/alerts name care duties.

## Gaps for an agent

- **Herd status is regime-blind.** The reserves/report readouts do not fold the climate regime into the cold forecast, so a cold-regime year reads like a neutral one at the desk (High - the prompt's caveat, source: reserve quality and weather reads use `weatherForStateRead` only where explicitly passed; the herd cards do not).
- No single "winter pressure vs supply" card: bedding, feed and water are separate.

## Verdict

**Exposed and functional** for raw state; the winter decision view is scattered.
