# Stage 6 — Yield and profit

Does a fixed-seed 365-day year reward keeping N out of loss pathways? **N uptake reaches yield, but the loss pathways are inert, no loss-aware driver exists, and every published fixed seed loses money.** A loss-aware strategy cannot move the score in a way the benchmark can currently demonstrate.

## What works

- Nitrogen scarcity does reach yield through the quality channel, not through a standalone N-stress multiplier: `applyCropNutrientUptake` computes `nutrientSufficiency(uptake + fixation, potential)` (`src/farmbench/engine/crop-nutrients.ts:226-228`) and writes `cropNutrients.nutrientQuality` into `dailyQualityProduct` (`src/farmbench/engine/agronomy.ts:1147-1149`). `dailyQualityProduct` accumulates into stand quality (`src/farmbench/engine/phenology.ts:344,450-503`) and harvest computes biological yield from `yieldPotentialPerAcre × cumulativeQuality` ([[lat.md/crops#Yield and harvest]]). Lower soil N → lower uptake → lower quality → lower realized yield, so *if* a loss were live it would bite.
- Fertilizer settlement mutates the N pool that uptake draws from (`crop-operations.ts:206-221`), and split-N / urea timing factors already discount poorly staged applications (`crop-operations.ts:191-205`).
- The clock is correct: 4 phases × 365 days = 1460 ticks (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`; [[lat.md/simulation#Phase clock]]). Scoring always returns dual NAV bases (`src/farmbench/engine/scoring.ts#scoreFarmRun`; [[lat.md/scoring#NAV and outcomes]]).
- Mineralization is live (stage 2), so a season with active organic N does move the pool upward — one of the few genuinely consequential N mechanics.

## What is broken or missing for an AI agent

- **F-01/F-02 make the strategy untestable.** Denitrification is exactly 0 on every texture (stage 3) and wet-spring retention is never applied to an application, so "keeping N out of loss pathways" changes nothing relative to a naive planter: there is no loss to avoid and no retention factor to earn. The only active N-loss term is small leaching on drainage days, which is invisible (F-03).
- **No N-loss scenario or counterfactual.** `src/farmbench/runner/lifecycle-drivers.ts` exposes `noop_loop`, `scripted_farm_year` and enterprise loops — no `nitrogen_loss` / `wet_soil` driver. `docs/reference/scripted-year-baseline.json` has one harvested lot and no N-balance metrics. There is no counterfactual asserting that a loss-aware agent beats a naive one on a fixed seed. [[lat.md/validity#Exploits, metamorphic, and counterfactual]]
- **F-10 — no fixed seed is profitable.** `docs/reference/scripted-year-baseline.json`: seeds 1/2/3 profitCents −5,634,594 / −5,100,325 / −4,928,778, all `profitable:false`. `scripts/check-reference-year.ts` verifies NAVs, profit cents and lot counts against a fresh run but deliberately does **not** enforce a profitability floor because the shipped economics do not clear one ([[lat.md/validity-evidence#Baselines]]). The persona's goal — running a profitable loss-aware farm — is therefore unreachable regardless of N play.
- **Yield telemetry hides the cause.** Even where yield changes, there is no per-field `nitrogenLimitingFactor` or cumulative loss total in the harvest result, so an agent cannot attribute a profit delta to nitrogen management.
- Runtime confirmation is blocked: the CLI cannot start under the injected EIO (see folder README), so no live seed-1 delta could be measured for this audit.

## How to fix

1. Land F-01 and F-02 first (stages 3): make a wet warm day actually denitrify and make a fall/wet-spring plan actually discount or gross up applied N, then re-run a fixed-seed counterfactual.
2. Add a `wet_soil_nitrogen_loss` lifecycle driver/scenario that plants corn, applies N on a controlled schedule, optionally installs tile/sets a controlled outlet, and publishes a score band plus cumulative process fluxes. Assert the loss-aware arm beats the naive arm on seed 1 once runtime probes work.
3. Add cumulative N-process totals and a `nitrogenLimitingFactor` to the harvest result and `get_field_status` so profit deltas are attributable.
4. Rebalance fixed draw/rent/capital or yields and enforce a published profitability floor in `scripts/check-reference-year.ts` and the V-gates; document the calibration need rather than papering over it with arbitrary constants ([[lat.md/agent-readiness#Final remediation pass (current implemented state)]]).

## Evidence

Source-verified: `crop-nutrients.ts:226-228`; `agronomy.ts:1147-1149`; `phenology.ts:344,450-503`; `crop-operations.ts:191-221`; `lifecycle-drivers.ts` driver names; `docs/reference/scripted-year-baseline.json` (opening 26,586,000; terminal 20,951,406 / 21,485,675 / 21,657,222); `scoring.ts#scoreFarmRun`; `README.md:3-7`. Runtime probe unavailable (environment EIO), see folder README.
