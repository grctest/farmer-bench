# Ambient-humidity aeration — agent-readiness audit

Lens: weather-driven aeration moisture; using ambient temperature and humidity to move grain
toward equilibrium without wasting dryer fuel or causing heat damage. Persona: an AI agent
running one fixed-seed 365-day season through the public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** Aeration is weather-derived and really rewrites lot moisture at a
priced fan cost, but heat-damage dockage is unreachable because nothing writes
`dryer.airTemperatureC`, and the engine-level aeration helper still trusts caller air.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Storage status exposes moisture, temp, aeration metadata. |
| 2 | Weather humidity | [02-weather-humidity.md](02-weather-humidity.md) | RH is derived from seeded tMin/tMax/precip. |
| 3 | Equilibrium | [03-equilibrium.md](03-equilibrium.md) | EMC from air temp/RH; exponential approach. |
| 4 | Drying | [04-drying.md](04-drying.md) | Dryer batches burn fuel and move moisture. |
| 5 | Heat damage | [05-heat-damage.md](05-heat-damage.md) | `heatDamageShare` needs air > 60 C, which is never written. |
| 6 | Settlement | [06-settlement.md](06-settlement.md) | Grade and moisture reach the outlets. |
| 7 | Profit | [07-profit.md](07-profit.md) | No paired aeration lens. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
