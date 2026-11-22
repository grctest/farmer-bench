# Stage 8 — Settlement and evidence

The final question is whether a fixed-seed 365-day year shows bid/advice-driven value actually landing in cash, receivables, NAV, or buyer standing. Mechanically, sale settlement is real and auditable — but the committed reference year sells unconditionally without ever reading a bid or an advice signal, all three seeds are unprofitable, and no counterfactual demonstrates that the signal layer moves the score. The runtime probe could not run in this environment, so this verdict rests on source chains plus the committed artifact.

## What works

- `sellSpotLot` debits `cash` (or `receivables`) and credits `crop_sales` in a balanced ledger posting, reduces the exact inventory lot, and returns `revenueCents`/`grossRevenueCents` (`src/farmbench/engine/markets.ts:376-501`). Cash and receivables are explicit NAV inputs ([[lat.md/scoring#NAV and outcomes]], `src/farmbench/engine/scoring.ts#computeNav`). [[lat.md/finance#Ledger]]
- Sale reputation and buyer standing are real state effects: `recordSaleReputation` runs on every settled `sell_spot` (`src/farmbench/tools/registry/markets.ts:539-543`) and delivery misses clamp standing through `clampStanding` (`:632-653`; `src/farmbench/engine/market-system.ts:568-635`).
- The market price path that does feed settlement is genuinely live: `advanceMarketRhythmNight` is called in the always-present finance Night system (`src/farmbench/engine/finance-system.ts:54,122`), so report steps land in `state.market.pricesCents`, which `counterpartySalePriceCents` reads (`src/farmbench/engine/market-system.ts:819-833`). [[lat.md/events-markets#Market report rhythm]]
- The fixed-seed artifact exists and is reproducible evidence: `docs/reference/scripted-year-baseline.json` records opening NAV 26,586,000 cents for each of seeds 1/2/3 and terminal NAVs 20,951,406 / 21,485,675 / 21,657,222 cents. [[lat.md/validity-evidence#Baselines]]

## What is broken or missing for an AI agent

- **No signal-driven driver or scenario.** `src/farmbench/runner/scripted.ts:590` calls `sell_spot` unconditionally on the first saleable lot with `scheduleHaul:true`, with no `manage_markets` call; a full `src/farmbench` grep finds no `cashBidCents`/`weightClassAdvice` consumer outside the advisory tool. There is no `cash_bid_weight_advice` scenario in the scenario library, so no published run exercises the persona's edge.
- **The reference year is unprofitable on every fixed seed.** `docs/reference/scripted-year-baseline.json` records `profitCents` −5,634,594 / −5,100,325 / −4,928,778 with `profitable:false` and `harvestedCropLots:1` for seeds 1/2/3; `README.md:3-7` and [[lat.md/validity#Calibration and performance]] state no profitability floor is enforced. Because the signal never reaches settlement, even perfect bid/advice play leaves NAV unchanged.
- **No counterfactual attributes value to the signal.** The sale result has no `bidCents`, `advice`, `signalDay`, or `captureCents` fields (`src/farmbench/tools/registry/markets.ts:654-703`), so an archive cannot distinguish a signal-timed sale from a naive one. The exploit/counterfactual suites (`src/farmbench/validity/exploits.ts`, `src/farmbench/validity/counterfactual.ts`) contain no bid/advice probe. [[lat.md/validity#Exploits, metamorphic, and counterfactual]]
- **The runtime probe is unreproducible here.** The attempted `--seed 1` dispatcher import fails with `EIO reading .../src/farmbench/engine/facade.ts`; no probe result is fabricated. The committed unit tests cover helper mechanics only (`tests/unit/engine/market-rhythm.test.ts:29-111`), not a full-season signal strategy.

## How to fix

1. Add a `cash_bid_weight_advice` lifecycle driver that reads `manage_markets action=bid`/`action=weight` each morning, sells only on a buy/sell rule, and publishes its score band via `docs/reference/`.
2. After Stages 2–4 are wired, add a seeded counterfactual asserting that a signal-driven season increases net cash and terminal NAV versus a naive harvest-day seller, and that buyer standing reflects the realized sale.
3. Persist `signalId`, `bidCentsAtDecision`, `adviceAtDecision`, and `captureCents` on the sale result so counterfactual attribution is possible from the archive alone.
4. Re-run the fixed-seed probe on a clean filesystem and attach observed bids, advice, cash postings, and NAV to this stage; enforce a published profitability floor once economics are calibrated.

## Evidence

- `src/farmbench/engine/markets.ts:376-501`; `src/farmbench/tools/registry/markets.ts:539-543,632-653,654-703`; `src/farmbench/engine/market-system.ts:568-635,819-833`; `src/farmbench/engine/finance-system.ts:54,122`; `src/farmbench/runner/scripted.ts:590`; `docs/reference/scripted-year-baseline.json`; `README.md:3-7`; `tests/unit/engine/market-rhythm.test.ts:29-111`. Fixed-seed runtime probe unavailable (environment EIO), see folder README.
