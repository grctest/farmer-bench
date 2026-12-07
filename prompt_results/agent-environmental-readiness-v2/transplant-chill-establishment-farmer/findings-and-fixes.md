# Findings and fixes — transplant-chill establishment farmer

Counts: Critical 0, High 0, Medium 1, Low 2.

## FB-TC-01 [Medium] — `transplantWeatherFactor` is coarse and regime-blind

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/transplants.ts:342-351`.
- **Why:** Night minimum is mapped to only three outcomes (`<=0 C → 0.9`,
  `<=5 C → 0.95`, else `1`), so a hard freeze and a light chill are nearly the
  same, and the response is flat above 5 C. It also calls
  `weatherForRunDay({seed, day, yearIndex})` without the run's climate regime,
  unlike the agronomy path (`agronomy.ts:1220-1225`), so under any non-default
  regime the transplant chill is priced from the wrong weather.
- **Exact fix:** Pass the resolved climate regime (and `growingSeasonShiftDays`)
  into `transplantWeatherFactor`, and replace the bands with a continuous curve,
  e.g. `clamp(1 - Math.max(0, 5 - tMinC) * 0.03, 0.7, 1)`. Thread the regime from
  `useTransplantBatch`'s caller in `crop-animal-expansion.ts`.
- **Positive regression:** `tMinC = -4` under a cold regime → notably lower
  factor than `tMinC = 4`, and lower than the same day under the default regime.
- **Negative regression:** `tMinC = 10` → exactly 1 under every regime.

## FB-TC-02 [Low] — Observation exposes only counts and health, not the chill factor

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/transplants.ts:474-527`,
  `:390-395`.
- **Why:** The agent is told a batch is ready but not the night temperature or
  the factor that hand-off will apply, so the chill cost is unpredictable from
  the readout.
- **Exact fix:** Include `weatherFactor` and the resolved `tMinC` in the batch
  readout returned to the agent before hand-off.
- **Positive regression:** cold night → readout shows factor < 1.
- **Negative regression:** warm night → readout shows factor 1.

## FB-TC-03 [Low] — No fixed-seed cold-vs-warm counterfactual

- **Evidence class:** source-verified (absence); economics not re-probed.
- **File/symbol:** repo-wide; value via `src/farmbench/engine/scoring.ts#computeNav`.
- **Why:** The yield/cash loss claim cannot be checked without paired seeded
  seasons, which were not authorized.
- **Exact fix:** Add a scripted pair (same seed, hand-off on a cold vs a warm
  night) reporting population, yield and NAV delta.
- **Positive regression:** cold hand-off run NAV < warm run NAV.
- **Negative regression:** identical weather → identical results.
