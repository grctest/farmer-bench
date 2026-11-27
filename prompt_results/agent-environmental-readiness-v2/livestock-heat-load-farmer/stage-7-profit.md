# Stage 7 — Profit

**Verdict: Partially ready.** Fixed-seed profitability now exists on two of three published seeds, and heat mechanics settle real cash/NAV channels, but no counterfactual isolates heat mitigation and seed 1 stays unprofitable.

## What works

- Settlement reaches cash and NAV: heat cuts `productUnitsPerHead`/gain (`livestock-tick.ts:962-1039`), which feeds milk/livestock sales and herd value; dual-basis NAV is computed in `src/farmbench/engine/scoring.ts#scoreFarmRun` (`lat.md/scoring#NAV and outcomes`).
- Published reference year: `docs/reference/scripted-year-baseline.json:14-45` now records profitCents −470,673 (seed 1), +883,993 (seed 2), +1,511,275 (seed 3) with `profitable:false/true/true` verified against recomputed profit (`README.md:3-7`). This resolves the prior “no profitable seed” finding for seeds 2–3.
- A counterfactual harness exists in `src/farmbench/runner/lifecycle-drivers-environmental.ts#environmentalLensCounterfactual` (`:98-124`) and paired scenarios `environmental_steward`/`environmental_neglect` (`runner/lifecycle-drivers.ts:186-198`, `runner/scenario-library.ts:153-164`).

## What is broken / missing for an agent

- `ENVIRONMENTAL_LENSES` (`lifecycle-drivers-environmental.ts:6-12`) covers only `structure_condition`, `soil_fertility`, `compaction_stone`, `standing`, `honey_grade` — **no heat-load lens**. `heat_dome_response` (`lifecycle-drivers.ts:207-212,694-698`) only doubles `shockFrequencyMultiplier`; it does not arm shelter/cooling or compare a mitigated arm against a control.
- `src/farmbench/engine/scoring.ts:392-393` sums `herd.valueCents` directly; the live tick never rescales that value when heat mortality reduces `head`. Avoided heat deaths therefore do not lift the livestock NAV bucket (only future lost product revenue is visible).
- On seed 1 the scripted year still loses money, so a heat-resilient driver cannot claim a profitable fixed-seed season.

## How to fix

1. Add a `heat_load` lens to `ENVIRONMENTAL_LENSES` with careful = barn/shelter + cool breeding days vs control = open, assert `carefulNavCents > controlNavCents`, and publish a DRIVER_BAND.
2. Scale `herd.valueCents` by `head / priorHead` in `updateLivestock` (or reprice the livestock NAV bucket as `valueCentsPerHead * head`) with a monotone-value invariant.
3. Keep seed 1 unprofitable if intentional, but publish a profitable heat-response arm or document the floor.

## Citations

`lat.md/scoring#NAV and outcomes`; `lat.md/validity-evidence#Baselines`; `lat.md/agent-readiness#Environmental-effect prompts`; `src/farmbench/engine/scoring.ts:392-393,1201-1212`; `src/farmbench/runner/lifecycle-drivers-environmental.ts:6-12,98-124`; `src/farmbench/runner/lifecycle-drivers.ts:186-212,694-698`; `docs/reference/scripted-year-baseline.json:14-45`; `README.md:3-7`.
