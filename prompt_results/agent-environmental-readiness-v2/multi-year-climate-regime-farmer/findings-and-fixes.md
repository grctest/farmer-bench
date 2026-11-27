# Findings and fixes — multi-year-climate-regime farmer

Original source-verified audit of the **current** tree. Every section-4 symbol was opened and its callers/callees traced. No code or `lat.md` was modified and no live provider was invoked. Profit evidence is the committed `docs/reference/scripted-year-baseline.json`. Runtime probes were not available in this environment (no `bun` binary), so findings rest on source tracing plus committed artifacts.

## Verdict

**Partially ready** — core gap: regimes are finally live, catalog-backed and whiplash-suppressed in daily weather, but `cool` is unreachable, the named coherent-sequence helper is dead, no outlook/control tool exists, and no climate counterfactual proves profit on seed 1.

## Severity summary

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 2 | F-01, F-02 |
| Medium-High | 3 | F-03, F-04, F-05 |
| Medium | 2 | F-06, F-07 |
| Low | 1 | F-08 |

## Findings

### F-01 — High — `cool` regime is catalog-backed but unreachable
- **Evidence:** `src/farmbench/catalog/data/climate/regimes.json` sets `climate-cool.annual_probability = 0`; `src/farmbench/engine/weather.ts#climateRegimeForYear:726-733` walks cumulative probabilities, so cool is never selected. `variable` is also 0 and is mapped to neutral at `:730`. Effective probabilities: neutral 0.70, drought 0.12, wet 0.10, heat 0.08.
- **Why it blocks:** the persona's wet/dry/heat/cool tree silently loses the cool branch at every seed; cool-aware planning (Stage 6) can never be exercised.
- **Fix:** give `climate-cool` a non-zero probability with sourced multipliers; add a coverage assertion in `src/farmbench/catalog/climate.ts#parseClimateCatalog:16-36` requiring all kinds present and probabilities summing to 1.

### F-02 — High — no climate counterfactual or profitability proof; seed 1 loses
- **Evidence:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#ENVIRONMENTAL_LENSES:6-12` omits climate; `src/farmbench/runner/lifecycle-drivers.ts#DRIVER_BANDS:360-400` has no climate driver; `docs/reference/scripted-year-baseline.json:16-23` seed 1 `profitCents: -470673`, `profitable: false`; the 12 `mechanicScenarios` contain no climate entry.
- **Why it blocks:** even with live regime physics there is no seeded A/B showing a regime-aware plan moves cash/NAV, and the mandated fixed seed ends in a loss.
- **Fix:** add a `climate_regime_year` lifecycle driver + provisional band, a `mechanicScenarios` entry with a profitability floor, and a careful-vs-control plan transform; rebalance seed 1 if a win is required.

### F-03 — Medium-High — no forward outlook and no regime-control/planning tool
- **Evidence:** `src/farmbench/tools/registry/advanced-systems.ts#climateTool:1667-1698` returns only active regime/history/definition; `climateRegimeSequence` (`weather.ts:759`) is never called by it. No `set_climate`/`plan_climate` entry exists in `advancedSystemsToolEntries` (`:1667-1773`). `src/farmbench/tools/input-schema-fallbacks.ts` has no `regime`/`outlook` keys (only microclimate numerics at `:100-111`, `:554-557`).
- **Why it blocks:** the agent sees the current label but cannot plan against the multi-year sequence or express a regime-related action.
- **Fix:** add `outlook` to `get_climate` and a `plan_climate_strategy` read/write planning tool; add `regimeKind`/`outlookYears` keys to the fallback schemas; emit `climateAlerts()` with an enabling tool.

### F-04 — Medium-High — `growingSeasonShiftDays` stored but inert
- **Evidence:** `src/farmbench/engine/weather.ts#CLIMATE_REGIME_SHAPE:781-829`, `#climateRegimeStateForYear:850,881`, `#applyClimateRegimeState:1406` carry the field, but grep finds no physics consumer in `phenology.ts` or `timing-curves.ts`.
- **Why it blocks:** "shifting the season baseline" is reduced to a temperature/precip offset; a cool/heat plan that changes season length has no effect.
- **Fix:** apply the shift in `src/farmbench/engine/phenology.ts#gddForDay` and `src/farmbench/engine/timing-curves.ts` planting windows; echo the shifted window in `get_field_status`.

