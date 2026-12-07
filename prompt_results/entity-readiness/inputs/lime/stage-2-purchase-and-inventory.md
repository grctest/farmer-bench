# Stage 2: Purchase and inventory

Entity `lime`. Setup: seed 42 · current ruleset · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Purchase | `order_input` prices from the catalog and schedules delivery; lime arrives as `t` lots ([[../../../src/farmbench/engine/input-market.ts]]:906-919, 1097-1112). | source-verified |
| Cash once | Prepaid debit / cash credit, then inventory debit / prepaid credit (input-market.ts:920-932, 1076-1092). | source-verified |
| Integer units | `quantity` must be a positive safe integer (input-market.ts:616-622), so lime can only be bought in whole tons. | source-verified |
| Availability check | The lime handler sums delivered `t` lots and refuses if the request exceeds them ([[../../../src/farmbench/tools/registry-work-order-lime.ts]]:100-109). | source-verified |
| Consumption | Completion consumes `tonsPerAcre × acres` from `t` lots and throws if the request exceeds remaining inventory ([[../../../src/farmbench/engine/crop-operations.ts]]:657-693). | source-verified |
| Reservation | **None.** The availability check does not subtract tons already committed to open lime orders (registry-work-order-lime.ts:100-109). | source-verified |

## Trace

- Handler: `createLimeWorkOrder` (registry-work-order-lime.ts:27).
- Engine mutation: at booking only a work order; at completion the ton lots are decremented and the fertilizer/inventory ledger posted (crop-completion.ts:1689; crop-operations.ts:710-729).
- Observation: `INSUFFICIENT_INVENTORY` reports `requestedTons`/`availableTons` (registry-work-order-lime.ts:103-108).

## Findings

- **L-1 (High):** no reservation across open lime orders (see findings). This is the purchase/inventory gate that is missing.
- **L-7 (Low):** whole-ton purchase granularity forces over-buying when `rate × acres` is fractional.

## Stage verdict

**Partial.** Cash is debited once and tons reach inventory, but inventory is not reserved for already-booked orders.
