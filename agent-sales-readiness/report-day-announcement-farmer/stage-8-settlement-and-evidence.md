# Stage 8 — Settlement and evidence

The mechanics are real, but the evidence bar is not met. A favourable report step is observable, reaches the engine quote, and would settle to cash/receivables/NAV through `sell_spot`. However, no committed fixed-seed artifact shows an announcement-timed seller capturing that step, no scenario or driver plays this strategy, and all three reference seeds finish unprofitable. The named "cosmetic" seam is therefore only partly cosmetic: it is a real price mutation with no demonstrated profit impact.

## What works

- End-to-end state path is live and real: `createSession` enables rhythm (`src/farmbench/runner/dispatcher.ts:366-377`) → `advanceMarketRhythmNight` mutates `market.pricesCents` in the Night finance pass (`src/farmbench/engine/finance-system.ts:122`; `src/farmbench/engine/market-rhythm.ts:98-128`) → `marketPrice` feeds `sell_spot`'s engine quote (`src/farmbench/engine/markets.ts#marketPrice:325-327`; `src/farmbench/tools/registry/markets.ts:200-217`) → `sellSpotLot` posts to cash/receivables and reduces inventory (`:427-501`) → cash/receivables are NAV inputs (`src/farmbench/engine/scoring.ts:205-207,220`).
- Buyer standing is real state: `COUNTERPARTY.elevator` score is written by `recordSaleReputation` (`registry/markets.ts:539-543`) and delivery-window misses adjust `counterpartyStanding` (`:632-653`); that score also feeds `counterpartySalePriceCents` (`market-system.ts:828-832`), so standing can feed back into future quotes. [[lat.md/marketing-channels#Forward contracts and collections]]
- Observation closes the loop for an agent: `marketReport.appliedReports`, `marketrhythm:*` alerts, `get_market_prices`, and sale-result proceeds are all callable/readable (`src/farmbench/engine/observe.ts:965,1264-1271`; `src/farmbench/tools/registry/observe.ts:740-753`; `registry/markets.ts:654-703`). [[lat.md/tools#Observations]]
- Committed unit tests verify the internal mechanics (bounded seeded step, once-per-year application, price change, observation alerts, tool reachability) at `tests/unit/engine/market-rhythm.test.ts:29-111`.

## What is broken or missing for an AI agent

- **F-03 — no artifact proves the strategy moves NAV.** `docs/reference/scripted-year-baseline.json` records profitCents −5,634,594 / −5,100,325 / −4,928,778 for seeds 1/2/3, `profitable:false` on all three, one harvested lot; `README.md:3-7` and [[lat.md/validity-evidence#Baselines]] state no profitability floor is enforced. The driver used for that baseline (`src/farmbench/runner/scripted.ts:102`) creates a session (so rhythm is on) but contains no report-day-timed sale logic, and no scenario in `src/farmbench/runner/scenario-library.ts` plays this persona. The announcement effect therefore has no published score band or counterfactual.
- **F-01/F-02 compound the evidence gap.** Only day 250 is reliably tradable by a crop-only agent, and the day-210 report is notice-only, so at most three of four — realistically one of four — report steps can ever reach cash in a first-year crop run.
- **F-04 — capture window is one evening.** The next evening close mean-reverts the step (`DAILY_MEAN_REVERSION = 0.12`, `markets.ts:184-186,286-316`) and `sell_spot` is evening-only (`registry/markets.ts:163`), so a missed evening forfeits most of the effect; no alert tells the agent the window is closing beyond the generic `marketrhythm:*` pre-report notice.
- **Runtime confirmation is unavailable here.** The fixed-seed `--seed 1` dispatcher/driver probe fails with `EIO reading ".../src/farmbench/core/rng.ts"` for all available bun binaries (F-09). No probe result is fabricated.

## How to fix

1. After F-01–F-04 land, add a `report_day_announcement` lifecycle driver/scenario that, from day 1, reads `manage_markets calendar`, waits for a favourable post-report quote via `get_market_prices`, and calls `sell_spot` that evening; publish its profit/NAV band in `docs/reference/`.
2. Add a seeded counterfactual asserting that the same grain lot sold after a favourable report yields higher net cash and terminal NAV than a naive harvest-day sale, and that the report arm's NAV exceeds the control by more than friction.
3. Enforce a published profitability floor in `scripts/check-reference-year.ts` and the V-gates once the strategy is calibrated, and extend [[lat.md/validity-evidence#Baselines]] with the announcement-timing baseline.
4. Re-run the fixed-seed dispatcher probe in an environment without the EIO injection and attach the observed `appliedReports`, price deltas, cash postings, and NAV to this stage.

## Evidence

Source-verified: `dispatcher.ts:366-377`; `finance-system.ts:122`; `market-rhythm.ts:98-128`; `markets.ts#marketPrice:325-327,184-186,286-316,427-501`; `registry/markets.ts:163,200-217,427-501,539-543,632-654`; `scoring.ts:205-207,220`; `observe.ts:965,1264-1271`; `runner/scripted.ts:102`; `docs/reference/scripted-year-baseline.json`; `tests/unit/engine/market-rhythm.test.ts:29-111`. Runtime dispatcher probe unavailable (environment EIO), see folder README.
