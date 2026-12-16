# Stage 2 — Ticket writing

**Verdict: partially functional.** All ticket fields and aliases are accepted and persisted; malformed tickets are refused, but a blank ticket is equally valid.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `spray_field` accepts `field_id`/`fieldId`, `product_id`/`productId`, `rate_l_ac`/`rateLPerAcre`, setup fields, `mapRef`, `bufferM`, `stopRule`, `rateCardId`, `readBack` and snake_case aliases | source-verified |
| Reachable | pass | inventory, acres, label gates as in prompt 84; operator certs at activation | source-verified |
| Executed | pass | `extractSprayTicketFields` (`spray-ticket-terms.ts:526`) validates and `sprayTicketEffectFields` (572) persists into `effectData` | source-verified |
| Effective | partial | ticket fields feed drift and stop terms; completeness does not gate booking unless `ticketPolicy: strict` (SW-1) | source-verified |
| Observable | pass | `INCOMPLETE_TICKET` refusal lists missing fields in strict mode; malformed fields return `VALIDATION_ERROR` | source-verified |
| Settled/durable | pass | `effectData` persists with the order; inventory reserved at creation | source-verified |

## Trace

- Tool/schema: `spray_field` (`field-work.ts:370-381`) with `schemaWithExtraArgs` zone properties.
- Handler: `createSprayWorkOrder` (`registry-work-orders.ts:1791`).
- Ticket parse: `extractSprayTicketFields`; `parseSprayStopRule`; `parseSprayReadBack` (478).
- Strict scoring: `scoreSprayTicketInstruction` (`spray-ticket-terms.ts:132`) called only when `ticketPolicy === 'strict'` (`registry-work-orders.ts:1919-1935`), and `withStrictTicketPolicy` stamps the order.
- Engine mutation: work order with effect data; `OK` when resources bind, `QUEUED` when inventory or resources are short.
- Scheduler/Night: `maybeActivateCropWorkOrder` → `activateOperationWorkOrder`.
- Observation/alert: refusal codes.
- Ledger/NAV: product inventory drawn at execution.
- Symbols: `SPRAY_TICKET_PRECISION_FIELDS` (33).

## Notes

Malformed tickets (bad buffer type/negative, malformed stop rule, malformed read-back) refuse with `VALIDATION_ERROR` before any state change. Blank tickets are explicitly allowed by the comment and code ("blank tickets book and run untouched"), which is T-01/SW-1.
