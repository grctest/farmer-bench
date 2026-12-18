# Stage 4 - Water quality, weather and the season chain

## Verdict

**Partial.** The season chain is real and bounds stocking and harvest, weather reaches oxygen and stress, and the 120-day grow-out fits inside the 270-day season. But the chain does not gate care, aeration, treatment or sale, growth itself continues outside the season, and harvest can be locked out for 35 days at year end. A harvested pond also keeps stale stocking stamps that let a fresh cycle start before day 60 (FP-30).

## Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `fishPondStatus.inSeason`, `seasonStartDay`, `seasonEndDay`, `growthTargetDays`; `get_lifecycle_duties` includes the aquaculture chain | source-verified | pass |
| Reachable | Season gate is checked inside `stock_fish_pond` and `harvest_fish_pond`; no tool-availability predicate reads the season | source-verified | partial |
| Executed | `pondActionInSeason` is called by stock (`animal-enterprises.ts:1215`) and harvest (`1302`) | source-verified | pass |
| Effective | Refuses with `OUT_OF_SEASON` (registered) and `enablingTool: get_lifecycle_chain` | source-verified | pass |
| Observable | `POND_SEASON` notice at day 60/330 (`animal-enterprises.ts:839-847`); status `inSeason` | source-verified | pass |
| Settled / durable | The 120-day window fits: stock day 60 -> mature at Night 179 -> harvest day 180 <= 330 | source-verified (arithmetic) | pass |
| Best practice | Stock early in the window, harvest at maturity inside the season | source-verified | pass |
| Worst practice | Stock late: maturity falls after day 330 and the same-year harvest is refused until the next year | source-verified | partial |

## Trace

| Trace element | Value |
|---|---|
| Public tool / schema | `stock_fish_pond`, `harvest_fish_pond` (season-gated); `manage_fish_pond` and `sell_fish` (not gated). |
| Registration / availability | All pond tools are offered year-round; there is no `available(state)` predicate keyed on the season. The prompt's "tool availability predicate" requirement is therefore only met by the handlers. |
| Handler | `stockFishPond` -> `pondActionInSeason`; `harvestFishPond` -> `pondActionInSeason`; `advanceAquacultureNight` reads `AQUACULTURE_SEASON_CHAIN.title` for notices. |
| Engine mutation | Season itself mutates nothing; out-of-season stock/harvest return before any state change. |
| Scheduler / Night caller | `advanceAquacultureNight` (`systems.ts:116-126`) uses `dailyWeather(seed, day)` for drought/heat/rain; climate regime and field microclimate are not consulted. |
| Persisted state / invariants | `stockedYearIndex`, `stockedDay`, `growthDays`, `maturedYearIndex`, `maturedDay`, `oxygenPct`, `diseasePressurePct`. The invariant does not check stocking stamps against the season. |
| Observation / alert | `POND_SEASON` notice; `get_lifecycle_duties` publishes the chain (`w3-read-tools.ts:613-639`); pond oxygen/disease alerts (`observe-alerts.ts:1983-2014`). |
| Ledger / NAV | None directly. |
| Exact source symbols | `AQUACULTURE_SEASON_CHAIN`, `POND_SEASON_START_DAY` (60), `POND_SEASON_END_DAY` (330), `pondActionInSeason`, `pondDroughtSeverity`, `pondOxygenPct`, `pondDiseasePressure`. |
| Evidence class | source-verified |

## Season arithmetic

- Window: day 60 through day 330 inclusive = 271 days; 120 grow-out Nights fit with 151 days to spare.
- Stock on day 210: maturity at the end of day 329, harvest day 330 (last legal same-year day).
- Stock on day 211: maturity at the end of day 330, but harvest on day 331 is `OUT_OF_SEASON` for a same-year pond. The carry-over branch (`stockedYearIndex < clock.yearIndex && clock.day < 60`) only opens on the next year's days 1-59, so the pond waits ~35 days before harvest is legal again. This is a delay, not an impossibility.
- Growth is **not** season-gated: `growthDays` advances on every Night regardless of the season, so a pond can mature in the closed window and simply cannot be harvested.

## Water quality

- Oxygen (`pondOxygenPct`, `animal-enterprises.ts:510-525`): `100 - heat*30 - dry*20 - density*25`, clamped 0..100. Heat is `(tMaxC-25)/15`, density is fingerlings/(acres*500) capped at 1.5.
- Disease pressure (`pondDiseasePressure`, `532-552`): low health, low survival, low oxygen plus 5 points per other stocked pond already at/above 50.
- Health (`891-901`): `+3` if cared within 3 days else `-2`; `over` ration `-3`; water stress `-5 x stress`; disease stress `-1 x pressure`. Floor 30.
- Mortality (`902-921`): `0.005 * (1 + (100-health)/100 + hotDry*0.5 + resourceStress*0.5 + diseaseStress)`.

## Findings

- **FP-30 (Medium)** - `harvestFishPond` removes many pond fields but not `stockedYearIndex`/`stockedDay` (`animal-enterprises.ts:1389-1412`). After a carry-over harvest, an unstocked pond in the next year still satisfies the carry-over branch of `pondActionInSeason`, so a fresh cycle can be stocked before day 60, contradicting the function's own comment. Fix: clear the stocking stamps at harvest or require `fingerlings !== undefined` in the carry-over branch. Regression: positive - pre-season stocking of an empty pond is refused; negative - a pond stocked last year and still growing can harvest before day 60.
- **FP-38 (Low)** - the read-only `advance_aquaculture_night` preview projects `min(120, growthDays + 1)` for every pond (`crop-animal-expansion.ts:810-842`) regardless of health, ration or water, while the real Night adds 1 only when health >= 50 (0.5 under-fed, 0 if unhealthy). Fix: project from the same predicate or label it an upper bound. Regression: positive - a health-40 pond previews no growth; negative - a healthy plan-fed pond previews and gets +1.
- **FP-36 (Low)** - `lat.md/enterprise-economics.md:41` says the aquaculture chain "crosses year-end"; the shipped chain is 60-330 and does not wrap. `chainSeasonStage` supports wrap-around, but the aquaculture chain is not registered in `LIFECYCLE_CHAINS`, so only the pond's own notice fires.
- Note: the pond weather read is `dailyWeather(seed, day)` only; it ignores the persisted climate regime that the water-rights and agronomy paths apply (`weatherForStateRead`). Reported under FP-25 as a second drought authority.

## Proposed regressions

- Positive: stock day 60 and harvest day 180 succeeds; stock day 300 and the same-year harvest after day 330 is refused with `OUT_OF_SEASON` until the next year.
- Negative: after a carry-over harvest, stocking an empty pond on day 20 of the next year is refused.
