# Stage 7 — Profit

**Design intent.** The prompt asks whether a fixed-seed 365-day year makes the calibrated rainfall regime consequential, or whether the forecast is cosmetic. `lat.md/scoring.md#NAV and outcomes` defines the score basis.

**Exposed / reachable / functional**

- Rain reaches profit through soil water → yield → graded lots → cash and NAV (`agronomy.ts:1138-1233`; `lat.md/crops.md#Yield and harvest`). The regime also shifts temperature/solar and therefore GDD and quality (`weather.ts:982-1064`).
- A fixed seed is reproducible (`lat.md/design-decisions.md#Determinism first`, `src/farmbench/core/rng.ts#RNG_STREAMS`), and seeds 2/3 of the scripted reference year are profitable (`docs/reference/scripted-year-baseline.json:26-42`).

**Broken / missing for an AI agent**

- The prompt's example seed 1 is unprofitable (`docs/reference/scripted-year-baseline.json:16-21`, `-470673` cents), and the scripted driver makes no regime-based scheduling decision; no committed year demonstrates a profitable rainfall-regime strategy.
- `ENVIRONMENTAL_LENSES` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:6-12`) has no precipitation-regime lens, so the paired steward/neglect drivers do not price a regime advantage.
- The forecast is genuinely informational only; there is no scoring credit for forecast skill beyond `get_forecast_calibration` (observed in the tool inventory), so an agent that reads it perfectly gets no direct reward.

**Fix.** Add a `rainfall_regime` counterfactual (same seed, regime-on vs baseline-neutral weather) with published NAV delta on a profitable seed, and credit forecast calibration in an agent-facing score line.
