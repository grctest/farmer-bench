# Stage 7 — Profit: does a fixed-seed 365-day year reward wind-smart timing?

**No.** No published fixed seed is profitable, and the drift mechanics that do settle cannot move NAV. A perfect wind-aware spraying plan would change standing and a few points of on-target efficacy, but neither the scoreboard nor the cash outcome in the reference year.

## What works

- The season actually runs: 4 phases × 365 days = 1460 ticks (`src/farmbench/engine/clock.ts#PHASE_WINDOWS:20`, `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR:8`), with canonical ordered tick systems and invariant checks (`src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`; [[lat.md/simulation#Tick ordering]]). [[lat.md/simulation#Phase clock]]
- Spray work orders settle real inventory, a ledger entry, efficacy, REI, resistance and complaint state (`crop-operations.ts:465-520,566-601,617-731,737-771`), so a spray decision is not a no-op.
- Scoring is dual-basis and deterministic (`src/farmbench/engine/scoring.ts#scoreFarmRun`; [[lat.md/scoring]]), and `README.md:3-7` is honest that the published scripted year is evidence, not a profitability claim. [[lat.md/validity-evidence#Baselines]]

## What is broken or missing for an AI agent

- **F-08 — every published seed loses ~$49k–$56k.** `docs/reference/scripted-year-baseline.json` records profitCents −5,634,594 (seed 1), −5,100,325 (seed 2), −4,928,778 (seed 3), `profitable: false` on all three, with a single harvested lot. `README.md:3-7` and [[lat.md/agent-readiness#Final remediation pass (current implemented state)]] confirm fixed-cost/yield calibration is an open external-data gap with no profitability floor. Wind-smart timing cannot close a ~$50k gap by shaving a ≤0.10 efficacy debit.
- **F-07 — drift damage has no score channel.** Community standing is not an asset and carries no NAV value (`community.ts:1-7`); its only price effect is a ≤5% neighbour-trade multiplier (`community.ts:72-74`, `tools/registry/community.ts:30-35`). The efficacy debit from `driftFactor * 0.15` (`crop-interventions.ts:198`) is a bounded quality term that does not change the fixed-cost structure.
- **F-01/F-04 — the driver with the largest theoretical edge is inert.** The wind-scaled setback has no caller, the hold/proceed gate is advisory, the risk signal is dead, and the ticket stop rule is never invoked. Even a perfect agent has no lever to express "don't spray today" through a consequence-bearing tool.
- **F-11 — runtime counterfactual not reproducible here.** Every bun binary hit injected `EIO` on `src/**` / the current directory, so no seed-1 dispatcher or counterfactual driver run could confirm a drift-vs-control NAV delta; the conclusion rests on source plus the committed baseline artifact.

## How to fix

1. After F-01–F-05 and F-07 land, add a `drift_response` lifecycle scenario/driver with a published score band and a fixed-seed counterfactual asserting `NAV(calm-timed spray) > NAV(windy spray)` and recovery after standing repair.
2. Rebalance fixed draw/rent/capital or yields and enforce a published profitability floor in `scripts/check-reference-year.ts` and the validity V-gates, so any strategy lens has a reachable profit target. [[lat.md/validity#Calibration and performance]]
3. Route community standing into `scoreFarmRun` (conduct bucket or NAV bucket) so complaint avoidance is rewarded and drift damage is punished in the scoreboard rather than only in a notice.
4. Re-run `--seed 1` dispatcher probes once the EIO environment is cleared and record the observed settlement/complaint counts in this folder.

## Evidence

`docs/reference/scripted-year-baseline.json:14-45`; `README.md:3-7`; `src/farmbench/engine/clock.ts:20`; `src/farmbench/core/calendar.ts:8`; `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`; `src/farmbench/engine/scoring.ts#scoreFarmRun`; `src/farmbench/engine/community.ts:1-7,72-74`; `src/farmbench/engine/crop-operations.ts:465-520,566-601,737-771`; `src/farmbench/engine/crop-interventions.ts:198`. [[lat.md/validity-evidence#Baselines]] [[lat.md/agent-readiness#Final remediation pass (current implemented state)]]
