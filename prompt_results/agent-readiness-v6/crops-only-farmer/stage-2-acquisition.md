# Stage 2 - Acquisition

Goal: seed/fertilizer/lime/crop-protection orders with catalog pricing, delivery ETA, inventory units, and no planting on undelivered seed.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `order_input`, `get_input_market` in `inputsToolEntries`; `marketInputQuote`/`scheduledInputEta` read helpers | committed-artifact |
| Reachable | pass | supplier resolved by `product.supplier_id`; stock caps and cash gate; seed refuge check at order time | committed-artifact |
| Executed | pass | order books cash and a scheduled `input_delivery`; delivery at morning tick of `dueDay` via `inputDeliveryEtaTick` | committed-artifact |
| Effective | pass | planting before delivery is a `NEEDS_INPUT_DELIVERY` rejection, not a silent no-op | committed-artifact |
| Observable / recoverable | pass | `pendingInputs` and `etaDay/etaYearIndex/etaTick` publish arrivals; `SEED_INVENTORY_SHORTAGE` names the plant order and `order_input` | committed-artifact |
| Settled / durable | pass | prepaid cash and inventory post once; supplier standing credited once per settled order | committed-artifact |

## Trace

- Tools: `order_input`, `get_input_market`.
- Owner symbols: `src/farmbench/engine/input-market.ts#placeInputOrder`, `#inputAvailability`, `#inputDeliveryEtaTick`; `src/farmbench/tools/registry/market-input-quote.ts#scheduledInputEta`.
- Night caller: delivery resolution on the tick.
- Invariants: input stock caps, non-negative quantities.
- Ledger/NAV: cash -> inventory.

## Findings

None. Source: `scheduledInputEta` returns null for a malformed due date instead of inventing a tick (lat.md marketing-channels#Scheduled input ETA).
