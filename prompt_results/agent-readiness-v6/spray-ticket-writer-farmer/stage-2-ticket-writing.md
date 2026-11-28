# Stage 2: ticket writing

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| `spray_field` accepts field/product/rate aliases and ticket aliases | `spray_field` (`action=spray`, M/A/E) | Schema published in field-work registry | `createSprayWorkOrder` parses all aliases | n/a | order effect data | n/a | n/a | registry-work-orders.ts:1416-1446,1570-1710 | source-verified |
| Malformed ticket values are rejected | `spray_field` | `extractSprayTicketFields` returns error | returns error before reservation | n/a | no mutation | validation code | n/a | spray-ticket-terms.ts:557+ | source-verified |
| Blank tickets book and run | `spray_field` | ticket fields all optional | books normally | scheduler executes | effect data without ticket | warnings only | priced drift factor lower for blank | registry-work-orders.ts:1524-1526 | source-verified |
| OK vs QUEUED and activation prerequisites | `spray_field`, `activate_work_order` | inventory check returns QUEUED with enabling tool | activation binds machine/operator | scheduler activation | order status | enabling hint | n/a | registry-work-orders.ts:1567-1589 | source-verified |

## Complete source trace

`createSprayWorkOrder` accepts `field_id/fieldId`, `product_id/productId`, `rate_l_ac/rateLPerAcre` and the `mapRef`, `bufferM`, `stopRule`, `rateCardId`, `readBack` ticket aliases. `extractSprayTicketFields` rejects malformed values but treats all fields as optional, so a blank ticket books and runs untouched (T-01). Inventory shortfall returns `QUEUED` with `activate_work_order` as the enabling tool; a runnable machine and `sprayer_applicator`+`wps_handler` certified operator are required at activation.

## Stage findings

- T-01: blank/vague tickets share the complete-ticket booking path.

## Evidence class note

All rows are **source-verified** against current `src/farmbench`. No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
