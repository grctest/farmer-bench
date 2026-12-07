# Stage 1 — Orientation

Does the agent see panel capacity, contract terms and daily solarMj?

## Verdict: Fully functional

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `get_enterprise_status` in `src/farmbench/tools/registry/diversification.ts` |
| Reachable | Yes | `diversificationToolEntries` |
| Executed | Yes | Handler builds `energyEconomics`, `energyWeather`, `energySiteStatus` |
| Effective | Yes | Returns capacity, PR, condition, tariff, settlement day |
| Observable | Yes | `solarMjToday`, `windMs`, `paybackYears` (`diversification.ts:454-505`) |
| Settled | Yes | Reads persisted energy sites |
| Repeatable | Yes | Pure read |

## Per-stage trace

- Tool/schema: `get_enterprise_status` with energy sections.
- Handler data: `energyEconomics` (`diversification.ts:454-463`),
  `energyWeather` (`464-476`), `energySiteStatus` (`477-505`).
- `energyWeather.source` is `weatherForRunDay` via
  `regimeWeatherForDay` (`diversification.ts:61-75`), the same climate-regime
  path settlement uses.
- Engine mutation: none.

## What works

Capacity (kW), performance ratio, structure condition, export share, contracted
floor share, settlement due day and last-settled year are all visible, plus the
day's solar and wind. The agent can see what a site is and what it will settle.

## Limitation

Only `solarMjToday` is shown; there is no season-to-date or expected-season
solar in the status view (covered as finding H2 at the profit stage).
