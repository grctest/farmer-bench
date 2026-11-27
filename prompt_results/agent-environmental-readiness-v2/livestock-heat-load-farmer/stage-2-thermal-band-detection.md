# Stage 2 — Thermal band detection

**Verdict: Fully ready.** `thermalBandsForDay` is called in the live tick with real seeded weather, and both the health band (≥32 °C) and mortality band (≥35 °C) are reachable in a one-year standard run.

## What works

- `src/farmbench/engine/livestock-ration.ts#thermalBandsForDay` (`livestock-ration.ts:791-817`) derives `thermalMortality`, `thermalHealthPenalty`, `tMaxC`, `tMinC` from a required weather thunk; ≥35 °C adds `0.02/365` mortality plus 1 health penalty, ≥32 °C adds 0.5 health penalty.
- The only production caller passes the tick’s regime-aware weather: `thermalBandsForDay(() => runWx)` at `livestock-tick.ts:172`, where `runWx = weatherForRunDay({ seed, climate: state.climate, yearIndex, day })` (`livestock.ts:355-360`).
- Threshold reachability is now real: `weatherForRunDay` applies a catalog-backed year regime for year zero (`weather.ts:716-740,1465-1502`), and the persisted-regime branch adds heat spikes of +5…+9 °C in summer (`weather.ts:1401-1454`). A fixed-seed probe found days ≥35 °C on seeds 1 (7 days, max 41.0), 2 (4 days, max 39.8) and 3 (3 days, max 38.2) — so `thermalMortality` is no longer permanently zero.
- Companion heat-danger signal: `heatStressIndex`/`stressIsDangerous(thi,'heat')` with `HEAT_DANGER_THI = 80` (`livestock-depth.ts:255-283`) is exposed in observation; the same probe found 43–78 heat-danger days per seed.

## What is broken / missing for an agent

- Nothing blocks the mechanic itself. The two regime appliers still use different rules (`applyClimateRegime` flat +4 °C for `heat` at `weather.ts:1011-1014` vs `applyClimateRegimeState` delta×severity plus heat spikes), so a multi-year persisted heat regime can be *milder* than the non-persisted branch. This is a consistency/calibration concern, not an agentic blocker for a one-year lens.
- The threshold crossing is not emitted as a structured notice or alert before settlement (see stage 6).

## How to fix

- Unify the two appliers on one `temperatureDeltaC × severity` rule with a shared heat-spike path and a seeded assertion that ≥1 mortality-band day occurs in a 365-day year.

## Citations

`lat.md/weather#Daily weather` and `#Climate regimes`; `lat.md/livestock-systems#Nutrition and growth`; `src/farmbench/engine/livestock-ration.ts:791-817`; `src/farmbench/engine/livestock-tick.ts:172-204`; `src/farmbench/engine/weather.ts:716-740,983-1014,1401-1502`; `src/farmbench/engine/livestock-depth.ts:255-283`.
