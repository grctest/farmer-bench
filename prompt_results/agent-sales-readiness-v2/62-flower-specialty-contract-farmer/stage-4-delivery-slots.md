# Stage 4 — Delivery slots

**Stage verdict: works.** **Evidence: source-verified.**

Intent: `lat.md/marketing-channels.md#Marketing channels#Forward contracts and collections`.

- Probe command: `bun src/farmbench/cli.ts run --seed 1`; fixed seed 1.
- Observed ledger delta: none obtained (Bun absent); committed proxy delta 11,948c seed 3 (**committed-artifact**) does not separate booked-slot arms.
- Source symbols inspected: `engine/markets.ts#ContractDeliverySlot` (`:140`), `#contractPricingType` (`:142-148`), `#ForwardMarketingContract` (`:156-171`); `engine/marketing-contracts.ts:1028` (variant read) and `:635-639` (stored type); `engine/specialty-contracts.ts:962` (florist slots), `:949` (delivery day 160).

A booked slot binds a real due day and drives the pricing variant; no notice-only seam remains at this stage.
