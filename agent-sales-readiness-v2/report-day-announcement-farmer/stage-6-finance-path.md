# Stage 6 — Finance path

The post-report quote must flow through a real sale into cash or a receivable, not merely a notice.

## What works

- `sell_spot` is an evening tool (`markets-tool-sell-spot.ts:107-113`) and takes its price from `counterpartySalePriceCents` (`:150-160`), which reads `state.market.pricesCents` (`market-system.ts:890-904`) — i.e. the post-report price after the nightly step. `[[lat.md/marketing-channels#Elevator and freight]]`
- `settledLotPriceCents` applies grade/reputation/friction (`market-sale-paths.ts:101-194`); `sellSpotLot` debits cash/receivables, credits `crop_sales`, consumes the lot and posts a balanced ledger entry (`markets.ts:567-681`).
- Receivables are collected on Night sweeps (`market-system.ts`, finance lifecycle) and NAV includes cash/receivables (`observe.ts:1273`, `scoring.ts#scoreFarmRun`). `[[lat.md/finance#Ledger]]`

## What is broken or missing for an AI agent

- Tool-layer friction (`spotSaleFrictionCents`, `markets-tool-sell-spot.ts:502-536`) plus drying/queue debits (`:348-382,537-567`) can fully erode a 90–180 bps one-evening step on a marginal lot, and the sale result carries no report/step provenance (`:615-661`). `[[lat.md/validity#Publication gates]]`
- Because the step is overwritten at the next evening close (Stage 5), the "finance path" for a report is effectively a one-day price bump that must be sold before recomputation.

## How to fix

- Persist the step as a decaying basis (Stage 5) and add `appliedReportId`, `stepBps`, `spotBefore/After` and `netCaptureCents` to the `sell_spot` result; add a seeded test that a favourable report raises net cash for the same lot.

## Evidence

- `markets-tool-sell-spot.ts:150-160,348-382,502-567,615-661`; `market-system.ts:890-904`; `market-sale-paths.ts:101-194`; `markets.ts:567-681`; `observe.ts:1273`.
- Probe unrun (EIO); settlement verified by caller chain and committed baseline cash-flow scenarios.
