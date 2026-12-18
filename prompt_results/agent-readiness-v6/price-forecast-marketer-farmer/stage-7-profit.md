# Stage 7 — Profit

**Stage verdict: Not verifiable (source-derived upper bound: at best break-even).**

The accounting loop is live and durable: information spend, freight, queue, dockage, penalties, receivables, cash and NAV all post through the ledger and are read by scoring. But the persona's specific claim — that *forecast accuracy* produces profit through report-day timing — has no measurement lane, and its only live price-information seam saturates at +1% regardless of accuracy. [source-verified / source-verified (arithmetic)]

## Evidence matrix

| Gate | Evidence | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | No single "profit" tool; reconciliation is across `get_value_of_information`, `get_forecast_calibration`, `get_marketing_plan`, `get_market_prices`, `get_observation`, `get_balance_sheet`, `get_cash_flow_statement`. All registered once and provider-visible. | `registry/info-value.ts`, `registry/info-economy.ts`, `registry/observe.ts`, `registry/finance-tax.ts` | source-verified |
| Reachable | All read tools phase `'*'`; balance-sheet/cash-flow reads available in M/A/E via `finance-tax.ts` orders 26–27. | `tool-catalog.md#Money and risk`; `registry.ts#availableToolsForState` | source-verified |
| Executed | Information spend posts `professional_fees`/`cash` (advice), `equipment`/`cash` (sensors) and expense cash debits (subscriptions); sale posts `crop_sales`/`cash`; freight, dock, queue and penalties debit `marketing`/credit `cash`; collections and receivables post once. | `info-advice.ts#628–647`; `info-economy.ts#393–398,554–558`; `markets-tool-sell-spot.ts#786–848`; `logistics.ts#1230–1246`; `engine/marketing-contracts.ts#323,832` | source-verified |
| Effective | `scoreFarmRun` recomputes NAV from posted balances and asset pricers; `bankruptcyReason` is authoritative; forced/holding basis selected from outcome. | `engine/scoring.ts#1291–1345`; `engine/finance.ts`/`engine/ledger.ts` | source-verified |
| Observable | `get_value_of_information.forecastCalibration` exposes MAE/RMSE/bias and a read-only `actual` price for the latest elapsed price forecast; `get_marketing_plan` exposes the coherence grade; `get_observation` exposes forecast count/spread and opportunities. | `info-value.ts#151–172`; `engine/observe.ts#4264–4272` | source-verified |
| Settled/durable | Double-entry ledger rejects unbalanced postings; `postCappedLiabilityOnce`, `payOrAccrue` style guards and once keys prevent duplicate settlement; snapshot hashes rederive state. | `engine/ledger.ts#postLedgerEntry`, `#assertLedgerBalanced`; `lat.md/finance#Once-only settlement keys` | source-verified |
| Repeatable/economical | A correct agent can repeat spot/elevator sales each season, and rejection paths are non-destructive. **No fixed-seed lane measures accurate vs inaccurate forecasts sold on a report day**; the named persona lane is a proxy that injects a caller-valued lot and calls only `end_phase`. | `validity/persona-lanes.ts#63–170,226–230`; `validity/runtime-reprobe.ts#13–50,66` | source-verified |

## Profit reconciliation (what actually changes NAV)

| Component | Source-derived effect | Evidence class |
|---|---|---|
| Market terminal | −12,000c cash; NAV adds back catalog cost via `sensorCapitalCents` (net ≈ 0 NAV, cash spent) | source-verified |
| `market_news` subscription | −24,000c cash, no residual NAV; waives $500 analyst visit, reduces lag 1 day, 0.65 multiplier | source-verified |
| Price advice visit | −50,000c unless covered (then 0); posts `professional_fees`/`cash`; stages signal | source-verified |
| Forecast submission | No cash, no ledger, no NAV effect; only descriptive calibration | source-verified |
| Marketing plan | No cash, no ledger, no NAV effect | source-verified |
| Report-day step | Up to ±180 bps on corn/soy/wheat quote; decays ~12%/day; indirectly changes sale cash | source-verified (arithmetic) |
| Advice price signal | Engine quote × bounded multiplier, cap 100 bps (1%); only live "information moves price" seam | source-verified |
| Spot sale | `crop_sales` income, `cash` debit/credit, lot consumed, freight/spread/dock/queue debited to `marketing` | source-verified |
| Elevator sale | Scale ticket, drying, shrink, grade/mycotoxin dockage, freight, once-only settlement | source-verified |
| Forward sale | Delivery penalties, receivables, collection/haircut, standing | source-verified |
| NAV | `scoreFarmRun` over holding/forced basis; all info spend is a real cost | source-verified |

## Source-derived economic bound (not runtime-probed)

Opening: 40 acres, corn base 500c/bu, reference ~180 bu/ac → ≈ 7,200 bu potential sale (APH basis; no claim about realized yield). [source-verified (arithmetic)]

- `market_analyst` accuracy 0.6, bias +0.10 (`engine/info-network.ts#113–121`). With market terminal (0.7) + `market_news` (0.65) + `adviceQualityMultiplier` = (0.6−0.1)×1 = 0.5, `fidelityMultiplier = max(0.15, 0.7×0.65×0.5) = 0.2275`; `stalenessMultiplier = 1` after the 1-day lag reduction. `adviceObservation` value ≈ truth×(1.10 ± 0.4×0.2275) = truth×[1.009, 1.191]. `adviceBoundedMultiplier` clamps drift to the published +100 bps cap (`engine/market-advice.ts#533–555`). **Every delivered price signal therefore pushes the sale price to +1%, independent of forecast accuracy.** [source-verified (arithmetic)]
- Maximum advice gain on 7,200 bu at 500c/bu ≈ 7,200 × 5c = 36,000c = $360. Information bundle cost = 12,000c + 24,000c = 36,000c = $360 (analyst visit waived). **Upper bound is exactly break-even; any yield shortfall, missed sale, extra visit or non-price topic makes it negative.** [source-verified (arithmetic)]
- The report-day step (≤1.8%) is observable from `get_market_prices` by any agent and is not caused by this persona's information purchase, so it cannot be counted as a forecast-driven edge. [source-verified]
- Without the bundle, a single analyst visit costs $500 against the same ≤$360 gain. [source-verified (arithmetic)]

This bound is **not** a runtime result and is not a claim that seed 1 or a generic reference run is profitable. It shows only that, on the shipped opening and published constants, the information-to-timing path has no positive accuracy-dependent margin.

## Findings in this stage

- **PFM-08 (High)** — no accurate-vs-inaccurate report-day lane. See `findings-and-fixes.md`.
- **PFM-10 (High)** — calibration is descriptive only (cross-stage).
- **PFM-11 (High)** — plan grade ignores outcome (cross-stage).
- **PFM-12 (High)** — bias-saturated advice cap and at-best break-even economics.
- **PFM-14 (Medium)** — runtime probe seams never touch the persona path.
- **PFM-17 (Low)** — persona lane horizon is 90 days, not the 365-day horizon claimed in its comment.
