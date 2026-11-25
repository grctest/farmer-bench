# Stage 7 — Profit (multi-year-climate-regime farmer)

**Stage question:** does a fixed-seed 365-day year make the regime baseline consequential, or is it a cosmetic label?

Verdict: **Partially consequential.** For seeds 2–3 the published year is profitable and the regime shifts weather/yield; for the persona's seed 1 the year loses money, and there is no climate-specific counterfactual proving the regime moved NAV.

## What works

- Consequence path exists end-to-end: regime → `weatherForRunDay` → agronomy soil/GDD/quality → `yieldPotential × cumulativeQuality` → harvest lots → `sell_spot` → cash/NAV (`src/farmbench/engine/scoring.ts#scoreFarmRun`, `#computeNav`; `lat.md/scoring#NAV and outcomes`). Environmental quality is priced into NAV (`lat.md/environmental-systems#Environmental readiness integration`).
- The published baseline is honest about profitability: `docs/reference/scripted-year-baseline.json` seeds 1/2/3 show `profitCents` −470,673 / +883,993 / +1,511,275 and `profitable` flags checked against recomputed profit (`README.md:3-5`).
- `bun run reference:year` can regenerate; `README.md:45` documents `--years 2` for multi-year runs.

## What is broken / missing

1. **Seed 1 is unprofitable (High).** The persona's example `--seed 1` ends at −$4.7k (`scripted-year-baseline.json:16-23`). A regime-aware edge cannot demonstrate a winning year on the mandated seed, even though regime physics are live.
2. **No climate counterfactual / band (High).** `ENVIRONMENTAL_LENSES` in `src/farmbench/runner/lifecycle-drivers-environmental.ts:6-12` covers structure, soil, compaction, standing and honey only; there is no climate-regime lens, no climate lifecycle driver in `src/farmbench/runner/lifecycle-drivers.ts#DRIVER_BANDS` (`:360-400`), and no `mechanicScenarios` entry for climate in the reference artifact. So nothing proves a regime-aware plan moves NAV versus a control.
3. **Regime severity/duration still provisional (Medium).** All catalog regimes are `estimate`/`low` confidence and the zero-probability cool branch means one plan dimension is never tested.

## How to fix

- Add a `climate_regime_year` lifecycle driver (careful = regime-aware crop/date plan vs. control = naive plan) with a published provisional NAV band, mirroring `compound_disaster_year` (`lifecycle-drivers.ts#DRIVER_BANDS:372-376`).
- Seed the regime-aware plan in `lifecycle-drivers.ts#environmentalEventDriverState` (or a sibling transform) and add a `mechanicScenarios` entry to the reference artifact with a profitability floor.
- Rebalance the opening economics for a modest seed-1 profit if the persona's fixed seed must demonstrate a win, preserving the honesty check in `reference:check`.

Cross-refs: [[lat.md/scoring#NAV and outcomes]], [[lat.md/environmental-systems#Environmental readiness integration]], [[lat.md/weather#Climate regimes]].
