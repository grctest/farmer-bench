# Stage 4 - Delivery slots

Does a booked `ContractDeliverySlot` bind the florist delivery to a real due day, with
`contractPricingType` driving the settlement variant?

- Probe command (intended): `bun run farmbench smoke --seed 1`, sign with
  `deliverySlot: "morning", deliveryDay: 160`, then settle on day 100 and again on day
  161 in the "afternoon" slot and diff the ledger.
- Fixed seed: `--seed 1`.
- Observed ledger delta: **not re-probed** (source-only). The diff below is a source
  trace, not a run.

## Source symbols inspected

- `sign_specialty_contract` (`markets-specialty.ts:414-443` slot validation, :461-467
  due day/year, :492-517 contract fields, :518-535 scheduled booking).
- `settle_specialty_contract` - no read of `contract.deliverySlot` or
  `contract.deliveryDay` anywhere in :826-1650 (verified by search: only
  `specialtyContractDeadlines` :102-126 and `observe-alerts.ts:577-594` read them).
- `postSpecialtySettlement` cleanup at :1859-1871.
- `applyDeliveryWindowMisses` (`market-system.ts:1026-1134`, filter :1030-1033).

## Verdict: dead/missing

Works:

- Signing validates the slot against the published list (`morning`/`afternoon`) and
  rejects arbitrary slots with `VALIDATION_ERROR` and `acceptedSlots` (:427-443).
- The due day and year are persisted and surfaced as a deadline.

Broken:

- The booked slot and due day never gate settlement. A florist lot can be settled on any
  day, before or after the due day, in no slot at all, and still receive the full 18c
  premium; `contract.deliverySlot` is written but never read by any settlement path.
- The booking created at signing (`SPEC-DELIVERY-<contractId>`, :518-535) is never
  removed: `postSpecialtySettlement` removes only ids with the `SPEC-DELIV-` prefix
  (:1863), and `SPEC-DELIVERY-` does not start with `SPEC-DELIV-` (the next character is
  `E`, not `-`). The scheduled list grows for the life of the run.
- The miss detector requires `item.quantity > 1e-9` (market-system.ts:1030-1033); the
  signing booking has no `quantity`, so a missed florist window never lowers standing or
  posts the 8c/bu delivery-miss penalty that ordinary haul bookings get.

Fix:

- At settlement, require the contract's `deliverySlot` and a clock day inside the due
  window (or an explicit late tolerance); otherwise forfeit the premium and book the
  shortfall.
- Clear the `SPEC-DELIVERY-` booking on settlement (prefix match) and give it a
  quantity so `applyDeliveryWindowMisses` can price a missed window, or add a
  contract-aware miss handler.

Findings: F62-02, F62-03.
