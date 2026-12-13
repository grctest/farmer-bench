# Stage 7 - Profit

Question: does a fixed-seed 365-day year make extremes consequential and repair worthwhile, or are panels invulnerable?

Evidence class: source-verified plus committed artifact. Runtime: not re-probed.

## What works

- **A damaging year is a real scenario.** `compound_disaster_year` arms a hail/wind/replant campaign at opening (`src/farmbench/runner/lifecycle-drivers.ts:843-845`) and runs 365 days (`src/farmbench/runner/scenario-library.ts:176-181`), alongside `environmental_steward`/`environmental_neglect` paired arms (`:160-175`).
- **Damage is consequential in principle:** structure condition and resale fall, NAV carries the write-down, and energy settlement derates kWh by condition (`src/farmbench/engine/scoring.ts:463-481`; `src/farmbench/engine/diversified-enterprises.ts:899-906`).
- **Repair is a priced decision** with a 25-point cap per call and resale-proportional cost (`src/farmbench/tools/registry/machinery-repair.ts:500-655`).

## What is broken or missing

1. **The persona counterfactual is a power-availability proxy, not structure damage.** `powerLens('weather-damage-to-panels-farmer', 'power availabilityFactor', 1, 0.55, ['intact', 'damaged'])` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:1013-1019`): `powerLens` (`:609-646`) sets `power.availabilityFactor`, adds an automation asset and rewrites one electricity lot (80,000 vs 10,000 c). It never changes a structure condition, never runs a hail event and never touches an energy site. WD-09.
2. **No committed evidence for the structure/repair economics.** The compound-disaster run is a scripted crop driver with a campaign; it does not convert a field to energy, and no artifact records structure condition/NAV/repair cost from it. `docs/reference/scripted-year-baseline.json` (seeds 1-3) has no structure-damage accounting specific to panels.
3. **Panels are not invulnerable, but they are not differentially vulnerable either:** every structure is hit by every storm event, so there is no siting or protection decision whose payoff could be measured (WD-01).
4. **Repair may be unreachable in a one-year run** without a loader and a completed construct order (WD-04), so "repair worthwhile" cannot even be evaluated for a loader-less agent.

## Verdict

Partially measured: extremes occur and damage NAV, but the profit question for this persona is answered by a power-availability proxy and no fixed-seed artifact ties weather damage to panel NAV or repair payback.

## Fixes

- Replace the persona lens with a state transform that damages the energy structure (condition 100 -> 40) on a converted-field state, so the counterfactual prices the actual structure write-down.
- Publish a compound-disaster reference artifact with structure condition, write-down and repair cost lines, and a converted solar site.
- Add a paired driver arm: panels sited in a hail-prone field vs a sheltered field, same seed, after WD-01 makes the swath matter.
