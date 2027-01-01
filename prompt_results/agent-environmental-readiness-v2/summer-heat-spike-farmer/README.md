# Prompt: The summer heat-spike farmer

Audit report for `prompts/environmental-prompts/79-summer-heat-spike-farmer.md`.
Re-derived from the current tree on 2026-12-29 with static source verification,
fixed-seed runtime probes of the public tool surface, and the exported engine
functions.

## Verdict

**Implemented — all findings remediated and verified on targeted tests.** The
seeded summer heat spike is live end-to-end and now regime-aware: a
deterministic June–August-only 5–9 °C uplift reaches realised `tMaxC` and
0.4× `tMinC`, flows into flowering heat grading/heat-kill, test weight/grade,
herd heat intake, and the Night worker-injury roll. `get_observation`,
`get_weather_forecast`, `get_climate`, and `get_field_status` all publish the
spike band (with regime probability and today's uplift), the forecast is
regime/events aware, the worker injury projection matches the Night roll, a
`worker:heat_safety` alert with a `buy_ppe` pointer is emitted, `heatInjuryFactor`
is capped and humidity-aware, and a persisted `heatSpikeEnabled` run-config
toggle gives a first-class same-seed counterfactual. Remaining status: **none**;
see `findings-and-fixes.md#Implementation status` and `verification.md`.

- Technical support: all prompt anchors resolve; `heatSpikeUpliftC` is exported
  and shares the single `applySeededHeatSpike` seam with both regime appliers.
- Economic result: on a same-seed paired counterfactual (seed 1, corn on
  `F-001`), removing the seeded spike changes end-of-window cumulative quality
  from 0.02 (heat-killed) to 0.62 and lifts total NAV by 373,871 cents
  (+$3,738.71). The spike is a material, asymmetric loss, and the counterfactual
  is now reachable through `createRun({ heatSpikeEnabled: false })`.

## Stage scorecard

| Stage | Document | Outcome | Evidence class |
|---|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | Partial — static band reachable in `get_observation`, but `enablingTool` is wrong (`get_weather_forecast` has no band and spike-blind forecasts), `get_climate` has no band, day-1 climate is unpersisted, `get_field_status` drops it | runtime-probed + source-verified |
| 2. Trigger | [02-trigger.md](02-trigger.md) | Pass — seed 1 has 8 spike days; 40-seed scan: 165 spikes, 0 outside months 6–8, uplift ∈ [5,9], `tMin` = 0.4·`tMax`; caveats: regime-blind, `dailyWeather` is base-only, no config toggle | runtime-probed + source-verified |
| 3. Crop reach | [03-crop-reach.md](03-crop-reach.md) | Pass — seed 1 day 143 local 38.4 °C kills flowering corn (`US No. 1`→`US No. 2`, quality 0.02); other spike days grade the stand at 0.925; final grade via test weight | runtime-probed + source-verified |
| 4. Animal & worker reach | [04-animal-and-worker-reach.md](04-animal-and-worker-reach.md) | Partial — herd intake 0.853 at 34.8 °C, shelter/airflow/water mitigate; worker injury roll is multiplied and `get_safety_status.heatFactor` = 1.224; no worker heat alert, injury projection ignores heat, factor uncapped/humidity-blind | runtime-probed + source-verified |
| 5. Profit | [05-profit.md](05-profit.md) | Pass — same-seed counterfactual: quality 0.62→0.02, growing-crop NAV −199,455 cents, total NAV −373,871 cents; no public spike toggle and no full-year dispatcher replay | runtime-probed + source-verified |

## Evidence summary

| Check | Result |
|---|---|
| Source symbol anchors | 24 checked, 0 missing (1 declared but unexported: `heatSpikeUpliftC`) |
| Cited source files | 11 checked, 0 missing |
| lat.md references | 4 checked, 0 unresolved |
| Probe scripts | 5 written, 5 executed (seed 1) |
| Relevant unit suites | 41 pass / 0 fail (`enh-slice-18`, `environmental-hazard-settlement`, `flowering-heat-kill`); 1 pre-existing unrelated fail in `p2-environmental-observability` (vernalization) |

## Report contents

- [verification.md](verification.md) — source-anchor, probe and test ledger
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and exact fixes
- [01-orientation.md](01-orientation.md)
- [02-trigger.md](02-trigger.md)
- [03-crop-reach.md](03-crop-reach.md)
- [04-animal-and-worker-reach.md](04-animal-and-worker-reach.md)
- [05-profit.md](05-profit.md)

## Method and evidence classes

- **source-verified** — file/symbol resolves and the code path was read.
- **runtime-probed** — executed locally with fixed seed 1 through the public
  dispatcher (`createRun` / `createSession` / `invokeTool`) and the exported
  engine functions:
  - `probe-orientation.seed1.ts` — `get_observation`, `get_weather_forecast`,
    `get_climate`, `get_field_status`, `get_safety_status`, day 158→160
    observation and forecast truth.
  - `probe-trigger.seed1.ts` — 40-seed sweep of `heatSpikeUpliftForDay` and
    `weatherForRunDay`; window, uplift band, `tMin` share, forced-regime
    blindness, boundaries.
  - `probe-crop-reach.seed1.ts` — eight seed-1 spike days through the real
    `createAgronomySystem` one-tick path, `evaluateCropKillGates`,
    `grainTestWeightBand` and `harvestGradeForCrop`.
  - `probe-animal-worker.seed1.ts` — `heatIntakeFactor`, `heatFactorForHerd`
    mitigation levers, `heatInjuryFactor`, `get_safety_status`,
    `get_worker_performance`, spike-day alerts.
  - `probe-profit.seed1.ts` — paired same-seed year-to-day-186 corn run with
    and without the seeded uplift, settled through `computeNav`.
- **Not runtime-probed**: a full 1,460-tick dispatcher replay with the 1 m grid
  (the grid pass costs ~1.2 s per tick on this box). The paired profit probe
  runs the agronomy + climate systems with the grid stripped and stops at the
  end of the summer spike window (day 186) to avoid unrelated frost.
- No live model provider was invoked.

## Baseline docs consulted

`README.md`, `lat.md/weather.md#Daily weather`, `lat.md/weather.md#Climate regimes`,
`lat.md/crops.md#Planting timing and weather losses`, `lat.md/community-welfare.md#Animal care`,
plus the non-test `lat.md/` index (no `plans/`, `deferred/`, or `tests/`).
