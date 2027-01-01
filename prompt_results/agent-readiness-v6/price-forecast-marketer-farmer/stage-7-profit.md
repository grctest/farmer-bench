# Stage 7 — Profit

Goal: reconcile information spend, forecast/plan records, actual sale price, freight/queue/dockage, receivables, cash and NAV across accurate, inaccurate and no-information controls; separate timing support from persona economics.

## Gate summary

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | Accounting views are public: `get_balance_sheet`, `get_cash_flow_statement`, `get_nav_breakdown`, observation ledger/cash, `get_forecast_calibration`, `get_marketing_plan`. `source-verified`. |
| Reachable | pass | all require no prerequisites; `get_nav_breakdown` and reports are phase-free reads. `source-verified`. |
| Executed | pass (source path) | every cash movement goes through `postLedgerEntry`; NAV goes through `computeNav`; final score through `scoreFarmRun`. `source-verified`. |
| Effective | pass | information spend hits cash and expense accounts; sales credit `crop_sales` and debit cash/receivables; fees debit `storage`/`marketing`; receivables collect via `settleDueCollections`; sensor cost is capitalised into the `sensors` NAV bucket. `source-verified`. |
| Observable / recoverable | pass | ledger memos name the source/signal/ticket; `buildObservation` exposes cash, ledger, payable wall; `get_nav_breakdown` shows buckets; `get_forecast_calibration` exposes accuracy separately. `source-verified`. |
| Settled / durable | pass | postings use stable once keys (`DEFERRED-PAY:<id>`, `elevatorSettlementTicketId`), ledger balance invariant; NAV is recomputed from state, not a counter. `source-verified`. |
| Repeatable / economical | **not verifiable** | no fixed-seed 365-day run; `scoreFarmRun` has no forecast-accuracy reward; the accurate/inaccurate/no-info control is not modelled in any lane (PFM-02, PFM-08). |

## Trace / reconciliation

| Money item | Authoritative source | Ledger posting | Evidence |
|---|---|---|---|
| Advice purchase | `get_advice` → `visitCostCents` (after subscription waiver) | `professional_fees` debit / `cash` credit; owner hours charged | source-verified |
| Sensor purchase | `buy_sensor` → catalog `costCents × quantity` | `equipment` debit / `cash` credit; sensor becomes a `sensors` NAV asset at catalog cost until lifetime expiry (`sensorCapitalCents`) | source-verified |
| Subscription purchase | `subscribe` → catalog `costCents` (365-day term) | `professional_fees` debit / `cash` credit; no refund on cancel | source-verified |
| Spot sale | `sell_spot` → `sellSpotLot` engine quote (grade, standing, advice ±1%) | `cash` (or `receivables`) debit net revenue; `storage` debit drying; `crop_sales` credit gross; `marketing` debit friction and queue idle | source-verified |
| Spot delivery miss | `applyDeliveryWindowMisses` at Night | `marketing` loss / `cash` credit 8 c/bu (`DELIVERY_MISS_PENALTY_CENTS_PER_BU`), standing docked | source-verified |
| Elevator settlement | `settle_elevator` → `destinationRealizedPriceCents`, ticket + `settlementCashReconciliation` | balanced ledger; reconciles advertised ticket net to posted cash or returns `SETTLEMENT_RECONCILIATION_FAILED` | source-verified |
| Forward contract delivery | `settleDueForwardContracts` at Night | `cash`/`receivables` vs `crop_sales` and buyback/fee postings; shortfall penalty; deferred-pay receivable collected later | source-verified |
| Direct sale | `sell_direct` → `directSalePriceCents`, `directLabourCostCents` | channel proceeds to cash, labour to expense; standing adjusted | source-verified |
| Receivables collection | `settleDueCollections` | `cash` debit / `receivables` credit | source-verified |

### NAV and scoring

