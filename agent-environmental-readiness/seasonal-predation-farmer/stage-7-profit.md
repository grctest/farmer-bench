# Stage 7 — Profit

A fixed-seed 365-day season does not reward the predation-management edge. The committed reference year loses ~$49k–$56k on every published seed with no profitability floor, the scripted baseline never calls `manage_predation`, and no predation scenario or driver publishes a score. Even in isolation, guard and hygiene costs plausibly exceed the head/egg value they preserve, so the persona cannot turn a profit through predation alone.

## What works

- Profit measurement is real and dual-basis: `scoreFarmRun` computes holding and forced-liquidation NAV (`src/farmbench/engine/scoring.ts#scoreFarmRun`; [[lat.md/scoring#NAV and outcomes]]) and the clock runs exactly 1460 ticks per year, so a predation run is scored on the same horizon as every other strategy.
- Predation losses do reach NAV mechanically: the night pass removes `head` from `H-001` and writes a `death` movement (`predation.ts:439-446`), and herd head/value is part of the NAV fold. Guarding with `installPredatorControl` reduces `predationRisk` by up to ~90% when controls stack (`predation.ts:239-248`), so the strategy is directionally capable of preserving herd value.
- The reference artifact is reproducible evidence: `docs/reference/scripted-year-baseline.json` pins opening NAV 26,586,000¢ and per-seed terminal NAVs/profits with final hashes; [[lat.md/validity-evidence#Baselines]] describes it as evidence, not a profitability guarantee.

## What is broken or missing for an AI agent

- **No fixed seed is profitable.** `profitCents` −5,634,594 (seed 1), −5,100,325 (seed 2), −4,928,778 (seed 3), all `profitable:false`, `harvestedCropLots:1` (`docs/reference/scripted-year-baseline.json`). `README.md:3-7` and [[lat.md/agent-readiness]] state the shipped economics need external fixed-cost/yield calibration and no profitability floor is enforced; `scripts/check-reference-year.ts` verifies NAV/profit values but does not enforce such a floor. A predation-aware agent cannot be shown to beat a naive planter on NAV.
- **The baseline never exercises the strategy.** `src/farmbench/runner/scripted.ts` contains no `manage_predation` call, and no driver or scenario id for predation exists in `src/farmbench/runner/lifecycle-drivers.ts` (ids: `noop_loop`, `null`, `scripted_farm_year`, `crops_only`, `dairy_day_loop`, `apiary_season_loop`, `survivalist`, …) or `scenario-library.ts`. There is no published predation score band to aim at.
- **Guard economics are likely negative even in isolation.** Full control stack ≈ 103,000¢ (stage 4) against an unguarded expectation of ~1–3 dead head/year at ~800¢/head of opening herd value (48,000¢/60 head, `scenario.ts:113-126`), plus ~1,200¢+/round hygiene with no priced yield effect because the disease multiplier is ~1%/year (stage 3). The strategy loses cash while doing exactly what it is told.
- **Predation effects cannot be reconciled from the score.** `buildObservation` publishes NAV and the previous-day result, but not a kill/injury/disease loss ledger or a guarded-vs-unguarded counterfactual, so an agent cannot verify that its spend was justified. [[lat.md/tools#Observations]]

## How to fix

- After the observability and reachability fixes (stages 1–6), add a `predation_response` lifecycle driver/scenario that opts H-001 into `manage_predation`, installs controls ahead of `PREDATOR_PROFILES` peaks, keeps hygiene current, and publishes a 365-day score band beside a naive control arm.
- Add a seeded counterfactual assertion: guarded NAV > unguarded NAV on seed 1, with lower realized predation events and higher surviving `head`, and hygiene-current NAV ≥ hygiene-neglected NAV once disease calibration lands.
- Recalibrate control/hygiene costs and the value of preserved head/eggs so a well-played protected-herd strategy can clear a published profitability floor; then enforce that floor in `scripts/check-reference-year.ts` and the V-gates ([[lat.md/validity#Calibration and performance]]).
- Echo a predation loss reconciliation (kills, injuries, disease days, control spend) into `buildObservation` and the driver result so profit attribution is auditable.

## Evidence

Source-verified: `docs/reference/scripted-year-baseline.json`; `README.md:3-7`; `predation.ts:239-248,439-446`; `scenario.ts:113-126`; `runner/lifecycle-drivers.ts:61-160`; `runner/scripted.ts` (no predation call); `runner/scenario-library.ts` (no predation entry); [[lat.md/validity-evidence#Baselines]]; [[lat.md/scoring#NAV and outcomes]]. Runtime probe unavailable (environment EIO), see folder README.
