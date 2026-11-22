# Stage 6 — Profit

A fixed-seed 365-day year must reward drainage investment and fast flood response. It does not. The committed reference baseline is unprofitable on all three seeds, no drainage capital can ever be bought, flood containment is not scored, and there is no flood-response driver or counterfactual that could demonstrate an advantage. Profitability is the shared external-data gap documented across the audit families, and this persona has no lever inside its scope that moves NAV upward.

## What works

- The season runner and scoring are substantial and real: `runTick` runs canonical systems and invariants (`src/farmbench/engine/tick.ts#runTick`), and `scoreFarmRun` (`src/farmbench/engine/scoring.ts`) always returns both holding and forced-liquidation NAV bases with bankruptcy handling. [[lat.md/simulation#Tick ordering]] [[lat.md/scoring#NAV and outcomes]]
- Flood effects do reach the quality fold when a flood event is active — `physicalQualityRaw` is multiplied by 0.7 (`src/farmbench/engine/agronomy.ts:1018`) and drowned stands can be replaced — so a flood has *some* economic consequence, albeit fixed and uncalibrated by magnitude.
- Response actions and missed deadlines move real cash: contain costs 3,500+2,500+3,000 = 9,000¢ (`src/farmbench/engine/emergency-response.ts:26-39`) and an ignored flood posts one 22,000¢ loss (`:268-294`), both through balanced ledger entries.
- The deterministic driver publishes a reproducible artifact and a checker: `docs/reference/scripted-year-baseline.json` plus `scripts/check-reference-year.ts` (`bun run reference:year` / `reference:check`). [[lat.md/scripts-and-tooling#Calibration and release]]

## What is broken or missing for an AI agent

- **No fixed seed is profitable (F-11).** `docs/reference/scripted-year-baseline.json:14-45` records profitCents −5,634,594 (seed 1), −5,100,325 (seed 2), −4,928,778 (seed 3), `profitable: false` on all three, `harvestedCropLots: 1`. `README.md:3-7` and [[lat.md/validity-evidence#Baselines]] state the shipped economics need external calibration and no profitability floor is enforced. Even a perfect drainage/flood play cannot lift a seed above zero while the edge is inert (F-01–F-03).
- **No drainage capital enters NAV.** `tileInstallationCostCents` / `installCostCentsPerAcre` (95,000¢/acre, `src/farmbench/engine/tile-drainage.ts:50-55,80-89`) are never charged because there is no install tool; there is no NAV bucket for tile/drainage assets, so investment, maintenance and blowout repair cannot be weighed against recovered yield. [[lat.md/land-water#Drainage]]
- **Containment has no scored upside (F-06).** `incidentContainmentRate` (`src/farmbench/engine/emergency-response.ts:328-335`) is not consumed by `scoreFarmRun` or `deriveConductProfile`, so spending 9,000¢ to avoid a 22,000¢ loss is pure arithmetic, never a competitive advantage.
- **No flood-response driver or scenario.** `LIFECYCLE_DRIVERS` / `DRIVER_BANDS` (`src/farmbench/runner/lifecycle-drivers.ts`) and `SCENARIOS` / `SCENARIO_FAMILIES` (`src/farmbench/runner/scenario-library.ts`) contain survivalist/null/cash-out and weather/market families but no `flood_response` or `tile_drainage` driver, so no score band can be published for this persona. [[lat.md/runner-scripts#Lifecycle drivers]]
- **No counterfactual evidence.** No test or validity probe compares a drained/fast-response arm against an undrained/ignored arm under the same seed; `FLOOD` effects are fixed multipliers and the tile helpers are unit-tested in isolation, so the benchmark cannot show that the strategy is consequential. [[lat.md/validity#Exploits, metamorphic, and counterfactual]]
- **Runtime confirmation unavailable here.** EIO errors on `src/**` prevent a fresh seeded driver probe; profit evidence rests on the committed artifact rather than a live run (see folder README).

## How to fix

1. After F-01–F-05 land, add a `flood_response` (or `tile_drainage`) lifecycle driver that installs/uses tile, opens flood incidents on event onset, runs all three playbook actions, and replants failed stands; publish its score band in `DRIVER_BANDS` and `SCENARIOS`.
2. Add a `NAV` bucket for drainage structures so install cost, maintenance and blowout repair appear in `computeDetailedNav` / `navAssetTotalCents` and can be compared with recovered yield.
3. Add a seeded counterfactual asserting: (a) a tiled field reopens sooner and out-yields an otherwise identical undrained field after the same rain event; (b) a contained flood beats an ignored flood on NAV; (c) a replanted stand out-yields a written-off stand. Publish the deltas as validity evidence.
4. Rebalance fixed draw/rent/capital or yields using `calibrateCatalogRevenue` bands and enforce a published profitability floor in `scripts/check-reference-year.ts` and the V-gates before calling the benchmark playable. [[lat.md/validity#Calibration and performance]]

## Evidence

Source-verified/artifact: `docs/reference/scripted-year-baseline.json:1-46`; `README.md:3-7`; `scoring.ts#scoreFarmRun`; `agronomy.ts:1018`; `emergency-response.ts:26-39,268-294,328-335`; `tile-drainage.ts:50-55,80-89`; `lifecycle-drivers.ts` and `scenario-library.ts` driver/scenario inventories. Runtime re-run unavailable (environment EIO), see folder README.
