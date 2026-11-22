# Stage 8 — Settlement and evidence

The decisive question: does a fixed-seed 365-day year show the adjusted cost landing in cash, receivables, NAV or buyer standing, or is the coupling cosmetic? The **settlement is real** — the macro-adjusted unit price multiplies quantity, is posted to cash/prepaid, and later becomes an inventory lot — but the **evidence is not**: no observation, notice, reconciliation, scenario, or profitable reference year lets an agent or auditor prove that a commodity move produced a specific cash delta.

## What works

- Real cash movement: `placeInputOrder` computes `grossCostCents = unitPriceCents × fulfillable` (`src/farmbench/engine/input-market.ts:660`), `costCents` after discount/seed share (`:672-686`), checks cash (`:687-696`), and posts `prepaid_expenses` debit / `cash` credit (`:768-780`). `finance.cashCents` is then rebuilt from the ledger balance (`:817-820`), and `costCents`/`unitPriceCents` are echoed in the result (`:829-833`). [[lat.md/finance#Ledger]]
- Real inventory: the order schedules an `input_delivery` (`:754-767,822`), and `deliverDueInputOrders` (morning only, `:874`) books `inventory` debit / `prepaid_expenses` credit and creates the lot with `valueCents = order.amountCents` (`:901-937`). Its live caller is `market-system.ts:18,540`. Prepaid-in-transit is measurable via `inputOrdersInTransitCents` (`:965-968`).
- Sale side and buyer standing are real too: `sell_spot` settles graded lots through `sellSpotLot` (`src/farmbench/tools/registry/markets.ts:40,126-150`), and `recordSaleReputation` fires on settled deliveries (`logistics.ts:887`, `advanced-systems.ts:541`), with scores exposed in `Observation.reputation` (`observe.ts:518-523`). [[lat.md/marketing-channels]] [[lat.md/community-welfare]]

## What is broken or missing for an AI agent

- **F-04 — no macro evidence surface.** `commodityMovePct` and `unitPriceCents` exist only in the `order_input` result (`input-market.ts:833-838`). `Observation` (`observe.ts:444-612`) and `buildObservation` (`:667`) expose neither, there is no `macro_move` notice, and no NAV/reconciliation field attributes a cost delta to a beta. A 10% corn rally's cash impact cannot be observed after the fact without replaying tool-call memory.
- **F-05 — no scenario, driver, or profitable artifact.** A repository-wide search for macro coupling in `src/` finds only the comment at `input-market.ts:29`; there is no `macro_coupling` driver, scenario, or reference artifact. The committed year `docs/reference/scripted-year-baseline.json:14-45` reports profitCents −5,634,594 / −5,100,325 / −4,928,778 for seeds 1/2/3, `profitable:false` on all three, one harvested lot, and `README.md:3-7` plus [[lat.md/validity-evidence#Baselines]] explain that fixed costs/yields remain uncalibrated and no profitability floor is enforced. Even a perfect pass-through cannot move this year into profit.
- **F-01 consequence — half the settled cost is unmodified.** The cash posting is real, but for diesel/chemical/fertilizer it reflects only the commodity leg; the energy leg that the persona's "hard-coded zero energy leg" lens targets never reaches that posting.
- Runtime confirmation is unavailable: the intended `--seed 1` probe fails with `EIO reading ...` (F-09), so the cash delta is verified by source caller chains and the committed artifact, not by a fresh run.

## How to fix

1. Add a `macro` slice to `Observation` (`lastCommodityMovePct`, `lastPriceIndexQuoteCents`, `lastBetaAttributionCents`) and a `macro_move` alert with an enabling tool; reconcile the attributed cost in `get_financial_report`/NAV so the cash delta is auditable. [[lat.md/tools#Observations]]
2. Add a `macro_coupling` fixed-seed driver/scenario that buys an indexed input before and after a seeded commodity move and asserts the cash delta matches `base × (βc·Δcommodity + βe·Δenergy)`; publish its score band in `docs/reference/`. [[lat.md/validity#Publication gates]]
3. After calibration (F-03), enforce a published profitability floor in `scripts/check-reference-year.ts` and the V-gates so "turning a profit with a macro-aware sale" is a testable outcome rather than prose. [[lat.md/validity-evidence#Baselines]]

## Evidence

`input-market.ts:660,672-696,754-780,817-820,824-851,873-958,965-968`; `market-system.ts:18,540`; `markets.ts (registry):40,126-150`; `logistics.ts:887`; `advanced-systems.ts:541`; `observe.ts:444-612,667`; `docs/reference/scripted-year-baseline.json:14-45`; `README.md:3-7`. Runtime seeded probe unavailable (environment EIO), see folder README.
