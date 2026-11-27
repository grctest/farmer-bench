# Stage 2: ticket writing

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| spray_field schema aliases | spray_field action=spray | field-work.ts:147; M/A/E; single registration | `createSprayWorkOrder` reads fieldId/field_id, productId/product_id/product, rate aliases | Activation binds machine/operator or QUEUED | inventory reserved; work order persisted | `withActivationView` hints | work-order cost posting | fieldWorkToolEntries, createSprayWorkOrder, registry-work-order-activation.ts | source-verified |
| Ticket aliases admitted | spray_field | `mapRef`, `bufferM`, `stopRule`, `rateCardId`, `readBack` in description; `extractSprayTicketFields` parses aliases | `ticketParsed.ticket` forwarded into `sprayTicketEffectFields` | n/a | effect data on the work order | n/a | n/a | registry-work-orders.ts:1525,1707 | source-verified |
| Blank ticket behaviour | spray_field | All ticket fields optional | Books and runs untouched | Scheduler executes normally | spray effect recorded | n/a | standard costs posted | registry-work-orders.ts:1524 | source-verified |
| Inventory reservation | spray_field | Requires `crop_protection` product per L | `requestedL = rate * acres`; QUEUED on shortfall | queued order activation path | inventory lots | `enablingTool: order_input` on QUEUED | no cash before activation | registry-work-orders.ts:1562 | source-verified |

## Complete source trace

`spray_field` is a single field-work entry (field-work.ts:147) with the handler `createSprayWorkOrder` (registry-work-orders.ts:1411). It resolves field/product/rate aliases, validates setup bounds, parses the optional ticket via `extractSprayTicketFields`, and forwards `sprayTicketEffectFields(ticketParsed.ticket)` into work-order effect data. Inventory is reserved before booking; a shortfall returns `QUEUED` with `enablingTool: order_input`. A proposal that cannot bind machine/operator stays queued with `activate_work_order`, so the documented recovery path exists. Blank tickets are explicitly allowed (T-01).

## Stage findings

- T-01: blank tickets book; T-04: stated buffer is advisory.

## Evidence class note

All rows are **source-verified** against current `src/farmbench` unless a cell says **committed-artifact** or **historical**. No dispatcher probe was run for this audit (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
