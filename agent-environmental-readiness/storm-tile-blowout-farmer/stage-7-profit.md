# Stage 7 — Profit

The final question is whether a fixed-seed 365-day year rewards drainage-resilience play. It does not on two independent grounds: the published reference year loses money on every fixed seed, and the two channels through which tile management could move NAV are either neutral (yield waterlogging) or too small to matter (trafficability and the repair bill). No drainage scenario or driver publishes a score band.

## What works

- Scoring is deterministic and dual-basis: `scoreFarmRun` always returns holding and forced-liquidation NAV, with bankruptcy on the liquidation basis (`src/farmbench/engine/scoring.ts#scoreFarmRun`, [[lat.md/scoring#NAV and outcomes]]).
- The deterministic `scripted_farm_year` driver runs a full 365-day year through public tools and posts a reproducible result; `docs/reference/scripted-year-baseline.json` is the committed artifact and `scripts/check-reference-year.ts` verifies opening/terminal NAVs, profit cents and lot counts. [[lat.md/validity-evidence#Baselines]]
- Real cash consequences exist for the live parts of the loop: repair posts a `structures`/`cash` ledger pair and lowers `finance.cashCents` (`src/farmbench/engine/crop-interventions.ts:142-183`), installation charges $950/acre (`src/farmbench/tools/registry/field-work.ts:951-981`), and disturbed trafficability can genuinely change how many field-work orders complete (`agronomy.ts:789-799`). Sale paths pay settled lot value (`src/farmbench/engine/market-sale-paths.ts#qualityAdjustedPriceCents`), so a yield effect *would* reach cash if one existed.
- Work-order capacity and settlement are real and bounded: `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` and the completion hooks (`scheduler/index.ts:1192-1210`) close the loop from agent order to state.

## What is broken or missing for an AI agent

- **F-07 — no fixed seed is profitable.** `docs/reference/scripted-year-baseline.json`: seed 1 `profitCents −5,634,594` (**−$56,345.94**), seed 2 −5,100,325, seed 3 −4,928,778; `profitable:false` on all three with one harvested lot. `README.md:3-7,48` and [[lat.md/validity-evidence#Baselines]] say fixed costs/yield still need calibration and no profitability floor is enforced. Repairing a $3,040 blowout cannot close a ~$50k gap.
- **Drainage strategy cannot move the score.** With `drainedWaterloggingFactor` permanently neutral (F-02) and sediment dead (F-03), the only NAV channels left are the install/repair cash debits and a possible change in completed field-work days. There is no `drainage` NAV bucket and no water-quality credit; tile is a pure cost in the current economics. A perfect storm-blowout season is rewarded with the same NAV as ignoring drainage.
- **No scenario isolates the strategy.** The scripted driver has no `install_tile`/blowout branch, and the lifecycle/stress scenario families ([[lat.md/runner-scripts#Lifecycle drivers]], [[lat.md/runner-scripts#Stress packs and scenario families]]) have no drainage-resilience scenario, so there is no evidence that a blowout-aware agent beats a naive one.
- **The strategy is not reachable by default.** Starting fields have no drainage record (`src/farmbench/engine/scenario.ts` has no `drainage` assignment), so the persona must first spend $38,000 on a 40-acre field before any storm mechanic exists — a large upfront bet with no modelled return.
- Validity checks reproducibility, not profitability: `scripts/check-reference-year.ts` verifies hashes/outcomes/lot counts but does not enforce a floor ([[lat.md/validity#Calibration and performance]]).

## How to fix

1. Land F-02 and F-03 first so a blowout measurably reduces emerged quality/yield and sediment reaches settlement; then add a seed-1 counterfactual (tiled-and-repaired vs tiled-and-neglected vs untiled) asserting a NAV difference in the expected direction.
2. Rebalance fixed obligations / starting capital / yield calibration and enforce a published profitability floor in `scripts/check-reference-year.ts` and the V-gates; without this, no persona-level strategy can be called agent-ready. [[lat.md/validity#Calibration and performance]]
3. Add a `drainage_resilience` lifecycle driver or stress scenario that installs tile, reacts to a blowout alert, activates the repair order and publishes its score band alongside the scripted baseline.
4. Once runtime is stable, verify through `createRun` → `createSession` → `invokeTool` on `--seed 1` that a blowout-aware agent's terminal NAV exceeds a naive planter's; the current environment blocks runtime probes with EIO (see folder README).

## Evidence

Source-verified + committed artifact: `docs/reference/scripted-year-baseline.json` (all three seeds); `README.md:3-7,48`; `scoring.ts#scoreFarmRun`; `crop-interventions.ts:142-183`; `field-work.ts:951-981`; `agronomy.ts:789-799`; `scenario.ts:367`; `scripts/check-reference-year.ts`; [[lat.md/scoring#NAV and outcomes]], [[lat.md/validity-evidence#Baselines]], [[lat.md/validity#Calibration and performance]]. Runtime reference rerun unavailable (environment EIO), see folder README.
