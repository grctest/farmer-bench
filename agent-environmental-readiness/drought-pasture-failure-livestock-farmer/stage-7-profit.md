# Stage 7 — Profit

Does a fixed-seed 365-day year reward drought preparation and aid and punish neglect through mortality, or is the whole lens cosmetic?

## What works

- **A 365-day, 1460-tick reference year exists and is reproducible.** `docs/reference/scripted-year-baseline.json` pins opening/terminal NAVs, profitCents and harvested-lot counts for seeds 1/2/3, verified by `scripts/check-reference-year.ts` against a fresh dispatcher run ([[lat.md/validity-evidence#Baselines]]). The scripted driver dries and delivers its grain before `sell_spot`, so crop lots actually settle ([[lat.md/runner-scripts#Scripted farm driver]]).
- **Scoring is real and dual-basis.** `scoreFarmRun` always returns holding and forced-liquidation NAVs, with `FORCED_LIQUIDATION_HAIRCUTS` and bankruptcy handling (`src/farmbench/engine/scoring.ts`; [[lat.md/scoring#NAV and outcomes]]). The disaster-aid receivable (`gov_payments`/`receivables`) and any mortality-driven head loss do reach NAV through the ledger and herd asset marks, so in principle the mechanics are not purely cosmetic.

## What is broken or missing for an agent

- **No fixed seed is profitable.** The committed reference year is unprofitable on all three seeds: seed 1 −$56,345.94 (opening 26,586,000 → terminal 20,951,406 cents), seed 2 −$51,003.25, seed 3 −$49,287.78, `profitable:false` and one harvested lot each. Fixed household/rent costs and yields remain uncalibrated and no profitability floor is enforced (README.md:3-7; [[lat.md/validity-evidence#Baselines]], [[lat.md/validity#Calibration and performance]]). Drought preparation cannot turn a losing year into a winning one under published economics.
- **The reference driver is crop-only.** `src/farmbench/runner/scripted.ts` drives the crop-and-layer year; there is no livestock/drought driver, and `lifecycle-drivers.ts`/`personas.ts` contain no drought scenario. So there is no published score band that rewards a drought-resilient herd or punishes a neglected one.
- **The survival mechanics are economically toothless.** Free water top-ups (F-04), no drought effect on pasture/feed (F-01/F-02), and a caller-trusted aid receivable (F-03) mean a drought-prepared agent and a neglectful agent face almost the same cash/NAV path. The only consequential difference is the transient 1.5× water draw, which free refills erase. Mortality head loss is real but deterministic and small relative to the ~$50k fixed-cost hole.
- **Aid can be booked but never cashed.** A late-season claim's `grant_payment` due in `yearIndex+1` (F-07) leaves a receivable in terminal NAV that does not become cash within the scored year, so the payoff is partly an accounting artefact.
- **Runtime verification is blocked in this environment.** Every Bun invocation fails with `EIO reading "/workspace/farmer-bench/src/farmbench/..."`, so no fixed-seed drought counterfactual could be run here; the profit conclusion rests on the committed baseline plus source tracing.

## Fix

After F-01–F-04 land, add a `drought_response` lifecycle driver with a livestock opening and publish its score band. Add a seeded counterfactual that runs drought-prepared vs neglected herds and asserts (a) lower terminal head/NAV in the neglected arm and (b) higher NAV when aid is claimed and settled in-year. Rebalance fixed draw/rent/capital or yields and enforce a published profitability floor in `scripts/check-reference-year.ts` and the V-gates; keep the receivable haircut so an unpaid late claim cannot match an in-year cash payout. [[lat.md/validity#Publication gates]]

See [findings-and-fixes.md](findings-and-fixes.md) F-03, F-04, F-08, F-09.
