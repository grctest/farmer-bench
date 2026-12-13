# Stage 9 - When to sell or cull, and price by grade

**Status: Fully functional at source level (source-verified).** Cull class is derived from persisted state, every live outlet runs the unified gate, and a caller cannot upgrade grade, class or price.

## Evidence matrix

| Claim | Public surface | Source symbol | Persisted state | Observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| Cull class derived (SCC, mastitis, yield, days open, age, condition, health) | `sell`, `cull_livestock`, `manage_processor_queue` | `livestock-cohorts.ts#cullClassForHerd` dairy branch (`dairy_cow` vs `prime`) | herd fields | cull advice | price | source-verified |
| Cull discount | sale | `registry-livestock.ts#CULL_CLASS_DISCOUNT.dairy_cow=0.6`; `cullPriceCurve`; `cullValueCents` | n/a | quote | proceeds | source-verified |
| Milk priced by earned grade/components | `sell_product` | `livestockSettlementMultiplier`, `settledMilkPricingFromLots`, `milkSccDiscountFactor` | lot quality | receipt | revenue | source-verified |
| Calf vs cull vs milk are distinct products | sale | `speciesForLivestockProduct` (`milk`, `beef-calf`, `cull-cow`), `CULL_PRODUCT_BY_SPECIES.dairy_cow='cull-cow'`, `weanedSaleProductId('dairy_cow')='beef-calf'` | inventory lots | product list | per-product price | source-verified |
| No buyer override of grade/components/price | sale | `ignoredCallerArgs` (scc, fat, protein, grade, premium...), `PRODUCT_PRICE_ARGS` refusal | n/a | `ignoredArgs` | engine price | source-verified |
| Withdrawal/quarantine/standstill unsellable | all outlets | `livestockSaleGate` order; `milkHoldStatus`; `liveHeadSaleGateBlock` | n/a | refusal codes | none | source-verified |
| Transport welfare applies to hauling | auction | `livestock-welfare.ts#transportWelfare` in `registry-livestock-depth.ts` | transport args | result | price multiplier | source-verified |

## Trace

The cull advice reads SCC, mastitis cases, lactation yield, days open, age and condition. The live cull outlet recomputes the quote and accepts only a more-discounted caller class; price-like arguments are echoed as ignored. Milk is a separate lot settlement that reads the collected lot's frozen quality. The sale gate (withdrawal, quarantine, standstill, milk hold, clinical sickness, deadstock, certificate) runs before any head or cash moves on live sales, and the milk hold is checked on milk sales.

## Findings

No new live-path finding in this stage. The cull age clock resets at calving (DC-11, stage 6), so "aged out" is hard to reach, but the yield/SCC/open-day cull reasons are state-derived and live.
