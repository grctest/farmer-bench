# Stage 4 — Delivery slots

Does a booked `ContractDeliverySlot` bind the florist delivery to a real due day, with `contractPricingType` driving the settlement variant?

**Verdict: advisory-only.** A delivery day is stored and only blocks settlement before that day; the slot is optional, is not compared at settlement, and is not a `ContractDeliverySlot` / `contractPricingType` path at all.

## Probe

```sh
PROBE_SEED=1 bun prompt_results/agent-sales-readiness-v2/62-flower-specialty-contract-farmer/probe-current.ts
```

Fixed seed: `1`, repeated at `2`. Cases `F_slot_and_day_unbound`, `G_no_slot_booked`, `P_year_index_ignored`, plus `A_honest` for the on-day control.

Observed ledger deltas:

| Case | Result | Cash delta |
|---|---|---|
| `F` booked day 200/morning, settle day 5 | `DELIVERY_WINDOW_NOT_OPEN` (enabling `end_day`) | **0** |
| `F` booked day 200/morning, settle day 250 with caller slot `afternoon` | `OK`; `slotConsumed: {buyer:'florist', slot:'afternoon'}`, `slotWalkIn: true` | **+6,680c** |
| `G` signed with no slot | `OK`; `contract.deliverySlot: null`; settlement `OK` | **+6,680c** |
| `P` signed day 200 for `deliveryYearIndex: 1, deliveryDay: 160`, settled year 0 day 250 | `OK` (year index ignored) | **+6,680c** |

## Source inspected

- `src/farmbench/tools/registry/markets-specialty.ts#sign_specialty_contract` (slot accepted but optional; `deliveryDay`/`deliveryYearIndex` stored)
- `src/farmbench/tools/registry/markets-specialty.ts#settle_specialty_contract` (`state.clock.day < contract.deliveryDay` only)
- `src/farmbench/tools/registry/markets-specialty.ts#postSpecialtySettlement` (slot counters in `marketSalePaths.directSales`)
- `src/farmbench/engine/markets.ts#ContractDeliverySlot`, `#contractPricingType`, `#ForwardMarketingContract` — live only in forward marketing contracts, not in `markets-specialty.ts`
- `src/farmbench/engine/marketing-contracts.ts#signForwardContract` (nearest verified owner of the slot/pricing-variant seam)

## Gaps / findings

- **F-03 (advisory-only)**: booked slot never constrains settlement; `deliveryYearIndex` is ignored; late delivery is accepted; caller-selected `deliverySlot` is accepted and only updates non-financial counters. The recurring florist programme should require a published slot at signing and match both due day/year and slot at settlement.
- **F-04**: a missed slot never charges shortfall (see stage 5).
