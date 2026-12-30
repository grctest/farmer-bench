# Stage 09 — When to sell or cull, and price by grade

## Scope

Sell at 140 kg / ~120 d healthy, outside withdrawals; early vs late; cull
classification (aged sow, low condition); every outlet shares
`livestockSaleGate`; buyer cannot override grade/price.

## Evidence matrix

| Gate | Result | Evidence class | Notes |
|---|---|---|---|
| Exposed | Pass | source-verified | `manage_livestock action:sell`, `send_to_processing`, `cull_livestock`, `process_livestock`, `sell_product` |
| Reachable | Pass | source-verified | all phase-gated, herd present |
| Executed | Pass | source-verified | all outlets call `livestockSaleGate`; grade state-derived |
| Effective | Pass | source-verified | aged_sow cull (900 d lifespan / 0.4 replacement) pays 0.4×; condition factor; withdrawals/quarantine block |
| Observable | Partial | source-verified | cull quote has class/reason/monthsLate; no late-sale signal for swine |
| Settled & durable | Pass | source-verified | shared ledger; lot grade; movement rows |
| Repeatable | Pass | source-verified | each sale re-gates |

## Trace

| Layer | Detail | Symbol | Evidence |
|---|---|---|---|
| Cull class | `cullClassForHerd` swine: `aged_sow` at age≥900, BCS≤2, health<75, or open past 96 d; else `prime` | `livestock-cohorts.ts:1588-1635` | source-verified |
| Sale gate | clinical → working-animal → arrival standstill → disease quarantine → bought quarantine → material vector → radius → HPAI zone → withdrawal → certificate → deadstock → broiler maturity | `livestock-sale-gate.ts:494-830` | source-verified |
| Live outlet | `cullQuoteForHerd` = default weight/165¢ per kg × condition factor × cull class × procedure multiplier | `registry-livestock.ts:2625-2672`; `livestock-breeding.ts:120-160` | source-verified |
| Processor outlet | `send_to_processing` weight bounds, `processorDeliveryAcceptance`, welfare multiplier, transport, standing, certification | `markets.ts:1880-2500` | source-verified |
| Price override guard | `PRODUCT_PRICE_ARGS` ignored; `avgWeightKg`/`grade`/`minWeightKg` ignored in processing; unweighed swine rejected | `registry-livestock-sales.ts:481-560`; `markets.ts:2190-2230` | source-verified |
| Withdrawal/quarantine | sale gate returns `WITHDRAWAL_BLOCKED` / `QUARANTINE_BLOCK` / `STANDSTILL_BLOCK`; deadstock returns `DEADSTOCK_NOT_SALEABLE` | `livestock-sale-gate.ts` | source-verified |
| Ledger / NAV | `livestockSaleBookValueEntries`, proceeds booked to cash or receivables | `livestock-value.ts`; `markets.ts:2400-2460` | source-verified |

## Findings

- **SW-09 (Medium)** — `lateSaleFeedWaste` is set only in the broiler branch
  (`livestock-sale-gate.ts:824`), so late/overweight swine pay no feed-waste
  haircut and grade A.
- **SW-03 (High, economic)** — both the live and processor outlet pay less
  than the 30,000¢ acquisition cost.
- **SW-02 (High)** — sow/nursery role baselines not wired, so cull/sale
  outlet uses species-level baseline.

## Verdict

**Partially functional.** Culling, withdrawal/quarantine gating and shared
outlets are solid; late-sale and overweight pricing for swine are absent
(SW-09), and economics are inverted (SW-03).

