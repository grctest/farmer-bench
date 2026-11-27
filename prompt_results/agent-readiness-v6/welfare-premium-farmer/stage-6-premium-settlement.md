# Stage 6 — Premium settlement (welfare-premium farmer)

**Stage verdict: Partially functional.** Product sales, culls, auctions and processor delivery apply a state-derived welfare multiplier and settle cash/receivables once; two different buyer floors can drift. No runtime probe; source-verified.

**Recorded context (not probed):** seed `1` example, `standard` ruleset, horizon 365 days.

## Evidence matrix

| Public tool/action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `sell_product` → `sellLivestockProduct` | product/grade aliases | `registry-livestock-sales.ts:356` | `welfarePremiumMultiplier` at :827; caller grade may only lower state grade | cash posting | `PRODUCT_PRICE_ARGS` ignored echo | source-verified |
| `process_livestock`, `cull_livestock`, auction, `send_to_processing` | actions | depth/processing layers | `processorDeliveryAcceptance` `livestock-processing.ts`, `processorPickupFromSale`, `auctionSale` | `livestockSaleGate` parity | refusal codes | source-verified |
| floors | constants | `livestock-health.ts:289` local `PROCESSOR_WELFARE_MINIMUM = 50`; `livestock-processing.ts:276` `DELIVERY_WELFARE_FLOOR = WELFARE_MINIMUM_STANDARD` | duplicated authority | — | — | source-verified |

## Complete trace

`welfarePremiumMultiplier(score)` is the single premium authority across product sale (`registry-livestock-sales.ts:827`), processor settlement (`livestock-processing.ts:771,854`) and observation (`observe-alerts.ts:2141`). `farmMeetsWelfareStandard` does **not** gate every outlet; instead each outlet uses the score-based multiplier and the common `livestockSaleGate`. WP-03: the processor pickup path checks a locally declared `PROCESSOR_WELFARE_MINIMUM` while delivery acceptance checks the canonical `WELFARE_MINIMUM_STANDARD`; both equal 50 today, but a future edit to one will desynchronize pickup from delivery.

## Findings raised in this stage

- **WP-03 (Low):** duplicated welfare floor constants.
