# Stage 7 — Profit

The persona's final question is whether a fixed-seed 365-day year makes the calibrated rainfall regime consequential, or whether the forecast is cosmetic. The committed evidence is unambiguous: no fixed seed is profitable, there is no rain-specific scenario/driver, and because the calibrated structure is dead code, even perfect rain-based play cannot move NAV. The weather forecast is cosmetic with respect to the calibrated regime — it forecasts the legacy generator, and no tool exposes the anchor, Markov state, or realized rain gap on which the persona would trade.

## What works

- A deterministic 365-day reference exists and is reproducible: `docs/reference/scripted-year-baseline.json` records three seeds, a 365-day horizon, `driver: scripted_farm_year`, and one harvested crop lot each; `scripts/check-reference-year.ts` recomputes opening/terminal NAVs and profit cents against a fresh dispatcher run ([[lat.md/validity-evidence#Validity evidence#Baselines]]).
- The phase clock is correct: 4 phases × 365 days = 1460 ticks (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`), and `runTick` advances it in canonical order with invariant checks ([[lat.md/simulation#Simulation core#Tick ordering]]).
- Scoring is honest about basis: `scoreFarmRun` reports both holding and forced-liquidation NAV, and the reference's `profitable:false` is published rather than hidden ([[lat.md/scoring#Scoring and benchmark#NAV and outcomes]]).

## What is broken or missing for an AI agent

- **Every fixed seed loses money.** The baseline records profitCents −5,634,594 (seed 1), −5,100,325 (seed 2), −4,928,778 (seed 3); all `profitable:false`. `README.md:3-7` and [[lat.md/validity-evidence#Validity evidence#Baselines]] state that realized yields and fixed household/rent costs still need external calibration and that no profitability floor is enforced. A rainfall strategy cannot be validated as an edge when the benchmark has no profitable control.
- **No rainfall-regime scenario or driver exists.** The lifecycle drivers are `noop_loop`, `null`, `scripted_farm_year`, `crops_only` (`src/farmbench/runner/lifecycle-drivers.ts:34-37,74-81`); there is no `rainfall_regime`, wet/dry, or crust-style scenario that publishes a score band for this persona.
- **The forecast cannot move the score's rain component.** `get_weather_forecast` returns skill-limited noise around `dailyWeather` with heuristic bands (`weather.ts:233-317,857-875`); the wet regime never activates in year 0 (`weather.ts:410,554-580`). There is no anchor-gap readout, wet/dry state, or realized-rain accumulator to act on, so rain-based decisions reduce to reading `soilWaterMm` after the fact.
- **Even wired rain would need rebalancing to matter.** The calibrated Gamma summer-convective band has mean ≈11.8 mm (`0.65 × 18.2`, `calibrated-weather.ts:143-154`) with a heavy tail, whereas the live generator tops out near 12 mm/day (≈17 mm in the unreachable wet regime). Without changing the generator, the anchor gap (154 mm) is a permanent, unchangeable constant, not a decision variable. [[lat.md/validity#Validity#Calibration and performance]]

## How to fix

- After F-01–F-07 land, add a `rainfall_regime` lifecycle driver/scenario with a fixed seed and wet/dry variants; publish its score band alongside the reference baseline and enforce a profitability floor in `scripts/check-reference-year.ts` and the V-gates.
- Add a counterfactual assertion that a calibrated-rain season beats a neutral-rain season on realized NAV/yield before claiming the persona has an edge.
- Rebalance fixed draw/rent/capital or yields using external data, and document the result in [[lat.md/validity-evidence#Validity evidence#Baselines]]; do not invent arbitrary constants to force profitability.

## Evidence

Source-verified: `docs/reference/scripted-year-baseline.json`; `lifecycle-drivers.ts:34-37,74-81`; `weather.ts:233-317,410,554-580,857-875`; `calibrated-weather.ts:143-154`; `README.md:3-7`; `clock.ts#PHASE_WINDOWS`; `calendar.ts#TICKS_PER_CROP_YEAR`. Runtime dispatcher probe unavailable (environment EIO), see folder README.
