# Stage 1 — Orientation — price-forecast marketer farmer

**Stage verdict: Fully functional by source.**

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Every row below is labelled **source-verified** or **committed-artifact**; runtime behavior is **not re-probed** in this audit.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `get_market_prices` | phase `*`, read-only, no required args | observeToolEntries → TOOL_REGISTRY; no phase gate | reads market state written by `engine/markets.ts#stepMarketPrices` | after each market step; no posting | current price and seasonal context in observation | source-verified |
| `manage_markets action=calendar\|bid\|weight` | `action`, `cropId`/`speciesId`, `class` | marketRhythmToolEntries (`registry/market-rhythm.ts:20`) | `cashBidCents`/`weightClassAdvice` compute noisy bid and class advice; no mutation for reads | no Night write for read actions | report calendar, bid noise bounds and class advice observable | source-verified |
| `get_observation` | phase `*`, read-only | observeToolEntries → TOOL_REGISTRY | `buildObservation` projects market context and forecast subjects | none | names next enabling tool; item budget applies | source-verified |

## Complete trace

Market prices, report calendar, cash bids and weight-class advice are single registered tools with no hidden prerequisites. `get_observation` now projects `forecastSubjects`, `forecastCount`, `forecastSpreadPct` and `enablingTool` (`engine/observe.ts:153,583,2653`), so an agent can orient on report context and inventory/delivery windows before any info spend. Bids are noisy by construction (`market-rhythm.ts#cashBidCents`), and weight advice is advisory; neither is caller-forgeable. No finding is raised here.
