# Stage 2 — Ticket writing

`spray_field` must accept the field/product/rate/setup and ticket arguments, handle inventory reservation and malformed tickets, and distinguish `OK` from `QUEUED`.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `spray_field` once, phase `M/A/E` (`src/farmbench/tools/registry/field-work.ts:352-363`) |
| Reachable | Pass | `field_id`/`fieldId`, `product_id`/`productId`, `rate_l_ac`/`rateLPerAcre`, setup, `mapRef`, `bufferM`, `stopRule`, `rateCardId`, `readBack` (`src/farmbench/engine/spray-ticket-terms.ts:528-571`) |
| Executed | Pass | `extractSprayTicketFields` rejects malformed values with `VALIDATION_ERROR` before any mutation (`registry-work-orders.ts:1918-1919`) |
| Effective | Partial | blank tickets book and run identically unless `ticketPolicy=strict` (finding T-01) |
| Observable | Pass | `OK` vs `QUEUED` (insufficient inventory, `enablingTool: order_input`), `INCOMPLETE_TICKET` in strict |
| Settled | Partial | inventory reserved on booking; ticket fields persisted on the effect |
- **Repeatable** | Pass | duplicate-spray window refuses an identical pass within 7 days |

## Per-stage trace

- **Tool / schema:** `spray_field` (`field-work.ts:352`); fallbacks include `rateLPerAc`, strict aliases (`src/farmbench/tools/input-schema-fallbacks.ts:242`).
- **Registration / availability:** `fieldWorkToolEntries`.
- **Handler:** `createSprayWorkOrder` (`registry-work-orders.ts:2036`; ticket extraction at `:1917-1949`).
- **Engine mutation:** `createOperationWorkOrder` (`:2105`), optional auto-activation `maybeActivateCropWorkOrder` (`:2139`).
- **Scheduler / Night caller:** activation binds machine/operator; queued orders wait.
- **Persisted state / invariants:** `WorkOrderEffectData` fields `mapRef`, `bufferM`, `stopRule`, `rateCardId`, `readBack` (`spray-ticket-terms.ts:574-589`); inventory reservation.
- **Observation / alert:** response `warnings`; `INCOMPLETE_TICKET.data.missing` lists missing fields.
- **Ledger / NAV:** chemical cost posts on completion.
- **Source symbols:** `[[src/farmbench/engine/spray-ticket-terms.ts#extractSprayTicketFields]]`, `[[src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder]]`.
- **Evidence class:** source-verified.

## Key observations

- `ticketPolicy` defaults to `advisory` (`strictPolicyFromInput`, `registry-work-orders.ts:127-143`; call at `:1920`), so the `INCOMPLETE_TICKET` gate only runs when the caller asks for strict. All five precision fields are optional by design (`spray-ticket-terms.ts:523-527`).
- Malformed `stopRule`/`readBack`/`bufferM` refuse (non-numeric, negative, non-boolean confirmed), which is correct Clarkson-style fail-closed behavior for *malformed* tickets.
- A proposed order needs `activate_work_order` with a serviceable machine and a qualified operator (stage 6).

**Stage verdict: Partially functional.**
