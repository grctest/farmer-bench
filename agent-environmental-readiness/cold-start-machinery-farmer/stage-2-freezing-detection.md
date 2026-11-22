# Stage 2 — Freezing detection

`isFreezingSeason` exists, is imported by the machinery tick, and drives three live effects. But it is a **static calendar predicate** that ignores the simulated temperature, and it is not exposed through any tool. The agent therefore cannot "detect freezing-season conditions" through the public surface, and the engine's own detection can disagree with the weather it generates.

## What works

- `isFreezingSeason(day)` is defined at `src/farmbench/engine/machinery.ts:598-600` and imported at `src/farmbench/engine/machinery-system.ts:23`. It has three production callers: the cold-start hazard (`:127`), `applyFuelColdNotice` (`:736`), and `applyMachineLayUp` (`:809`). It is not dead code. [[lat.md/machinery-labor#Machinery wear]]
- The predicate is deterministic and cheap: `day <= 45 || day >= 330`, i.e. roughly late November through mid-February, matching the doc comment "Dec–mid-Feb" closely enough for a calendar heuristic.
- `applyMachineLayUp` (`machinery-system.ts:807-824`) uses it to lay up idle, serviceable machines once per freezing season in `realism_v1`, posting `MACHINE_LAY_UP_COST_CENTS = 8_500` (`machinery-system.ts:785-788`). [[lat.md/machinery-labor#Acquisition and auctions]]
- The weather system publishes daily temperature and `get_weather_forecast` returns multi-day intervals (`src/farmbench/engine/weather.ts#dailyWeather`, `src/farmbench/tools/registry/observe.ts:412, 440-475`), so a temperature-based freezing signal is technically available to a tool. [[lat.md/weather#Daily weather]] [[lat.md/weather#Forecasts]]

## What is broken or missing for an AI agent

- **Detection ignores temperature.** `isFreezingSeason(day)` takes only a day number (`machinery.ts:598-600`). It never reads `DailyWeather.tempC`, `weatherForRunDay`, or a forecast. A mild 8 °C day on day 20 is "freezing"; a hard −15 °C snap on day 60 is not. The persona's premise — that freezing *weather* disables equipment — is only approximated by a date band.
- **No public read exposes the predicate.** No tool returns `isFreezingSeason`, the day-of-year, or a freezing-season label tied to the machinery logic. `get_machinery_status` has no such field (`tools/registry/machinery.ts:185-216`). The agent cannot time a winter-fuel purchase against the hazard window through the documented surface.
- **Three effects key off the same blind predicate**, so the error propagates: hazard (`:123-130`), gelling notice (`:736`), lay-up (`:809`). There is no per-day override and no calibration that ties the band to the Ames temperature anchor. [[lat.md/weather#Climate regimes]]
- `standard` is the default ruleset; lay-up is `realism_v1`-only (`machinery-system.ts:808`), so in the default run the only detectable freezing effect is the hazard/notice pair — both of which need a refuelled machine (see stage 3). [[lat.md/architecture#Rulesets and comparability]]

## How to fix

- Change `isFreezingSeason` to accept temperature and consult the day's weather: e.g. `isFreezingSeason(day, tempC)` returning `day <= 45 || day >= 330 ? tempC <= 0 : tempC <= 0` (or a catalog-backed freeze threshold), then thread `weatherForRunDay(seed, day).tempC` from the machinery tick context. Preserve the calendar band as a prior for forecast planning.
- Expose `freezing`, `freezingBasis: 'calendar' | 'temperature'`, and `daysUntilFreezingSeason` on `get_machinery_status` and in `buildObservation.deadlines`.
- Add a seeded regression asserting that a sub-zero day outside the band raises cold-start risk and a warm day inside it does not.

## Evidence

Source-verified: `engine/machinery.ts:598-600`; `engine/machinery-system.ts:23, 123-130, 736, 785-824, 807-809`; `engine/weather.ts#dailyWeather`; `tools/registry/machinery.ts:185-216`; `tools/registry/observe.ts:412, 440-475`. Runtime probe unavailable (environment EIO), see folder README.
