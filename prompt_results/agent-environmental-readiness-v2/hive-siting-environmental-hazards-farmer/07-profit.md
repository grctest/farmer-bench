# Stage 7 - Profit

Question: does a fixed-seed 365-day year reward careful, hazard-aware siting and punish lethal sites, or are siting scores cosmetic?

Evidence class: source-verified absence plus committed-artifact. Runtime: not re-probed.

## What exists

- The apiary effects are live in a 365-day run in principle: `apiary` is one of the sixteen tick systems (`src/farmbench/engine/tick.ts:33-50`, `CANONICAL_SYSTEM_ORDER`), and `lat.md/environmental-systems.md:53-55` states calibrated apiary effects settle in a 365-day run.
- Siting reaches NAV through colony `valueCents` (`src/farmbench/engine/scoring.ts:839-842`) and honey grade (`src/farmbench/engine/scoring.ts:696-702`), and honey reaches cash through the harvest and sale paths.
- A persona counterfactual is registered: `hive-siting-environmental-hazards-farmer` in `src/farmbench/runner/lifecycle-drivers-environmental.ts:974-981`, arms `['safe-site', 'hazard-site']`, honey lot A/100,000 vs processing/25,000.

## What is broken or missing

1. **The persona counterfactual does not exercise hive siting.** It is a `lotLens` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:592-607`): it rewrites a static honey inventory lot's `valueCents` and `grade` - no colony, no seam, no site kind, no tick. It measures the pricing of a grade label, not the cost of a hazardous site (HS-02).
2. **No 365-day fixed-seed siting run exists.** The apiary driver scenario is a 14-day inspection loop: `apiary_season_loop` in `src/farmbench/runner/scenario-library.ts:119-126` dispatches only `manage_bees action=inspect` (`src/farmbench/runner/lifecycle-drivers.ts:921-927`). The published 365-day reference (`docs/reference/scripted-year-baseline.json`, seeds 1-3, `scripted_farm_year`) contains no apiary keys, so the season-level siting question is not answered anywhere.
3. **Nothing compares hazard-aware vs lethal siting on one seed.** A relocation-payback question (cost + 3 health vs future hazard) cannot be answered from the current artifacts.

## Verdict

Unmeasured. Source shows the hazard has real economic levers (honey quantity, health, hive value), but no fixed-seed 365-day comparison demonstrates that careful siting is rewarded or that a lethal site is punished. The lens is a static lot rewrite, and the only apiary scenario is a fortnight of inspections. Treat "rewards careful siting" as unproven.

## Fixes

- Add a fixed-seed driver (e.g. `hive_siting_year`) that establishes colonies, places half the apiary at `stock_route`/`water_point` (via the briefing seam) and half at `yard`, runs 365 days through the dispatcher, harvests and sells, and asserts a signed NAV gap plus relocation payback. Publish the artifact next to `docs/reference/scripted-year-baseline.json`.
- Replace the static `lotLens` for this persona with a state transform that sets `apiarySeams[].siteKind` and colony `sitingHazardFactor` on the counterfactual state, so the lens at least prices siting rather than a relabelled lot.
- Add a unit-level test that a hazardous site lowers `valueCents` and harvested honey relative to `yard` for the same seed, extending `tests/unit/engine/bees-w7-environmental.test.ts:216-231`.
