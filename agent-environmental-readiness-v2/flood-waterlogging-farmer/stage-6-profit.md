# Stage 6 — Profit

**Question:** does a fixed-seed 365-day year reward drainage and fast flood response? **Verdict: broken — no profitable seed-1 year, no drainage NAV channel, no flood counterfactual.**

## Design intent
`lat.md/scoring.md#NAV and outcomes` defines dual-basis NAV and the environmental-quality adjustment; `lat.md/enterprise-economics.md#Varieties and soil grading` and `README.md` describe the published reference-year profitability check. `CHANGELOG.md` Unreleased claims per-lens NAV counterfactuals for environmental mechanics.

## What works
- Real cash/NAV consequences exist when the mechanics fire: incident response and unmitigated losses post balanced ledger entries (`src/farmbench/engine/emergency-response.ts:360-388,433-449`); flood asset damage lowers machine/structure resale and condition (`src/farmbench/engine/infrastructure-assets.ts:461-525`).
- `environmentalQualityBreakdown` prices soil N/P/K, compaction and stone into NAV (`src/farmbench/engine/scoring.ts:270-368`), and `reference:check` enforces that published `profitable` flags match recomputed profit (`README.md:3-7`).

## What is broken for an AI agent
- **Seed 1 is unprofitable.** `docs/reference/scripted-year-baseline.json` reports `profitCents: −470,673`, `profitable: false` for seed 1; seeds 2 (+883,993) and 3 (+1,511,275) are profitable. `README.md` explicitly documents seed 1 as unprofitable. The prompt's example fixed seed (1) cannot show a profitable flood-resilient year.
- **No drainage NAV bucket.** `computeDetailedNav`/`environmentalQualityBreakdown` (`scoring.ts:252-368`) contain no tile/drainage capital line; the 95,000¢/acre install cost reduces cash but the asset is not marked in NAV, so the investment's balance-sheet effect is asymmetric.
- **No flood/drainage counterfactual.** `ENVIRONMENTAL_LENSES` covers only `structure_condition`, `soil_fertility`, `compaction_stone`, `standing`, `honey_grade` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:6-13`). There is no tiled-vs-undrained, contained-vs-ignored or pump-vs-write-off score band. `incidentContainmentRate` is not read by `scoreFarmRun`.
- The `flood_response` driver is a scripted regression run (`src/farmbench/runner/lifecycle-drivers.ts:813-829`) that plants/harvests the standard crop; it does not install tile or respond to incidents through tools, so it cannot demonstrate the persona's edge even if a flood occurred.

## How to fix
1. Add a `drainage` NAV line for installed tile/waterway capital in `computeDetailedNav`/`environmentalQualityBreakdown`, and a `flood_response` lens counterfactual proving contained + drained NAV > ignored + undrained on a fixed seed.
2. Make at least the prompt's example seed profitable in a published reference year (rebalance fixed costs/revenue via calibration bands), or publish a profitable `flood-response-year` scenario baseline with the profitability floor enforced.
3. Write a driver that actually calls `install_tile`, `respond_to_incident` and `plant_field {replant:true}` through the public dispatcher and publishes the resulting score band, rather than a generic scripted crop year.
