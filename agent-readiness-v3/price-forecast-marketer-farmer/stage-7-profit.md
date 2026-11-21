# Stage 7 — Profit

## Intended behavior

A well-timed, forecast-driven year should beat a naive one through realised sale price under fixed seed 1. `lat.md/scoring.md#NAV and outcomes` says `scoreFarmRun` scores opening against terminal on the policy-selected basis and always carries both holding and forced-liquidation bases; `lat.md/validity-evidence.md#Baselines` records the deterministic 365-day scripted reference and notes it is reproducibility evidence, not a profitability guarantee. `lat.md/agent-readiness.md#V2 re-analysis` records the standing cross-persona blocker: fixed-cost/yield calibration leaves the reference year in the red with no profitability floor.

## What works now

- A full four-phase/365-day year runs cleanly through the public dispatcher on seed 1: probe E advanced exactly 1460 ticks (end state year 1, day 1) with no crash and outcome `completed`.
- All four report days apply once and post their notices (probe E: four `MARKET_REPORT` notices, `appliedReports` containing all four ids).
- Cash and NAV are real and consistent: probe E terminal cash 4,593,345¢, and `scoreFarmRun` returned `profitCents: -5,407,987`, `profitable:false`, `outcome:'completed'`. The committed reference baseline (`docs/reference/scripted-year-baseline.json`) records seed-1 opening NAV 26,586,000¢ → terminal 20,951,406¢, profit −5,634,594¢, with seeds 2 and 3 also negative (−5,100,325¢ and −4,928,778¢).
- The timing mechanics do settle value: report steps change prices, `sell_spot` posts real cash and friction entries, and delivery misses cost standing (stages 5–6).

## What is broken or missing now

- **PFM-08 — no profitability floor, and timing cannot be separated from calibration.** Every reference seed loses roughly $49k–$56k; `scripts/check-reference-year.ts` deliberately does not enforce a profitability floor because the shipped economics do not clear one on any fixed seed (`lat.md/validity-evidence.md#Baselines`). With a ~$54k structural deficit on seed 1, a few dozen basis points of report-day timing cannot turn the year positive, so this audit cannot demonstrate that forecast accuracy is rewarded in NAV.
- **PFM-01/PFM-02 — the profit lens has no forecast signal to reward.** The probe-E run had zero forecast submissions and no marketing plan because the persona's core actions are unavailable or score-only; forecast accuracy is weather-only and has no consumer (stage 3). Even a perfect timing agent would be rewarded only by report-day luck, not by measured forecasting skill.
- **PFM-09 — shock/competitor context is not a sale-price signal** (stage 5), removing another lever an agent could use to beat the naive baseline.

## Verdict

The narrow forecasting tech tree is **not end-to-end viable** in the current build. Its execution half (report calendar, report-day price steps, cash bids, graded-lot spot sales, delivery discipline, plan records, delivery of paid information) is exposed, reachable and settles real state. Its defining half — submitting **price** forecasts, scoring them against realised prices, and letting that accuracy change timing or NAV — does not exist: `submit_forecast` rejects price, the calibration is weather-only, the `topic:'price'` store branch is unreachable, and nothing consumes the score. Until PFM-01/PFM-02 are implemented and PFM-08's external yield/cost calibration lands, a seed-1 agent can only trade report-day noise and will still lose about $54k on the structural economics.

## Exact fixes

1. Implement the price-forecast path (stage 3 fixes 1–4) and wire its accuracy into an agent-visible decision signal; then add a counterfactual harness that runs the same seed with high- vs low-skill price forecasts and asserts a realised-sale-price/NAV difference attributable to accuracy.
2. Treat PFM-08 as an external-data/product decision: calibrate fixed household/rent costs and realized yields (see `lat.md/validity-evidence.md#Baselines`) before adding a profitability floor to `scripts/check-reference-year.ts` or expecting this persona's timing edge to show as profit.
3. Add the shock-to-sale-price route or honest read-tool framing from stage 5 fix 2 so "sell into strength" has more than report-day and bid-noise information.
