# Stage 7 — Profit

A fixed-seed 365-day year must reward cold readiness and punish ignored freeze risk. It does neither at the benchmark level: every published fixed seed is deeply unprofitable, no cold-start driver or scenario exists, and the only cash consequence of cold is a rare 5%-driven repair bill that a free fuel switch removes. Cold readiness cannot move NAV in the published reference.

## What works

- Repair costs, fuel purchases, and downtime are real ledger/state effects in the machinery path (`src/farmbench/tools/registry/machinery-repair.ts`; `src/farmbench/tools/registry/machinery-logistics.ts:234-291, 453-533`), and scoring is dual-basis (`src/farmbench/engine/scoring.ts#scoreFarmRun`; [[lat.md/scoring#NAV and outcomes]]). A breakdown can therefore cost real cash and condition.
- The 1460-tick clock and canonical system set make a fixed-seed cold-vs-control comparison reproducible in principle (`src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`, `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`). [[lat.md/simulation#Phase clock]] [[lat.md/design-decisions#Determinism first]]

## What is broken or missing for an AI agent

- **Every fixed seed loses money.** `docs/reference/scripted-year-baseline.json` records `profitCents` −5,634,594 (seed 1), −5,100,325 (seed 2), −4,928,778 (seed 3), all `profitable:false`, opening NAV 26,586,000 vs terminal ~20.95m/21.49m/21.66m. `README.md:3-7` and [[lat.md/validity-evidence#Baselines]] state fixed-cost/yield calibration remains external work and no profitability floor is enforced. [[lat.md/validity#Calibration and performance]]
- **No cold-start driver/scenario.** `src/farmbench/cli/commands/run.ts:22-23` accepts only `noop_loop`, `scripted_farm_year`, `ai`; the scripted driver never refuels or models winter diesel (`src/farmbench/runner/scripted.ts` has no `refuel`/`winterDiesel` call). There is no published score band for a cold-ready strategy, so "rewarding cold readiness" is untested.
- **Cold risk cannot reach yield/cash except via an avoidable repair bill.** Because the hazard needs active winter work (stage 3) and winter diesel is free (stage 6), a cold-aware agent can eliminate the entire downside at zero cost; a naive agent mostly never encounters it because fields are not trafficable in freezing soil (`src/farmbench/engine/soil.ts:448-456`). There is no counterfactual where ignored freeze risk produces a lower NAV on a published seed.
- **No profitability floor or metamorphic check for cold.** The V-gates and `scripts/check-reference-year.ts` verify reproducibility but not a profitability floor (`[[lat.md/validity-evidence#Baselines]]`), and the validity metamorphic set has no cold-start relation. [[lat.md/validity#Exploits, metamorphic, and counterfactual]] [[lat.md/validity-evidence#Engine exploit evidence]]

## How to fix

- After F-01…F-08 land, add a seeded `cold_start_readiness` counterfactual: same seed, one agent pre-buys winter diesel / services machines before day 330, one ignores it; assert the ready arm has strictly higher NAV and fewer downtime days.
- Rebalance fixed draw/rent/capital or yields and enforce a published profitability floor in `scripts/check-reference-year.ts` and the V-gates, so any strategy — including cold readiness — is scored against a beatable baseline.
- Add a `cold_start` driver/scenario publishing its score band, and a metamorphic relation that forcing a cold snap with summer fuel cannot yield higher NAV than the same snap with winter fuel.

## Evidence

Source-verified: `docs/reference/scripted-year-baseline.json`; `README.md:3-7`; `src/farmbench/cli/commands/run.ts:22-23`; `src/farmbench/runner/scripted.ts` (no fuel-grade path); `src/farmbench/engine/soil.ts:448-456`; `src/farmbench/engine/scoring.ts#scoreFarmRun`; `lat.md/validity-evidence#Baselines`. Runtime probe unavailable (environment EIO), see folder README.
