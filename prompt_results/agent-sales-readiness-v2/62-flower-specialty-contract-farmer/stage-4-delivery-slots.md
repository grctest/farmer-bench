# Stage 4 - Delivery slots

- Status: **works at booking; not enforced at settlement**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `markets-specialty.ts` slot validation (`:413-440`), slot reservation (`:881-890`), `src/farmbench/engine/markets.ts#ContractDeliverySlot` (246), `#ForwardMarketingContract` (274), `#contractPricingType` (248), callers `marketing-contracts.ts:740`, `:1122`, `advanced-systems.ts:1432`, `:1533`.

## What works

- A signed florist contract stores a `deliverySlot` chosen from the programme's published slots; an unpublished slot is refused with the published list (`:425-440`), and slot reservation requires both buyer and slot (`:881-890`).
- `ContractDeliverySlot` is a closed `morning|afternoon|evening` union on the forward contract record, and `contractPricingType` drives forward/HTA/min-price settlement elsewhere.

## What is broken

- The specialty settlement path never reads `contract.deliverySlot` - only quantity, documents, identity and grade matter - so a delivery outside the booked slot has no settlement consequence (the only slot-like consequence is the separate market delivery-miss penalty if a delivery booking exists).
- `contractPricingType` has no caller in the specialty path; a florist contract's pricing variant cannot change its settlement.
- There is no due-day check tying the slot to the delivery day.

## Fix

At settlement, compare the clock against the contract's delivery day/slot and apply a late or missed-slot charge (or buyer-standing hit) before paying the premium; if the recurring florist programme is meant to use forward pricing variants, read `contractPricingType` there.
