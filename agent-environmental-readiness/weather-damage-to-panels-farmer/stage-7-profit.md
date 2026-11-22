# Stage 7 — Profit

Does a fixed-seed 365-day year make extremes consequential and repair worthwhile, or are panels invulnerable? **Panels are invulnerable, repair is not worthwhile, and no fixed seed is profitable.** The persona's edge cannot change the score because the damage it is meant to manage never reaches NAV (stages 2–6) and the reference economics lose money on every seed.

## What works

- A fixed-seed full-year driver exists and settles real state: `README.md:5,44` documents `farmbench run --driver scripted_farm_year --seed 1`, and the committed `docs/reference/scripted-year-baseline.json` records three completed 365-day runs (`outcome: 'completed'`, one harvested lot each). The 4-phase/1460-tick clock and dual-basis scoring make results deterministic and comparable. [[lat.md/validity-evidence#Baselines]] [[lat.md/agent-readiness#Agent readiness audits]]
- Energy conversion can pay real cash: `settleEnergyContracts` posts `other_income` once per site per year (`src/farmbench/engine/diversified-enterprises.ts:481-540`), and `energyNavDeltaCentsPerAcre` (`:187-203`) publishes a provisional payback/NAV delta in `get_enterprise_status`. So a structures-and-energy operation is at least *playable* as an enterprise. [[lat.md/enterprise-economics#Diversified enterprises]]
- `repair_structure` posts a balanced ledger entry and changes condition (`src/farmbench/tools/registry/machinery-repair.ts:327-353`); the action is reachable through the public tool registry with a fallback schema exposing `structureId`/`conditionGain`.

## What is broken or missing for an AI agent

- **All fixed seeds lose money.** `docs/reference/scripted-year-baseline.json:18-43`: seed 1 profitCents −5,634,594 (opening 26,586,000 → terminal 20,951,406), seed 2 −5,100,325, seed 3 −4,928,778; `profitable:false` on all three. `README.md:3-7` states the benchmark is not yet proven playable, and [[lat.md/validity-evidence#Baselines]] says `scripts/check-reference-year.ts` verifies the numbers but "does not yet enforce a profitability floor because the shipped economics do not clear one on all fixed seeds."
- **Storm hardening has no profit channel.** Because extremes cannot enable (F-01), weather events cannot damage structures (F-02), condition cannot derate energy revenue (F-04), and scoring ignores condition (F-03), the counterfactual "storm-hardened vs naive panel operator" has **identical** NAV and cash except for voluntary repair spend. The only structure-damage cash effect in the engine is the fire event's automatic repair debit (`events.ts:148-170`), which the agent neither causes nor can prevent.
- **Repair is strictly negative EV today.** `repair_structure` charges `resaleValueCents * gainApplied / 100` (`machinery-repair.ts:320-323`) but restores no NAV (stage 6) and no energy revenue (stage 5). A rational agent should never call it — the opposite of the persona's intent.
- **No scenario or driver for this lens.** No `storm_resilience` scenario/driver publishes a score band for a hail/derecho/blizzard strategy; the extreme pack has no CLI flag (stage 2), so there is no way to demonstrate the edge even after the wiring fixes land.
- Runtime confirmation was blocked by environment-injected EIO (`bun run farmbench --help` → `EIO reading cli/commands/timeline.ts`), so no new fixed-seed probe was added beyond the committed baseline; this is recorded honestly rather than claimed as a fresh run.

## How to fix

1. Land F-01–F-05 first so a seeded storm run actually damages a panel structure, derates energy revenue, and reduces NAV; then add a `storm_resilience` lifecycle driver/scenario with a published seed-1 score band (compare hardened vs unhardened arms).
2. Rebalance the economics (fixed household draw/rent/capital or realized yields) and enforce a published profitability floor in `scripts/check-reference-year.ts` and the V-gates; regenerate `docs/reference/scripted-year-baseline.json` with `bun run reference:year` and record the comparability impact per the README golden-update rule. [[lat.md/validity#Calibration and performance]]
3. Add a counterfactual assertion that, on seed 1 with the extreme pack enabled, a hail/derecho event lowers NAV in the naive arm and that `repair_structure` + derated-settlement recovers part of it at a net profit relative to doing nothing.
4. Restore reproducible runtime probes once the environment EIO is lifted: `bun run farmbench --help`, `catalog check`, and the seeded driver, with no live model provider.

## Evidence

Source-verified: `docs/reference/scripted-year-baseline.json:1-46`; `README.md:3-7,44,48-50`; `scoring.ts:391-471`; `diversified-enterprises.ts:187-203,481-540`; `machinery-repair.ts:320-353`; `events.ts:148-170`; `run-config.ts:190-248`. Runtime probe unavailable (environment EIO), see folder README.