### F-05 — Medium-High — duplicate catalog-blind climate resolution
- **Evidence:** `src/farmbench/engine/agronomy.ts#createAgronomySystem:577-581` re-calls `advanceClimateState(state.climate, clock, seed)` without the catalog, while `createClimateSystem` (`weather.ts:944-979`) resolves with `catalogSystemOptions`' catalog (`systems.ts:161`).
- **Why it blocks:** two resolution seams can diverge on a regime boundary; the agronomy copy cannot see catalog weights.
- **Fix:** remove the agronomy call and read settled `state.climate`, or pass `options.climateCatalog`.

### F-06 — Medium — named coherence helpers are dead code
- **Evidence:** `src/farmbench/engine/weather.ts#climateRegimeSequence:759-779` (and thus `src/farmbench/engine/calibrated-weather.ts#coherentRegimeSequence:111-127`) has no production caller. Whiplash is instead enforced live by `isWhiplashSequence` in `advanceClimateState:912-924`.
- **Why it blocks:** a reader/tests targeting the documented helper would find no live behavior; the helper can drift from the live rule.
- **Fix:** wire `climateRegimeSequence` into the outlook (F-03) or deprecate it and assert `isWhiplashSequence` directly.

### F-07 — Medium — stale regime perception text and public helper
- **Evidence:** `advanced-systems.ts:1676` says year 0 returns an empty regime though `weather.ts:712-714,890-934` now populate it; `weather.ts#weatherYear:1265-1271` calls `dailyWeather` directly (regime-blind) and is exported at `src/farmbench/public/engine.ts:906`.
- **Why it blocks:** an agent (or external planner) may discount a real regime as null.
- **Fix:** update the description; make `weatherYear` delegate to `weatherForRunDay` or deprecate it from the barrel.

### F-08 — Low — regime provenance not surfaced
- **Evidence:** all `regimes.json` entries are `provenance: { source: "estimate", confidence: "low" }`; `get_climate` returns the raw definition but no explicit confidence band.
- **Why it blocks:** the agent cannot discount provisional regimes when planning.
- **Fix:** echo `definition.provenance.confidence` in `get_climate` and `climateView`.

## Resolved since the prior audit

- **Year-0 neutral / inert regime (old F-01):** fixed — `advanceClimateState` now seeds a real regime in year 0 (`weather.ts:890-934`) and `createClimateSystem` runs first (`systems.ts:161`).
- **Catalog withheld from `standard` (old F-02):** fixed — `catalogSystemOptions` passes `climateCatalog` in both rulesets (`systems.ts:84-86,97-99`).
- **Dead whiplash/Markov/Gamma curves (old F-03):** fixed in live path — `isWhiplashSequence` (`weather.ts:912`), `wetProbability`/`WET_DRY_MARKOV` (`weather.ts:228-260`), `gammaPrecipMm` (`weather.ts:348-353`). Only the named `coherentRegimeSequence` wrapper remains unwired (F-06).
- **Incomplete catalog (old F-04):** partially fixed — `climate-cool` and `climate-variable` were added, but cool has probability 0 (F-01).
- **Divergent weather paths (old F-05):** fixed — `weatherForRunDay` is the single fold (`weather.ts:1465-1502`); solar/wind now applied via `REGIME_SOLAR_WIND` (`:1504-1517`). Duplicate agronomy call remains (F-05 here).
- **Climate-blind observation (old F-06):** fixed — `climateView` in `observe-views.ts:1053` and `observe.ts:933,1323`. No outlook/alerts yet (F-03).
- **No fixed seed profitable (old F-08):** partially fixed — seeds 2–3 profitable, seed 1 still loses; no climate driver (F-02 here).

## Recommended fix order

1. **F-01** (non-zero cool + probability-coverage validation) — restores the full persona tree.
2. **F-03** (outlook + planning tool + schema keys + alerts) — turns perception into a decision surface.
3. **F-02** (climate counterfactual driver/band + seed-1 economics) — proves consequence and profit.
4. **F-04** (`growingSeasonShiftDays` in phenology) — completes the baseline-shift mechanic.
5. **F-05** (single climate resolution) — removes drift risk.
6. **F-06 / F-07 / F-08** (dead helper, stale text, provenance) — cleanup and honesty.
