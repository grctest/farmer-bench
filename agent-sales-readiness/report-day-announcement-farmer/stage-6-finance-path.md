# Stage 6 — Finance path

`createFinanceSystem`'s contribution to the announcement effect is a **real price-state mutation**, not a notice: `advanceMarketRhythmNight` rewrites `state.market.pricesCents` in the Night finance pass. Cash and receivables do not change at the report itself — they change when the agent subsequently sells at the stepped quote, through `sellSpotLot`'s balanced ledger posting. That downstream settlement is genuine and reaches NAV.

## What works

- The Night finance composer runs `advanceMarketRhythmNight(next, ctx.clock, ctx.seed)` and returns its state (`src/farmbench/engine/finance-system.ts:122-124`), so the mutated prices persist into the next day's state. [[lat.md/finance#Night settlement]]
- The mutation is a bounded additive step on real price numbers, clamped to a positive minimum (`Math.max(1, ...)`) at `src/farmbench/engine/market-rhythm.ts:98-104`; the committed test asserts `applied.market.pricesCents !== before` (`tests/unit/engine/market-rhythm.test.ts:41-56`).
- `sell_spot` derives its price from the same mutated market state: `counterpartySalePriceCents(state, COUNTERPARTY.elevator, marketCrop)` (`src/farmbench/tools/registry/markets.ts:200-205`) → `marketPrice(state.market, crop)` (`src/farmbench/engine/market-system.ts#counterpartySalePriceCents:819-833`) → `state.market.pricesCents[...]` (`src/farmbench/engine/markets.ts#marketPrice:325-327`). There is no independent "report notice" price; the announcement is the price.
- Settlement is a real cash/receivable effect: `sellSpotLot` debits `cash` or `receivables`, credits `crop_sales`, posts a balanced ledger entry, reduces the inventory lot, and updates `finance.cashCents` (`src/farmbench/engine/markets.ts#sellSpotLot:427-501`; [[lat.md/events-markets#Markets and prices]], [[lat.md/finance#Ledger]]). Graded pricing, drying fees, shrink, mycotoxin downgrade and certification premiums all fold into the same price before posting (`registry/markets.ts:376-484, 518-538`).
- Cash and receivables are explicit NAV inputs (`src/farmbench/engine/scoring.ts:205-207,220`; [[lat.md/scoring#NAV and outcomes]]), and buyer standing is persisted through `recordSaleReputation` and delivery-window deltas (`registry/markets.ts:539-543, 632-653`). [[lat.md/marketing-channels#Forward contracts and collections]]

## What is broken or missing for an AI agent

- **The price change is not self-settling.** No cash, receivable, NAV, or standing changes on the report night itself; the finance system only moves prices and appends a notice (`market-rhythm.ts:98-127`). An agent that watches the calendar but never calls a sale tool captures nothing. That is correct for a price signal, but it means "the finance path settles the announcement" is true only conditionally on an actual sale.
- **Exposure only exists where there is inventory.** With no grain at scenario start (`src/farmbench/engine/scenario.ts#INVENTORY:82-103`) and `sell_spot` rejecting empty inventory (`markets.ts:409-418`), the day-90 and day-190 reports cannot produce a cash effect for a first-year crop agent (F-02).
- **Friction can erase a small step.** Tool-layer spread/fee/slippage (`spotSaleFrictionCents`, `registry/markets.ts:544-578`) plus any drying/queue debits (`:390-424, 579-609`) are charged against proceeds; a 90–180 bps favourable step on a marginal lot may net to little or nothing after these charges. The engine does not report an "announcement capture" reconciliation.

## How to fix

- Add an auditable `reportCapture` field to the `sell_spot` result data showing `reportId`, `stepBps`, `spotBefore`, `spotAfter`, and `netCaptureCents` after friction, so an agent can tell whether timing a report actually paid.
- Add a seeded counterfactual test: sell the same lot on the evening after a favourable report versus a control day, and assert higher net cash and NAV in the report arm once friction is applied.
- Document explicitly (in [[lat.md/finance#Night settlement]] and the tool description) that reports move quotes only and settlement requires a sale tool call.

## Evidence

Source-verified: `finance-system.ts:122-124`; `market-rhythm.ts:98-127`; `registry/markets.ts:200-217,376-484,518-578`; `market-system.ts:819-833`; `markets.ts:325-327,409-418,427-501`; `scoring.ts:205-207,220`; `scenario.ts:82-103`; `tests/unit/engine/market-rhythm.test.ts:41-56`. Runtime dispatcher probe unavailable (environment EIO), see folder README.