- `src/farmbench/engine/scoring.ts#computeNav` = `cash + inventory + machinery + structures + livestock + apiary + growingCrops + perennialStands + land + receivables + prepaidExpenses + coopEquity + automationAssets + sensors + waterRights + margin + ecosystemCredits + environmentalQuality + npcCapacityAdjustment + certificationNavCents − debts` (per `navCore`/`navAssetTotalCents`).
- `src/farmbench/engine/scoring.ts#scoreFarmRun` computes opening and terminal holding and forced-liquidation bases; `profitCents = terminal.total - opening.total`; bankruptcy overrides outcome to `bankrupt`/forced basis.
- Liabilities (`operating_line`, `term_loan`, `accounts_payable`) reduce NAV via `navCore`.
- The information spend therefore shows up as: cash down (professional fees, subscriptions), sensor asset up (sensor cost), and no change from forecast/plan records.
- **Forecast accuracy is absent from NAV and profit.** `forecastCalibrationReport` is not imported by `scoring.ts`. Marketing-plan coherence is not imported by `scoring.ts`.

### Accurate vs inaccurate vs no-information controls

- There is no built-in control lane. A source search of `forecastCalibrationReport` yields only `info-economy.ts`, `info-value.ts`, `persona-lanes.ts` (text label only) and tests. `forecast.forecastCalibrationReport` is **not** a settlement input.
- `persona-lanes.ts` defines `v6-price-forecast-timing-farmer` as a **proxy** (`proxy: true`): `transform` seeds a `CF-PERSONA-LOT` with `valueCents` 150,000 (careful) vs 20,000 (control); `steps` is a single `end_phase`. It does not submit forecasts, enable/step report days, or sell on a report day. So the persona's claimed accuracy edge is not measured.
- The only information→settlement bridge is `adviceSalePriceMultiplier` in `sell_spot`: a delivered `price` signal moves the engine quote toward the signal but is capped at 100 bps (`ADVICE_SALE_PRICE_CAP_BPS`). That is timing support, not forecast accuracy.

## Gaps / notes

- **PFM-02 (High, open):** accuracy is a purely descriptive score; high accuracy yields no cash, terms or NAV benefit. This is the central economic defect for this persona (source-verified impossibility of the claimed edge).
- **PFM-08 (High, open):** no fixed-seed lane compares accurate vs inaccurate forecasts sold on a report day. The only persona lane is a proxy lot-value seed.
- `sensorCapitalCents` capitalises sensors at cost until lifetime expiry, so sensor purchases are near NAV-neutral at purchase and then expire — they reduce liquidity but do not register a loss while active.
- The persona cannot monetise forecast accuracy via forward contracts, basis signals, HTA or min-price, because those read only `adviceBasisLockDecision`/`adviceHtaDecision` (paid advice), never `forecastCalibrationReport`.
- Economic viability conclusion: **not verifiable** from source alone; source shows no forecast-accuracy payoff.

## Evidence matrix summary

| Sub-check | Result | Class |
|---|---|---|
| Information spend is posted and priced | yes (`professional_fees`, `equipment`) | source-verified |
| Sale price / fees / queue / dockage reconcile to ledger | yes (settlement ticket reconciliation) | source-verified |
| Receivables created and collected | yes (`settleDueCollections`) | source-verified |
| NAV includes cash, inventory, receivables, sensors, debt | yes (`computeNav`) | source-verified |
| Forecast accuracy affects profit/NAV | **no** (PFM-02) | source-verified |
| Accurate vs inaccurate vs no-info control exists | **no** (PFM-08) | source-verified |
| 365-day fixed-seed result | not run | — |

## Post-remediation status (2026-12-31)

PFM-02 and PFM-08 are implemented and verified: forecast accuracy earns a bounded `sell_spot` adjustment (`forecastSkillBps`, max 100 bps, inside the 300 bps advice cap) and the fixed-seed accurate-vs-inaccurate persona lane produces a positive NAV delta (50 cents on seed `3`). A full 365-day live provider run was still not executed.

