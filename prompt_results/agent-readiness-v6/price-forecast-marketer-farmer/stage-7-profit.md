# Stage 7 — Profit

Goal: reconcile information spend, forecast/plan records, actual sale price,
freight/queue/dockage, receivables, cash and NAV across accurate, inaccurate and
no-information controls; separate timing support from persona economics.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | all spend and sale tools in Stage 2/6 |
| Reachable | Pass | cash gates; zero-cost advice allowed even with negative cash (`info-advice.ts:487-496`) |
| Executed | Pass (source) | costs post to ledger; sales consume lots |
| Effective | Partial | advice shifts a sale price only inside `ADVICE_SALE_PRICE_CAP_BPS` = 100 bps (`market-advice.ts`); forecast accuracy shifts nothing |
| Observable | Pass | calibration, plan grade, quote/ledger memo (`adviceSaleMemo`) |
| Settled/durable | Pass (source) | NAV via `scoreFarmRun` over cash, inventory, receivables, equipment, land |
| Repeatable | Not verified | no fixed-seed 365-day probe was authorized |
| Economical | **Not established** | no seed-42 run evidence; one seed would not establish persona viability anyway |

## Trace

- **Revenue side:** `sellSpotLot` engine quote, bounded advice multiplier, forward and
  elevator settlement.
- **Cost side:** advice visit fees (`professional_fees`), subscription and sensor
  purchases, scouting and trial setup, freight/queue/dockage, drying.
- **Information-to-timing link:** only delivered price signals with a matching crop can
  move `sell_spot`; the multiplier is capped at 1% (`ADVICE_SALE_PRICE_CAP_BPS`,
  `adviceSalePriceMultiplier`). Forecast accuracy and marketing-plan coherence are
  descriptive and move no cash.
- **NAV:** `scoreFarmRun` (`src/farmbench/engine/scoring.ts#scoreFarmRun`) includes
  inventory at market, cash, receivables and capital assets.
- **Source symbols:** `adviceSalePriceMultiplier`, `adviceSaleMemo`, `scoreFarmRun`,
  `advanceAdviceNight`, `advanceMarketRhythmNight`.
- **Evidence class:** source-verified for mechanics; economics **not re-probed**.

## Assessment

The information→timing seam exists and is bounded, but its economic magnitude (1% cap)
is small relative to advice, subscription and freight costs. Whether the persona is
profitable over 365 days cannot be concluded without a fixed-seed dispatcher run, which
was not authorized. Reported separately:

- **Technical support:** partially functional.
- **Economic viability:** not verifiable from source alone.
