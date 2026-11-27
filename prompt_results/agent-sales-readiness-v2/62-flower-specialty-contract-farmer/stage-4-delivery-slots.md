# Stage 4 — Delivery slots

Intent: a booked `ContractDeliverySlot` binds the florist delivery to a real due day with a pricing variant (`lat.md/marketing-channels#Forward contracts and collections`, `lat.md/events-markets#Contracts and futures`).

**Probe:** `bun src/farmbench/cli.ts run --seed 1`, five attempts, seed 1. **Observed ledger delta:** none observable (injected `EIO`). Source-verified below.

**Source symbols inspected:** `ForwardMarketingContract`/`ContractDeliverySlot`/`contractPricingType` (`engine/markets.ts:142-187`), `specialtyProgrammeDeliverySlots` (`engine/specialty-contracts.ts:1007-1015`), slot validation (`tools/registry/markets-specialty.ts:453`, `:538`), `specialtyProgrammeRecurring` (`:1018-1026`).

- `markets.ts:142` defines `contractPricingType` as the variant classifier; `ContractDeliverySlot` (`:~160-177`) carries due day and slot; `ForwardMarketingContract` carries `capacityBu`, `maxMoisturePct`, `committedQuantity` (`:180-187`).
- The florist terms row publishes `deliverySlots: ['morning','afternoon']` and `deliveryDay: 160`; the sign tool restricts a recurring florist buyer to those slots (`markets-specialty.ts:453`) and sets the settlement unit to `bunch` (`:538`).
- `settledLotPriceCents` (`engine/market-sale-paths.ts:205-290`) is the payable-price authority used by the specialty settlement tool (`markets-specialty.ts:1299`); it caps a booked lot value at the graded engine quote.

**Finding:** the prompt-cited `contractFallbackPriceCents` (`market-sale-paths.ts:102-104`) has one caller — a read-only quote readout at `tools/registry/quotes.ts:382` — so the fallback factor is observable but never applied by the contract sale tool (F-01, advisory-only). No named rejection from a missed slot is driven by this helper.

**Verdict:** `works` for slot binding and pricing variant; `advisory-only` for the cited fallback helper.
