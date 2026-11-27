# Stage 7 — Profit (field-microclimate farmer)

**Stage question:** does a fixed-seed 365-day year make per-field microclimate consequential so identical regional weather yields different field results, or is it cosmetic?

Verdict: **Cosmetic in shipped runs.** The consequence plumbing exists, but without any populated profile no field-level difference reaches cash/NAV.

## What works

- The full consequence chain is wired in principle: profile → `weatherForField` → field soil/GDD/quality → `yieldPotential × cumulativeQuality` → grade/moisture discount → lots → `sell_spot` → `cash` → `computeNav` (`src/farmbench/engine/scoring.ts#computeNav`; `lat.md/scoring#NAV and outcomes`).
- NAV includes environment-quality adjustments (`lat.md/environmental-systems#Environmental readiness integration`) and published seeds 2–3 are profitable (`docs/reference/scripted-year-baseline.json:25-44`).
- Standard ruleset keeps whole-field behavior but still supports per-field weather via `fieldWeather`, so the mechanic does not require `realism_v1` (unlike cell grids).

## What is broken / missing

1. **No populated profile = no consequence (Critical).** Stages 1–6 show every field gets neutral elevation/pocket/drydown and a floored hail multiplier; therefore two fields under the same regional weather produce the same yield/moisture and the same NAV contribution. The persona's entire edge is inert.
2. **No microclimate counterfactual (High).** `ENVIRONMENTAL_LENSES` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:6-12`) and the reference artifact's `mechanicScenarios` contain no microclimate arm; nothing proves careful-vs-neglect per-field management moves NAV.
3. **Seed 1 reference year loses (High).** `scripted-year-baseline.json:16-23` seed 1 is −470,673 cents.

## How to fix

- Populate distinct per-field profiles in the opening scenario (Stage 1) and repair hail/drydown (Stages 4–5); then add a two-field seeded counterfactual asserting different terminal NAV for careful vs. naive field sequencing.
- Add a `microclimate_year` lifecycle driver/band and a `mechanicScenarios` entry with a profitability floor.
- Rebalance seed 1 if the mandated fixed seed must demonstrate a win.

Cross-refs: [[lat.md/scoring#NAV and outcomes]], [[lat.md/spatial-realism]], [[lat.md/weather#Field weather]].
