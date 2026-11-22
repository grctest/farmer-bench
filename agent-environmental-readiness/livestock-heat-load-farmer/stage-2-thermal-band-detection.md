# Stage 2 — Thermal band detection

Thermal band detection is live: the tick derives bands from the same seeded weather source the agent can forecast, and the intake/health bands are reachable in summer. The mortality band, however, is calibrated above any tMax the canonical one-year standard run can produce, so heat stress costs condition and intake but never lives. There is no band readout in the observation, so the agent must infer the threshold from a forecast number.

## What works

- `thermalBandsForDay` (`src/farmbench/engine/livestock-ration.ts:787-813`) computes `thermalMortality = 0.02/365` at tMax ≥ 35 °C and `thermalHealthPenalty += 1` (or `+0.5` at tMax ≥ 32 °C), with cold legs at tMin ≤ −15/−20 °C. It is imported by the live tick (`src/farmbench/engine/livestock-tick.ts:75`) and called at `:156`. [[lat.md/livestock-systems#Nutrition and growth]]
- `heatIntakeFactor` (`livestock-ration.ts:723-727`) is a documented curve: 1 below 32 °C, 0.95 at 32 °C, 0.7 at 38 °C, and it **is** consumed in production — `herdDiscipline` calls it at `src/farmbench/engine/livestock-husbandry.ts:332` (stage 3).
- `heatFertilityFactor` (`livestock-ration.ts:712-716`) thresholds at 27 °C → 38 °C (1 → 0.5), so the *threshold* is reachable in summer even though the call path is not (stage 5).
- Daily weather is deterministic and legible: `dailyWeather` (`src/farmbench/engine/weather.ts:103-148`) publishes `tMaxC` from `MONTHLY_NORMALS` (`:72-88`, peak 30 °C in July) plus a persistent offset and ±1 °C noise; `weatherForRunDay` (`:956-970`) is the single source used by both the tick and the forecast tool. [[lat.md/weather#Daily weather]]

## What is broken or missing for an AI agent

- **The ≥35 °C mortality band cannot fire in a one-year standard run.** `climateRegimeForYear` hard-returns `neutral` for `yearIndex === 0` (`weather.ts:410`), and `state.climate` is absent on the canonical opening ([[lat.md/weather#Climate regimes]]; `advanceClimateState`, `weather.ts:554-579`). So the `heat` regime's +4 °C (`applyClimateRegime`, `weather.ts:630-635`) is never applied. The largest possible year-0 tMax is July's 30 °C + persistent offset ≤3.626 °C (`persistentTemperatureOffset`, `weather.ts:878-900`, weights 1/0.65/0.4225/0.274625 over √1.6764) + daily noise <1 °C ≈ **34.6 °C**. `thermalMortality` therefore stays 0 and stage 6/7 never see a heat death.
- **The two published weather paths disagree.** `applyClimateRegimeState` uses `temperatureDeltaC` × severity (heat = +2.5 × 0.6–1.0, `weather.ts:479-485,923-945`) while the no-regime fallback `applyClimateRegime` adds a flat +4 °C (`:630-635`). A persisted heat regime (multi-year run) is milder than a non-persisted one, which is the opposite of what the shape table implies.
- **No band is surfaced.** Neither `buildObservation` nor `get_herd_status` exposes the computed band, so an agent cannot tell whether tMax has crossed 32 °C except by reading a forecast interval and doing the threshold math itself; there is no `enablingTool` or alert at the crossing (F-02).

## How to fix

- Recalibrate the heat legs to the shipped weather range: move mortality to ~32–33 °C (or lower the summer normals / raise the heat-regime delta) so a fixed-seed year actually exercises `thermalMortality`; add a seeded assertion that ≥1 day per year crosses the mortality threshold.
- Make `applyClimateRegime` and `applyClimateRegimeState` share one delta/severity rule so a persisted heat regime is not weaker than a non-persisted one.
- Publish `thermalBand` and `tMaxC` on `HerdObservation`/`get_herd_status`, and emit a threshold-crossing alert with `enablingTool: 'manage_livestock'` before the intake cut lands (F-02).

## Evidence

Source-verified: `livestock-ration.ts:712-716,723-727,787-813`; `livestock-tick.ts:75,156`; `livestock-husbandry.ts:332`; `weather.ts:72-88,103-148,410,479-485,554-579,630-635,878-900,923-945,956-970`. Runtime tMax histogram probe attempted but blocked by injected `EIO reading weather.ts`; ceiling above is derived analytically from the shipped generator. See folder README.
