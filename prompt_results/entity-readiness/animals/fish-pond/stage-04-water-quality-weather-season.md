# Stage 4 — Water quality, weather and the season chain

**Stage verdict: Partially functional.** `AQUACULTURE_SEASON_CHAIN` is real, read by the Night path, and its 270-day window comfortably contains the 120-day grow-out; but it only emits two notices and gates nothing, and daily weather/drought is approximated by an isolated random draw.

## Evidence matrix

| Gate | Status | Evidence | Source symbol |
|---|---|---|---|
| Exposed | Pass (chain readable) | `get_lifecycle_chain` publishes the aquaculture chain and marks it `catalogPublished:false` | `w3-read-tools.ts:563-594` |
| Reachable | Pass | Night path imports the chain constants; no tool availability predicate consults the season window | `animal-enterprises.ts:13-17`; `registry.ts:498-517` |
| Executed | Partial | Chain constants are read only in a day-equality notice; no stock/feed/harvest/sale action is gated | `animal-enterprises.ts:347-355` |
| Effective | Fail | Stock, care, harvest and `sellFish` contain no season check; actions outside 60–330 are not refused or degraded | `animal-enterprises.ts:415-807` |
| Observable & recoverable | Partial | One `POND_SEASON` notice on exactly days 60 and 330; bounds are not in `fishPondStatus` or pond alerts | `:347-355`, `:254-272`; `observe-alerts.ts:1125-1146` |
| Settled & durable | Pass (geometry) / Fail (gating) | Season bounds persist in the source constant set; no settlement reads them | `lifecycle-chains.ts:318-357` |
| Repeatable & economical | Pass (horizon) / Fail (risk) | Window 60→330 (270 days) contains 120-day growth; weather/drought never changes survival | `lifecycle-chains.ts:321-322`; `animal-enterprises.ts:365-378` |

## Full trace

- **Public tool / exact schema.** `get_lifecycle_chain` publishes `seasonStartDay`/`seasonEndDay`, duties and enabling tool names (`w3-read-tools.ts:563-594`); fish mutation tools have generated schemas with no `day` argument. Pre-build water/siting readouts absent (stage 2).
- **Registration / availability predicate.** Season constants are engine data, not tools. `availableToolsForState` (`registry.ts:498-517`) does not consult `POND_SEASON_START_DAY`/`END_DAY`, so fish actions are offered in every phase/state.
- **Handler.** `advanceAquacultureNight` (`:319-412`) imports `AQUACULTURE_SEASON_CHAIN`, `POND_SEASON_START_DAY=60`, `POND_SEASON_END_DAY=330` from `lifecycle-chains.ts:318-357`. The only use is `clock.day === 60 || clock.day === 330` → `addNotice('POND_SEASON', ...)` (`:347-355`).
- **Engine mutation.** Daily health drift `+3` when cared within 3 days else `-2`, clamped 30–100 (`:369-372`). Stress = `(100-health)/100 + (weatherDraw < 0.2 ? 0.5 : 0)` (`:373`), where `weatherDraw = uniform(seed,'weather',clock.day, coordinate, 0)` (`:365`) with `coordinate = rngPhaseCoordinate(yearIndex,'night','pond',pond.id)` — a pond-specific draw, **not** `weather.ts#dailyWeather` temperature, precipitation or drought state. Mortality = `0.005*(1+stress)` (`:374`). Growth increments only when health ≥ 50 (`:379-382`).
- **Scheduler / Night caller.** `systems.ts#createAquacultureSystem:114-124` in the unconditional standard system set (`systems.ts:146`, `tick.ts:34`); season notice is therefore emitted at Night only.
- **Persisted state + invariants.** `growthDays`, `healthPct`, `survivalPct`, `waterLPerAcreToday` persist on `FishPondState` (`:157-162`); `assertExpansionState` checks acres/fingerlings only (`invariants-extra.ts:164-178`). No invariant bounds health/survival to 0–100 or growth to ≤120; the night path clamps them.
- **Observation / alert.** `POND_SEASON`, `POND_HARVEST_READY`, `POND_HEALTH_ALERT`, `POND_CARE_DUE` notices (`:347-355,392-405`); `get_lifecycle_chain` is the only way to learn the 60/330 bounds. `fishPondStatus` publishes `daysRemaining` but not the 120-day target or season boundaries.
- **Ledger / NAV settlement.** No season-dependent posting; weather/drought has no price or loss transmission for fish. `fishProvisionalPrice()` is catalog-backed 180¢/lb regardless of season (`catalog/provisional.ts:836-844`).
- **Exact source symbols / evidence class.** `source-verified`: `lifecycle-chains.ts# AQUACULTURE_SEASON_CHAIN:318-353`, `#POND_SEASON_START_DAY:356`, `#POND_SEASON_END_DAY:357`; `animal-enterprises.ts:13-17,347-382`; `core/rng.ts#uniform:97-105`, `#rngPhaseCoordinate:108-121`; `w3-read-tools.ts:563-594`. `committed-artifact`: `lat.md/season-workflows.md`, `lat.md/weather.md`. `runtime-probed: none`.

## Horizon arithmetic (source-derived)

Stock at the season open day 60 → `FISH_GROWTH_DAYS=120` reaches maturity at day 180 → season closes at day 330. `180 ≤ 330 ≤ 365`, so the grow-out **fits** without impossibility; a second 120-day cycle (day 330→450) would exceed the 365-day horizon, which is consistent with the prompt's one-year frame. The defect is gating, not fit.

## Stage-specific findings

- **FP-06 (High)** — season bounds are advisory-only; gate stock/care/harvest/sale and publish boundaries in observation.
- **FP-11 (Medium)** — use real daily weather/drought state instead of an isolated `weather`-stream draw, and publish siting/water before build.
