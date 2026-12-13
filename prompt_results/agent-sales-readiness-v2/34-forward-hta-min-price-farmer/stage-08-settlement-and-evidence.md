# Stage 8 - Settlement and evidence

**Question:** does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## What works (source-verified)

- **Cash:** contract deliveries post through `sellSpotLot` to `cash` (`src/farmbench/engine/marketing-contracts.ts:1260-1297`), the shortfall buyback posts cash out (`:1328-1372`), and force-majeure reconciliation posts cash out (`:1029-1049`). Roll/cancel fees post in `advanced-systems.ts:1360-1405`, `:1690-1755`.
- **Receivables:** `deferred_pay` deliveries post to `receivables` (`marketing-contracts.ts:1272`, `:1294-1296`) and are collected to cash on the payment day (`:840-921`). Receivables are a NAV bucket (`lat.md/scoring.md`, `NAV and outcomes`).
- **NAV:** cash and receivables feed `computeNav` (`src/farmbench/engine/scoring.ts:1063-1069`); inventory leaves at sale, so NAV moves with the realized price.
- **Standing:** sale reputation (`recordBuyerSale` at `marketing-contracts.ts:1449-1451`) and shortfall/default standing (`:1373-1448`) are persisted and priced.
- **Variants:** locked, spot, spread and floor all resolve as described in [stage-04-variant-pricing.md](stage-04-variant-pricing.md).

## What is broken or missing for an agent

### P34-09 - No 365-day evidence for the four variants

- The checked-in 365-day reference baseline (`docs/reference/scripted-year-baseline.json`, `scenarioSeed: 1`) has no forward/HTA/basis/min-price mechanic scenario and does not assert variant settlement.
- Unit coverage exists (`tests/unit/engine/markets-finance.test.ts`, `tests/unit/sales-tails-contracts.test.ts`, `tests/unit/engine/p0-contracts-integrity.test.ts`, `tests/unit/engine/markets-slot-depth.test.ts`) but this batch forbids running it, and `p0-contracts-integrity` contains an expectation the source does not satisfy (P34-05).
- The 365-day end-to-end behaviour is therefore **not re-probed**; it is argued from source.

### P34-04 / P34-03 consequences

- A `sample` lot can settle at the spot quote instead of the contract price ([stage-04-variant-pricing.md](stage-04-variant-pricing.md)).
- Moisture rejection can zero `deliveredQuantity` after real deliveries ([stage-05-moisture-gates.md](stage-05-moisture-gates.md)).

## What a fixed-seed probe would have to show (not run here)

1. Sign one of each variant and assert `get_contract_terms` reports the resolved `pricingVariant`.
2. Advance to delivery and assert the per-variant price: forward = locked offer; unpriced HTA = delivery spot; priced HTA = lock; basis = spot + basis; min_price = max(floor, spot).
3. Deliver a conforming lot and a `maxMoisturePct`-failing lot: the first posts cash/receivable, the second is excused with a notice and accurate receipt quantities.
4. Deliver a shortfall and assert the cash buyback equals `shortfall × (spot + scaled 15 c)`, the payable is either outstanding or absent, and the lien (if kept) blocks a sale.
5. Price an HTA and assert the lock fee is charged exactly once (or is absent from the fee menu).

## How to fix

- Charge or remove the HTA/basis lock fees (P34-01).
- Fix the moisture excuse bound and `deliveredQuantity` (P34-03).
- Record the sample-grade override (P34-04).
- Implement or delete buyer nonpayment (P34-05).
- Add the probe above as a reference scenario.

## Evidence

- Source symbols: `settleDueForwardContracts`, `computeNav`, `priceHtaContract`, `signForwardContract`.
- Checked-in artifact: `docs/reference/scripted-year-baseline.json` (`scenarioSeed: 1`, 365 days). Not re-generated.
- No dispatcher probe, test suite or live model provider was run (batch rules).
