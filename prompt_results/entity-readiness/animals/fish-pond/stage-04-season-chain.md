# Stage 4 - Water quality, weather and the season chain

## Verdict

**Partially functional.** Oxygen, disease, heat, rain and drought all move pond state, and the season chain gates stocking and harvesting. But the Night tick itself is not season-gated: growth and mortality run all year, and care/aeration/treatment/sale are allowed outside the season (FP-07).

## Evidence matrix

| Gate | Evidence | Exact symbol | Class |
|---|---|---|---|
| Season definition | `AQUACULTURE_SEASON_CHAIN` days 60-330, with `POND_SEASON_START_DAY`/`POND_SEASON_END_DAY` re-exported | `src/farmbench/engine/lifecycle-chains.ts` | source-verified |
| Season reachable | `stock_fish_pond` and `harvest_fish_pond` refuse outside the window (`OUT_OF_SEASON`), with a carry-over exception for ponds stocked in an earlier year before the start day | `pondActionInSeason` | source-verified |
| **Season gap** | `advanceAquacultureNight` does not consult the season: growth, mortality, water and disease run every Night of the year. Care/aerate/treat/repair/sell have no season check. | `advanceAquacultureNight`, `careForFishPond`, `aerateFishPond`, `treatFishPond`, `sellFish` | source-verified (FP-07) |
| Weather | Night uses daily weather: heat + dry weather depress oxygen (`100 - heat*30 - dry*20 - density*25`), `hotDry` adds 0.5 stress, drought curtails water | `pondOxygenPct`, `advanceAquacultureNight`, `pondDroughtSeverity` | source-verified |
| Water quality | Disease pressure combines per-pond illness (health, survival, oxygen) with shared-water exposure from other ponds above the alert threshold | `pondDiseasePressure` | source-verified |
| Effective | Oxygen and disease feed health and mortality; notices fire at oxygen < 60% and disease >= 50% | `advanceAquacultureNight` | source-verified |
| Observable | `POND_SEASON` notice at days 60 and 330; status publishes `inSeason`, season bounds and late-harvest mortality estimate | `advanceAquacultureNight`, `fishPondStatus` | source-verified |
| Horizon | Season 60-330 = 271 days, longer than the 120-day grow-out, so a full cycle fits | source arithmetic | source-verified |

## Trace

Weather is consequential through oxygen and water supply, and disease is a shared-water externality between ponds. The season chain is a genuine gate on the two lifecycle endpoints (stock and harvest) but not on the daily simulation: a pond stocked on day 329 keeps growing and dying through winter, and a pond can be cared for and sold in the closed season. Whether that is intended winter carry-over or an oversight is undocumented; the chain's own consequence text treats the season as the productive window.

## Findings

- **FP-07 (Medium)** - season bounds gate only stocking and harvesting; Night growth/mortality and the other pond actions ignore the season.
