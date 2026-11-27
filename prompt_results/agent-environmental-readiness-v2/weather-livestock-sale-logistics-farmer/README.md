# Audit index — weather-livestock-sale-logistics farmer

Source-first audit of weather-driven processor pickup risk and livestock sale logistics (persona: fixed-seed, 365-day agent). **No runtime probe was run**; all claims are source-verified from `src/` against non-test `lat.md/` docs.

**Overall verdict: MOSTLY READY on settlement, WEAK on early warning.** Weather genuinely forces missed pickups, reschedules delivery and discounts payment; the sale mutation is exposed and settled. But no forward-looking pickup-risk signal reaches the agent — the only `processorPickupRisk` field is derived from *past* misses.

## Stage documents

1. [Orientation](stage-1-orientation.md) — forecast, sale-ready animals, pickup schedule, channel terms.
2. [Pickup outcome](stage-2-pickup-outcome.md) — `processorPickupOutcome` under rain/heat.
3. [Delays](stage-3-delays.md) — reschedule and timing settlement.
4. [Discounts](stage-4-discounts.md) — rain/heat-driven pay cuts.
5. [Sale execution](stage-5-sale-execution.md) — `sellLivestockProduct` exposure and mutation.
6. [Observation](stage-6-observation.md) — when risk signals surface.
7. [Profit](stage-7-profit.md) — fixed-seed consequence (source-derived).

## Top findings

See [findings-and-fixes.md](findings-and-fixes.md): F1 no forward pickup-risk observation (HIGH), F2 `processorPickupRisk` is historical only (MEDIUM), F3 duplicate observation projections disagree (MEDIUM).

## Design intent sources

`lat.md/events-markets.md`, `lat.md/marketing-channels.md`, `lat.md/weather.md#Forecasts`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, `lat.md/community-welfare.md#Counterparty reputation`, `lat.md/simulation.md`, root `README.md`.
