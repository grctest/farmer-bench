# Stage 04 — Water quality, weather and the season chain

## Verdict

**Partially functional.** The 60–330 aquaculture chain is live in
`lifecycle-chains.ts`, published by the status/lifecycle tools and enforced in
the stock/harvest handlers; weather and water drive oxygen, drought, health and
mortality on Night. There is no `available(state)` season predicate on the tools
(F-18), no pond setback/runoff gate (F-03), and weather is read via raw
`dailyWeather` rather than the regime-aware resolver (note below).

## Evidence matrix

| Stage requirement | Public tool / action & schema | Registration & availability | Handler / engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact symbol |
|---|---|---|---|---|---|---|---|---|
| Season chain 60–330 | `get_lifecycle_duties` (read), `get_fish_pond_status` | `get_lifecycle_duties` phase `*`; status `*` | Published in `AQUACULTURE_SEASON_CHAIN`; `fishPondStatus` returns start/end | `advanceAquacultureNight` emits `POND_SEASON` on day 60/330 | — | chain duties + pond status `inSeason` | — | `src/farmbench/engine/lifecycle-chains.ts#AQUACULTURE_SEASON_CHAIN`, `#POND_SEASON_START_DAY` (60), `#POND_SEASON_END_DAY` (330) |
| Season gate on stock | `stock_fish_pond` | No availability predicate (F-18) | `pondActionInSeason` refuses `OUT_OF_SEASON` before any state change; carry-over ponds stocked in a prior year remain harvestable before day 60 | — | — | enabling `get_lifecycle_chain` | no posting | `pondActionInSeason`, `stockFishPond` |
| Season gate on harvest | `harvest_fish_pond` | No availability predicate (F-18) | `pondActionInSeason` refuses `OUT_OF_SEASON` | — | — | enabling `get_lifecycle_chain` | no lot | `pondActionInSeason`, `harvestFishPond` |
| Season gate on other actions | `manage_fish_pond`, `sell_fish`, `create_fish_harvest_work_order` | all available | **No** season gate in these handlers; sale of stored fish and care continues year-round (reasonable for sale; noted) | — | — | — | — | `sellFish`, `careForFishPond`, `createFishHarvestWorkOrder` |
| 120-day window fits in 365/season | — | — | Arithmetic: 330−60 = 270 days ≥ 120; stocking day 60 matures day 180 | — | `maturedYearIndex`/`maturedDay` stamped at 120 growth days | status: `harvestReady` at growthDays ≥120 | — | `FISH_GROWTH_DAYS=120`, `fishPondStatus` |
| Weather drives oxygen | — | — | `pondOxygenPct`: heat band `(tMax−25)/15` ×30 + dry (<1mm =20, <5mm =10) + density ×25 | `advanceAquacultureNight` | `oxygenPct` persists | `POND_OXYGEN_ALERT` below 60; status shows it | — | `pondOxygenPct`, `advanceAquacultureNight` |
| Drought drives water supply | — | — | `pondDroughtSeverity` from `dailyWeather(seed, day)`; water supply shortfall feeds health/mortality | `advanceAquacultureNight` | `waterDeliveredLToday`, `waterShortagePct` | `POND_WATER_SHORTAGE` notice | — | `pondDroughtSeverity`, `pondWaterSupplyL` |
| Water quality / fouling | — | — | No persisted water-quality/contamination field; over-ration and shortage feed `resourceStress`; disease pressure derived | — | `resourceStress` computed, not persisted | `POND_DISEASE_ALERT` / `POND_OXYGEN_ALERT` | — | `advanceAquacultureNight` |
| Caller cannot set season/water labels | handlers | ignore all such args | only state truth read | — | — | — | — | `advanceAquacultureNight`, `pondActionInSeason` |
| Swim/season chain read by availability | — | **No** `available` predicate on fish tools | Enforced in handler only | — | — | — | — | `src/farmbench/tools/registry/crop-animal-expansion.ts` |

## Trace

1. `AQUACULTURE_SEASON_CHAIN` (owner `lifecycle-chains.ts`) declares days 60–330
   with duties `site-stock`, `care`, `harvest`, `sell`. `get_lifecycle_duties`
   returns it with `catalogPublished: false`, i.e. the chain is deliberately not
   yet in the catalog.
2. `get_fish_pond_status` and `fishPondStatus` publish `seasonStartDay`,
   `seasonEndDay`, `inSeason`, `growthTargetDays`, `daysRemaining`.
3. `stockFishPond` and `harvestFishPond` call `pondActionInSeason`: in-window
   days are legal; a pond stocked in an earlier year is harvestable before day
   60; otherwise `OUT_OF_SEASON` with `get_lifecycle_chain`.
4. `advanceAquacultureNight` emits a `POND_SEASON` notice on day 60 and day 330
   and uses `dailyWeather` for heat/precipitation on every Night. A stock in
   season can mature and be harvested in 120 days; day 330 is the last legal
   harvest day for a same-year pond.
5. Weather-driven `oxygenPct` and drought-driven water shortage are persisted and
   feed the health/mortality equations on Night; alerts name the enabling tools.

## Gaps / notes

- **F-18** — the season is enforced at handler time, not through `available`;
  `stock_fish_pond`/`harvest_fish_pond` remain advertised out of season.
- **F-03** — no pond water-body setback or runoff contamination.
- **F-11** — delivered water/shortage are not projected in status/observation.
- `advanceAquacultureNight` calls `dailyWeather(seed, day)` directly rather than
  the regime-aware `weatherForStateRead`; climate-regime shifts therefore do
  not affect pond drought/oxygen. This is a consistency note (not a separate
  finding ID).
- `sell_fish`, `careForFishPond` and `create_fish_harvest_work_order` are not
  season-gated; selling harvested fish out of season is necessary, so the
  absence of a sale gate is reasonable.
- No "120-day window cannot fit" impossibility exists: 270-day season ≥ 120
  days.
