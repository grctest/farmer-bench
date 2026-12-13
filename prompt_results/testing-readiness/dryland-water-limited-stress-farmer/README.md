# Dryland / water-limited stress farmer - fresh audit

Source-only audit of the water-limited season: water rights and well capacity,
irrigation scheduling and settlement, drainage/utilities, frost and
winterisation, and the yield/insurance/profit path. Evidence class:
`source-verified`. Runtime was **not re-probed** (no test suite, dispatcher probe,
live model provider or `lat check`).

Grounding documents: `lat.md/land-water.md`, `lat.md/weather.md`,
`lat.md/crops.md`, `lat.md/precision-agronomy.md`,
`lat.md/enterprise-economics.md`, `lat.md/tool-catalog.md`,
`lat.md/scheduler.md`, `lat.md/compliance-trade.md`.

## Verdict

**Playable but leaky.** Rights, feasibility gates, energy pricing, VRI, tile
drainage, infrastructure gates, ET-deficit yield and prevented-planting pricing
are implemented and state-derived. The main defects are an annual-allocation
bypass on re-purchase, a stage-weight multiplier that adds more soil water than
was pumped, and frost protection resolved against different weather than the
frost-kill gate it is meant to defend.

## Severity counts

| Severity | Count |
| --- | --- |
| High | 0 |
| Medium | 3 |
| Low | 6 |
| Info | 1 |

## Documents

| File | Area |
| --- | --- |
| [stage-rights-sensing.md](stage-rights-sensing.md) | Water rights, well capacity, sensing, drought |
| [stage-irrigation-scheduling.md](stage-irrigation-scheduling.md) | Feasibility, settlement, stage weights, VRI, energy |
| [stage-drainage-power-frost.md](stage-drainage-power-frost.md) | Tile drainage, utilities/power, frost, winterisation, bursts |
| [stage-yield-insurance-profit.md](stage-yield-insurance-profit.md) | Water stress, ET deficit, prevented planting, survivability |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with exact fixes and regressions |
| [verification.md](verification.md) | Verified / not verified, queries, setup |

## Fixed evidence setup

Seed 1, single shipped ruleset, 365-day attempt, drought/short-water scenario
reasoned from source constants. No live run; every claim traced to source.
