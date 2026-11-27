# Stage 7 — Profit (nuisance-complaint farmer)

## Design intent

`lat.md/scoring.md#NAV and outcomes` and `lat.md/validity.md#Exploits, metamorphic, and counterfactual` require a fixed-seed year to reward neighbourliness and punish complaints, with published counterfactual evidence.

## Exposed / reachable / functional — fully ready

- Standing has a direct scored consequence: `environmentalQualityBreakdown` adds `(standing - 50) × 400¢` per neighbour to book NAV (`src/farmbench/engine/scoring.ts:222-224,329-338,438`), so a complaint-heavy season mechanically lowers terminal NAV relative to a neighbourly season on the same seed.
- A priced `standing` NAV counterfactual is published: `ENVIRONMENTAL_LENSES` includes `standing` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:6-12`), and `environmentalLensCounterfactual` (`:98-115`) asserts the careful arm (standing 100) scores strictly above control (standing 0). This is exactly the scenario's profitability lens, backed by `computeNav`.
- A dedicated scenario/driver exists: `nuisance-complaint-year` with seed `scenario-nuisance-complaint`, `driverId:'nuisance_complaint'`, 365 days (`runner/scenario-library.ts:184-191`), and `nuisance_complaint` in `LIFECYCLE_DRIVERS` (`runner/lifecycle-drivers.ts:81-228`, setup at `:699`, execution `:811`).
- The canonical seeded 365-day path and dual-basis scoring exist; reference baseline: seed 1 profit `-470,673`, seeds 2/3 positive. The old blanket "no profitable seed" finding is outdated (seed 1 remains unprofitable by design per README/CHANGELOG).

## Broken / missing for an AI agent

- No blocking gap for the lens. The counterfactual is an opening-state mark (standing 100 vs 0) rather than a full season replay of complaint-generation/mitigation actions, so it proves the score sensitivity of standing but not that a *response strategy* beats neglect through the nightly complaint stream. Medium.
- The reference year's seed-1 loss is not caused by complaints, so a neighbourly agent still needs the broader scripted strategy to be profitable.

## How to fix

Add a paired seed-locked driver counterfactual (careful/no-complaint vs complaint-heavy/neglect arms) that runs the nightly complaint generator and `respond_to_complaint`, asserting lower terminal NAV in the heavy arm, alongside the existing opening-state `standing` lens.
