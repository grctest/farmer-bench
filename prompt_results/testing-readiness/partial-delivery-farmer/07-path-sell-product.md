# Delivery path: livestock product outlet (`sell_product`)

## Path

- Tool: `src/farmbench/tools/registry/markets.ts#sell_product` (line 1372).
- Handler: `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` (line 481).
- Products covered: eggs, milk, honey, wool, culled carcasses and other catalog `category: 'livestock'` lots; `channel: 'processor'` + `pickupDay` schedules a processor pickup.

## Relevant docs

- `lat.md/livestock-systems.md#Movement, processing, and reportables` — every live-animal and livestock-product outlet funnels through the authoritative gate; product and processor paths retain their market acceptance rules.
- `lat.md/community-welfare.md#Counterparty reputation` — blacklist and counterparty multipliers.
- `lat.md/finance.md#Ledger` — balanced sale postings.
- `lat.md/error-model.md#Validation boundaries` — malformed input and domain refusals return typed codes.

## Runtime probe (seed 1)

A traceable egg lot `L-EGG-PROBE` (`productId: 'eggs'`, `quantity: 60`, `unit: 'egg'`, `origin.herdId: 'H-001'`) was added to the probe state.

| Scenario | Call | Result | State change | Invariants |
|---|---|---|---|---|
| Blacklist (list) on processor | `sell_product { product: 'eggs', quantity: 12 }`, `blacklistedBuyers: ['processor']` | `ok: true`, `code: 'OK'`, `revenueCents: 331`, `netRevenueCents: 330` | yes — lot sold, cash increased | clean |
| Blacklist (band) on processor | same, `processor` score 0 | `ok: true`, `code: 'OK'`, `revenueCents: 331` | yes | clean |
| Processor pickup with list blacklist | `sell_product { product: 'eggs', quantity: 12, channel: 'processor', pickupDay: 5 }` | `ok: true`, `code: 'OK'` | yes | clean |
| Traceability control | lot without `origin.herdId` | `TRACEABILITY_INCOMPLETE` | unchanged | clean |
| Baseline (not blacklisted) | same call | `ok: true`, `code: 'OK'`, `revenueCents: 331` | yes | clean |

- [runtime-probed] The blacklisted processor sale is indistinguishable from the baseline sale; the buyer standing is not consulted.
- [source-verified] `sell_product`'s livestock branch never imports or calls `buyerStandingBlock`. `sellLivestockProduct` does not call `getBuyerStanding` either; it prices from catalog base price and welfare multiplier only.
- [source-verified] The `channel: 'processor'` pickup variant also skips processor standing; the only processor-related gate in the function is `processorPickupFromSale` inventory/booking state.
- [source-verified] There is no `buyerStandingBlock` occurrence anywhere under `src/farmbench/tools/livestock/` (grep: 0 matches).

## Value conservation on this path

- [runtime-probed] The accepted sale removed book value proportionally from the lot (12 eggs at 320/book value) and credited cash 331, with `assertLedgerBalanced` clean; no value mint through the inventory chain.
- [source-verified] `sellLivestockProduct` computes `valueRemoved` proportionally from the lot's `valueCents` and posts a balanced entry.

## Score effects

- A blacklisted processor receives product and pays 331 cents of revenue in the probe; the blacklist has no pricing or refusal effect on this path. [runtime-probed]

## Status

- Evidence class: `runtime-probed` + `source-verified`
- Outcome: **FAIL** — `sell_product` accepts a sale to a blacklisted processor (both list and band) and accepts a scheduled processor pickup. See finding F1 in [findings-and-fixes.md](findings-and-fixes.md).