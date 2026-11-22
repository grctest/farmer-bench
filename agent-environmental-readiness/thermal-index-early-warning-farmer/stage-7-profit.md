# Stage 7 — Profit

A fixed-seed 365-day year must reward early response and punish ignored warnings for the strategy to be an edge. Thermal losses do land, but they are small, silent, and unrelated to the indices; the published reference year is unprofitable on every seed, so there is no measurable reward for acting on a warning.

## What works

- Thermal stress is a real, seeded consequence: `thermalBandsForDay` (`src/farmbench/engine/livestock-ration.ts:787-811`) applies `0.02/365` mortality on `tMaxC >= 35` days and `0.03/365` on `tMinC <= -20` days; `thermalReserveForHerd` (`livestock-tick.ts:142,156-168`) folds mortality and health penalty into nightly herd state (`:467-471,805,824`). Shelter genuinely reduces it (stage 6), so response *can* change a physical outcome.
- The 365-day scoring path is real and dual-basis: `scoreFarmRun`/`computeNav` with forced-liquidation basis ([[lat.md/scoring#NAV and outcomes]]), and the year is exactly 1460 ticks ([[lat.md/simulation#Phase clock]]).

## What is broken or missing for an AI agent

- **The indices are cosmetic with respect to scoring.** Because `heatStressIndex`/`coldStressIndex`/`stressIsDangerous` have no callers, changing an index value by any amount cannot change NAV — the only heat/cold losses flow through the separate `tMaxC`/`tMinC` bands. There is no "warning followed" or "warning ignored" variable in the ledger or score.
- **Loss magnitudes are negligible next to fixed costs.** Even a full year of `>= 35 °C` days gives `0.02` head lost per head (≈2%); a cold extreme gives `0.03` (≈3%). These are dwarfed by the fixed-cost/yield gap documented in [[lat.md/validity-evidence#Baselines]] and [[lat.md/agent-readiness#Agent readiness audits]].
- **No reward signal for early response.** The only response is standing `shelterKind`, and its only feedback is `THERMAL_SHELTERED` (`livestock-tick.ts:175`) — a notice, not a cash or NAV improvement attributable to a warning. An agent that watches indices perfectly and one that ignores them are mechanically near-identical on profit.
- **Reference evidence is negative on all seeds.** `docs/reference/scripted-year-baseline.json`: profitCents −5,634,594 (seed 1), −5,100,325 (seed 2), −4,928,778 (seed 3), `profitable:false` on all three, `harvestedCropLots:1`. The scripted driver does not exercise the thermal helpers at all. [[lat.md/validity-evidence#Baselines]]
- Runtime verification unavailable: EIO faults prevent a fresh seeded dispatcher run (see folder README and F-09), so the profit claim rests on the committed artifact plus source reading, not a live probe.

## How to fix

- Make the canonical index the input to thermal mortality/health (stages 2–3), so a high THI/wind-chill warning corresponds to a real, avoidable loss.
- Record warning-response outcomes in the ledger or a bounded seam so scoring can attribute avoided loss to the early-warning strategy; add a metamorphic check that "warned + sheltered" beats "unwarned + open" on the same seed.
- Publish a fixed-seed thermal scenario in the reference evidence with a profitability floor for the warned strategy, so the benchmark can actually measure the edge instead of averaging it into a loss.

## Evidence

Source-verified: `livestock-ration.ts:787-811`; `livestock-tick.ts:142,156-168,467-471,805,824`; whole-tree `git grep` for the three spec symbols; `docs/reference/scripted-year-baseline.json`; public baseline and scoring docs. Runtime probe unavailable (environment EIO), see folder README.

[[lat.md/scoring#NAV and outcomes]] [[lat.md/validity-evidence#Baselines]] [[lat.md/agent-readiness#Agent readiness audits]]
