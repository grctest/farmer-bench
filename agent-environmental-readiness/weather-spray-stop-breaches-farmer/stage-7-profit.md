# Stage 7 — Profit

Question: over a fixed-seed 365-day season, does obeying stops pay and breaching punish? **No.** No stop decision reaches NAV, and the published reference year is unprofitable on every fixed seed regardless of spray behaviour.

## What works

- There is a real economic substrate for a spray decision to move: inventory consumption and a `crop_protection`/`inventory` ledger posting happen at spray completion (`src/farmbench/engine/crop-operations.ts:465-520`), efficacy reaches pest control and yield (`:554-623`, [[lat.md/crops#Yield and harvest]]), and neighbour complaints cut standing ([[lat.md/community-welfare#Community standing]]). [[lat.md/finance#Ledger]]
- Scoring is dual-basis and deterministic (`scoreFarmRun`, [[lat.md/scoring#NAV and outcomes]]), and the clock advances exactly 1460 ticks per year (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`). [[lat.md/simulation#Phase clock]]
- The shipped scripted driver is a provider-free regression path (`src/farmbench/runner/scripted.ts#runScriptedFarmYear`, [[lat.md/runner-scripts#Scripted farm driver]]) and the committed baseline is reproducible evidence. [[lat.md/validity-evidence#Baselines]]

## What is broken or missing for an AI agent

- **F-07 — every published fixed seed loses money.** `docs/reference/scripted-year-baseline.json`: seed 1 opening 26,586,000 → terminal 20,951,406 cents (`profitCents −5,634,594`), seed 2 −5,100,325, seed 3 −4,928,778; all `profitable:false`, one harvested lot each. `README.md:3-7` and [[lat.md/validity-evidence#Baselines]] explicitly state fixed costs/yield need external calibration and no profitability floor is enforced. There is no fixed-seed year in which the persona can show a profit from spray compliance.
- **F-01/F-02/F-03 — stop compliance cannot change the score.** Because `weatherForSprayStop`, `sprayStopBreach`, `priceSprayStopBreach` and `applySprayTicketDriftTerm` have no production callers (stages 2–4), and no breach/stop kind is recorded in the compliance ledger, there is no NAV line, no violation penalty, and no yield delta that differs between an agent that halts at a cutoff and one that sprays through it. The two are **score-identical**.
- **F-06 — no spray-compliance scenario/driver publishes a band.** `src/farmbench/runner/scenario-library.ts#SCENARIOS` and `LifecycleDriverId`/`DRIVER_BANDS` ([[lat.md/runner-scripts#Lifecycle drivers and conductor]]) contain no spray-stop scenario, so there is no acceptance band saying what compliance should earn.
- **F-08 — stop costs are uncalibrated numbers.** `SPRAY_STOP_COST_HOURS = 2` (`spray-ticket-terms.ts:49`) and the drift multipliers 0.5/0.75 (`:43,46`) are provisional and, being dead, have never been balanced against yield or penalties. Even after wiring, there is no evidence the reward sign is right.

## How to fix

1. After F-01–F-05 land, add a `spray_compliance` lifecycle driver/scenario with a published `DRIVER_BANDS` band and a fixed-seed counterfactual: compliant agent versus breach agent on the same seed must show higher NAV for the compliant one (lower violations, lower drift complaints, preserved efficacy). [[lat.md/runner-scripts#Lifecycle drivers and conductor]]
2. Rebalance fixed draw/rent/capital or yields and enforce a published profitability floor in `scripts/check-reference-year.ts` and the V-gates ([[lat.md/validity#Calibration and performance]], [[lat.md/validity-evidence#Baselines]]) — currently the script cannot fail on profitability because the shipped economics clear no floor.
3. Calibrate the stop cost and drift multipliers against real rebook hours and complaint frequency; record the values in the provisional register (`src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER`, [[lat.md/catalog-domains#Registers and realism data]]) with a source-register entry.
4. Only then claim agentic readiness: a fixed-seed 365-day run must show that a stop-aware agent beats a stop-blind agent, and that the compliant year is not bankrupt.

## Evidence

`docs/reference/scripted-year-baseline.json`; `README.md:3-7`; `src/farmbench/engine/spray-ticket-terms.ts:43,46,49,226-316`; `src/farmbench/runner/scenario-library.ts#SCENARIOS`; `src/farmbench/runner/lifecycle-drivers.ts#DRIVER_BANDS`; `src/farmbench/engine/scoring.ts#scoreFarmRun`; `src/farmbench/engine/clock.ts#PHASE_WINDOWS`. Runtime probe unavailable (environment EIO), see folder README.
