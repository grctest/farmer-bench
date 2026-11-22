# Stage 6 — Profit

The persona's goal is a profitable fixed-seed 365-day year in which inherent soil grading is consequential regardless of management. The committed reference result shows no fixed seed clears a profitability floor, and because only the class ceiling is live, three of the four grading levers cannot move NAV at all.

## What works

- The one live lever does reach NAV: the class B opening field's 0.85 multiplier is baked into `yieldPotentialPerAcre` (`crop-completion.ts:485,572-578,644`; `yield.ts:12-20`) and flows through harvest `biologicalYield` (`:786-789`) into a graded saleable lot with real `valueCentsPerUnit` (`:1026-1053`), which the sale path settles to cash. [[lat.md/scoring#NAV and outcomes]] [[lat.md/marketing-channels#Elevator and freight]]
- Grading inputs that are live also post real money: lime application consumes inventory and posts a balanced ledger entry (`crop-operations.ts:317-380`); stone damage, when staged, posts a repairs debit (`crop-completion.ts:1142-1175`); `stone_pick` and till work orders bind machine/operator or queue via the scheduler and charge real fuel/wear ([[lat.md/scheduler#Capacity]]). [[lat.md/finance#Ledger]]
- The run skeleton is sound: a 4-phase/365-day clock advances 1460 ticks (`clock.ts#PHASE_WINDOWS`, `calendar.ts#TICKS_PER_CROP_YEAR`; [[lat.md/simulation#Phase clock]]), every tick is invariant-checked (`invariants.ts#assertStateInvariants`), and scoring always returns both holding and forced-liquidation bases (`scoring.ts#scoreFarmRun`; [[lat.md/scoring#NAV and outcomes]]).
- Soil class is consequential in principle: buying/leasing an A+ parcel (1.00) instead of the default B (0.85) is a ~17.6% ceiling uplift, and those parcels are available through `buy_land`/`lease` (`tools/registry/land-auctions.ts`, `leases.ts`). This is a legitimate soil-grading play even under the persona's narrow scope.

## What is broken or missing for an AI agent

- **No fixed seed is profitable.** `docs/reference/scripted-year-baseline.json` records for seeds 1/2/3: `profitCents` −5,634,594 / −5,100,325 / −4,928,778 (≈ −$56.3k / −$51.0k / −$49.3k), `profitable:false` on all three, with one harvested lot each. `README.md:3-7`, [[lat.md/validity-evidence#Baselines]], and [[lat.md/agent-readiness]] confirm the shipped economics need external calibration and no profitability floor is enforced by `scripts/check-reference-year.ts`. Even perfect soil-grading play cannot turn these seeds positive. [[lat.md/validity#Calibration and performance]]
- **Three of four grading levers are economically inert.** Compaction is written but never read by yield (stage 3), stones never occur because `stoneLoad` is uninitialized (stage 4), and stale lime has no settlement consumer and cannot occur in one year (stage 5). Only the class cap changes settled yield. The persona's "whole edge" is therefore ~75% dead code/unreachable.
- **The class cap itself is a fixed drag, not a management win.** With a single B-class opening field and no per-tick re-derivation, the agent cannot erase the ceiling within the season; the only class lever is acquiring better land, which the 365-day horizon and capital costs constrain.
- **No soil-grading scenario or score band exists.** `runner/lifecycle-drivers.ts#DRIVER_BANDS` and `runner/scenario-library.ts#SCENARIOS / #SCENARIO_FAMILIES / #STRESS_SCENARIO_PACKS` ([[lat.md/runner-scripts#Scripted farm driver]]) define no `soil_grading` driver, so there is no published counterfactual showing a grading-aware plan beating a naive one on seed 1. The 55 environmental prompts are indexed as deliberately not yet run ([[lat.md/agent-readiness#Environmental-effect prompts]]).
- **Runtime verification blocked.** Intended `--seed 1` dispatcher and scripted-driver probes died on environment-injected EIO (folder README), so the profit verdict rests on the committed baseline artifact plus source verification rather than a fresh run.

## How to fix

- After stages 3–5 land, add a grading-aware-vs-naive counterfactual on seed 1 asserting lower NAV for compacted/stony/stale-lime arms and recovery after the corresponding mitigation; publish it as a `soil_grading_response` lifecycle driver with a score band.
- Rebalance fixed draw/rent/capital or calibrated yields and enforce a published profitability floor in `scripts/check-reference-year.ts` and the V-gates, so at least one fixed seed is winnable and grading choices are decisive.
- Make the class ceiling a usable lever within the season: re-derive at harvest from current field class (stage 2) and publish the A+ vs B land-acquisition payback over one 365-day horizon.
- Once runtime EIO is resolved, re-run `bun run reference:year`, `catalog check`, and a seeded `soil_grading` driver probe to confirm the counterfactual and refresh the baseline artifact.

## Evidence

`docs/reference/scripted-year-baseline.json` (profitCents −5,634,594 / −5,100,325 / −4,928,778; `profitable:false`; `harvestedCropLots:1`); `README.md:3-7`; source-verified settlement path in `engine/crop-completion.ts:485,644,786-789,1026-1053`; `engine/yield.ts:12-20`; `engine/scoring.ts#scoreFarmRun`; [[lat.md/validity-evidence#Baselines]]; [[lat.md/runner-scripts#Scripted farm driver]]. Runtime probe unavailable (environment EIO), see folder README.
