# Audit index — the summer heat-spike farmer

**Lens:** one narrow environmental seam — a seeded summer heat spike (per-day probability, +5–9 °C on daily maximum, 40% of that on daily minimum, June–August only) reaching crops, livestock and worker safety in a fixed-seed 365-day run. Named heat-dome campaigns are explicitly *out of scope* (`prompts/environmental-prompts/79-summer-heat-spike-farmer.md`, §intro).

**Method / constraints honoured**
- Source-verified static audit of the **current** `src/` and design docs. No tests or test harnesses were run; no fixed-seed dispatcher probe was re-run; no live model provider was invoked. Runtime behaviour is therefore **not re-probed** — every claim below rests on current file/symbol evidence (function bodies, call sites, constants, registry entries).
- Design docs consulted (no `lat.md/tests/**` or `lat.md/.cache/**`): root `README.md`, `lat.md/lat.md`, and the lens-primary / supporting docs — `weather.md`, `crops.md`, `community-welfare.md`, `environmental-systems.md`, `livestock.md`, `livestock-systems.md`, `simulation.md`, `architecture.md`, `tools.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `scheduler.md`, `scoring.md`, `design-decisions.md`, `season-workflows.md`, `events-markets.md`, `crop-operations.md`, `precision-agronomy.md`, `information-programs.md`, `land-water.md`, `machinery-labor.md`, `state-model.md`, `invariants.md`, `core-primitives.md`, `catalog.md`, `providers.md`, `runner-internals.md`, `finance-night.md`. Peripheral UI/persistence/validity reference docs were not needed for this narrow lens. Primary authorities: `lat.md/weather.md#Daily weather`, `#Climate regimes`, `#Forecasts`; `lat.md/crops.md#Planting timing and weather losses`; `lat.md/community-welfare.md#Animal care`, `#Owner wellbeing`; `lat.md/environmental-systems.md#Worker safety`.
- Prior report in this folder was treated as a historical lead only; see **Resolved since prior audit** in `findings-and-fixes.md`.

**Verdict: WORKING END-TO-END, WITH OBSERVABILITY AND CALIBRATION GAPS.** The central "notice-only" suspicion is resolved: the seeded uplift reaches realised temperature, flowering heat loss, livestock intake, worker injury and NAV. The remaining gaps concern *seeing the spike before it lands*, constant duplication, uncalibrated worker heat, a missing alert, and the absence of a paired spike/no-spike counterfactual.

## Stage documents

| Stage | Question | Status | Document |
|---|---|---|---|
| 1. Orientation | Does the climate readout disclose the probability and band before the hot day? | **Partial** — static band is published; the advertised forecast tool is blind to the spike | [01-orientation.md](01-orientation.md) |
| 2. Trigger | Does the seeded draw add the published uplift only on eligible summer days? | **Works** — single draw, June–August, applied once by the regime resolver | [02-trigger.md](02-trigger.md) |
| 3. Crop reach | Does higher tMax change flowering heat loss and final grade? | **Works** — regime-aware tMax feeds `evaluateCropKillGates` and persists `floweringHotDays` | [03-crop-reach.md](03-crop-reach.md) |
| 4. Animal & worker reach | Does the spike raise heat load / safety risk with an enabling mitigation? | **Works with gaps** — intake and injury mutate; worker heat is crude and un-alerted | [04-animal-and-worker-reach.md](04-animal-and-worker-reach.md) |
| 5. Profit | Does a fixed-seed spike year settle a real loss vs a counterfactual without the spike? | **Mechanically works, not evidenced** — loss settles through NAV; no toggle or paired lens | [05-profit.md](05-profit.md) |

Ranked findings and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).

## Findings by severity

| Severity | Count | IDs |
|---|---|---|
| High | 1 | H1 |
| Medium | 6 | M1–M6 |
| Low | 4 | L1–L4 |

Top findings:
1. **H1** — `get_weather_forecast` reads pre-spike `dailyWeather`, so the tool advertised by the published spike band cannot see the spike it warns about (compounded by **M5**: two herd heat-window alerts use a placeholder `'farmbench'` seed).
2. **M1/M2** — the spike draw is regime-blind (`HEAT_SPIKE_PROBABILITY` is a constant) and the published band duplicates engine constants as literals with a wrong basis string.
3. **M3/M4** — worker heat multiplier is uncapped and humidity-blind, and no `heat_safety` alert is emitted despite a dead `heat_safety → buy_ppe` mapping.

## World model (for the persona)

- 365-day crop year, 4 phases/day, 1,460 ticks; night is settlement-only with zero interactive rounds (`lat.md/simulation.md#Phase clock`, `src/farmbench/engine/clock.ts#PHASE_WINDOWS`). Actions are exposed only through the phase-gated tool registry (`lat.md/tools.md`); handlers return replacement state committed by the dispatcher (`src/farmbench/runner/dispatcher.ts#invokeTool`).
- Run config is single-mode (`realism_v1`, 1 m cells, zones/grid on, individual livestock); difficulty changes capital/event frequency/observability, never physics or scoring (`lat.md/architecture.md#Rulesets and comparability`).
- Score is dual-basis NAV; herd value is rescaled by surviving head/health/condition and growing crops by yield potential × cumulative quality (`lat.md/scoring.md#NAV and outcomes`, `src/farmbench/engine/scoring.ts#computeNav`, `#environmentalQualityBreakdown`).
- All draws are seed/stream/day/phase/index addressed (`lat.md/design-decisions.md#Determinism first`, `src/farmbench/core/rng.ts#uniform`).
