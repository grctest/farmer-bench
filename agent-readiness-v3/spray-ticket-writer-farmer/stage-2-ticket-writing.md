# Stage 2 - Ticket writing

**Question:** are required fields, precision fields, and completeness scoring exposed, reachable, and functional through `spray_field`?

## Intended behavior

`lat.md/compliance-trade#Documents and label constraints` points to `src/farmbench/engine/spray-ticket-terms.ts#sprayTicketCompleteness` as the score for spray records against stop rules. `lat.md/tool-domains#Work-order tools` says work-order handlers live in `src/farmbench/tools/registry-work-orders.ts`, and `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks` evaluates a ticket at creation. `lat.md/tool-domains#Schema fallbacks` says generated closed schemas are the contract native tool-callers see, and `validateToolArgs` enforces the dispatch schema. The persona's entire edge is the five precision fields in `SPRAY_TICKET_PRECISION_FIELDS`: `mapRef`, `bufferM`, `stopRule`, `rateCardId`, `readBack`.

## What works now

- `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` calls `extractSprayTicketFields(input)` at `:957`, refuses malformed tickets (`ticketRefuse`, `spray-ticket-terms.ts:392-399`), and spreads `sprayTicketEffectFields(ticketParsed.ticket)` into the work order's `effectData` at `:1115`. All five fields have typed parsers with snake_case aliases (`:505-548`, `:414-498`).
- `scoreSprayTicketInstruction` (`:125-140`) and `sprayTicketCompleteness` (`:65-102`) work in isolation. Seed-1 direct probe: a complete ticket scores `presentCount: 5, total: 5, complete: true, readBackConfirmed: true`; a blank ticket scores `0/5` with all five fields listed as missing.
- The `spray_field` tool description does advertise the optional ticket vocabulary (`src/farmbench/tools/registry/field-work.ts:178`), so a text-only agent reading descriptions knows to try.
- Creation-time label checks are real: the seed-1 probe recorded `spray_rainfast`, `spray_plant_back`, and `spray_label` violations plus `rainfast_not_met`, `plant_back_interval`, and `under_rate:1L/ac` warnings, and the Night inspection lottery fined two of them (4000c and 5000c).

## What is broken or missing now

1. **A complete ticket is rejected at dispatch (F-01, Critical).** The `spray_field` provider-facing `inputSchema` (`src/farmbench/tools/registry.ts:359-404`, `fallbackInputSchema:233-247`) is built from `fallbackArgKeysFor('spray_field')` in `src/farmbench/tools/input-schema-fallbacks.json`; that key list contains none of `mapRef`, `map_ref`, `bufferM`, `buffer_m`, `rateCardId`, `rate_card_id`, `readBack`, or `read_back`. The dispatcher validation schema (`validationSchemaFor(domain, true)`, `registry.ts:214-230,394-402`) uses the broad `VALIDATION_ARG_KEYS` union (`:294-303`), which also omits those four keys. Probe result for a full ticket: `VALIDATION_ERROR` with four "must NOT have additional properties" issues. Only `stopRule`/`stop_rule` is present in the validation schema (though not in the published `inputSchema`), so only that one field can reach the handler at all.
2. **Stored fields are write-only (F-02).** After creation, the seed-1 probe confirmed `effectData` contains `stopRule:{windKphMax:12}` for the accepted ticket and nothing for the blank order. Neither `sprayTicketCompleteness` nor any consumer reads it before settlement. `src/farmbench/engine/crop-operations.ts#applySprayWorkOrderCore` (`:450-753`) accesses only `rateLPerAcre`, `productId`, `nozzleId`, `pressurePsi`, `boomHeightM`, `waterVolumeLPerAc`, `tankMixIds`, `expiredStockOverride`, and `uncleanOverride`.
3. **Completeness is not surfaced to the agent after booking.** `get_work_orders` returns the work order record, but no tool returns a completeness score, missing-field list, or read-back confirmation. The `lift` computed by `sprayTicketAuditLift` (`spray-ticket-terms.ts:349-375`) is only reachable through a caller that never supplies tickets (F-10).
4. **Aliases are half-wired.** `extractSprayTicketFields` accepts `map_ref`, `buffer_m`, `rate_card_id`, `read_back`, `stop_rule`, but the schema rejects all but `stop_rule`; an agent following snake_case conventions gets a generic validation error rather than a per-field hint.

## Exact fixes

- Add a hand-written `inputSchema` for `spray_field` in `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` that declares all ten aliases with typed nested objects (`stopRule: { windKphMax, rainRisk }`, `readBack: { confirmed, day, operatorId }`), and set `validationInputSchema` to the same object so provider and dispatcher agree. Export a shared `SPRAY_TICKET_ARG_KEYS` from `src/farmbench/engine/spray-ticket-terms.ts` and use it in `src/farmbench/tools/input-schema-fallbacks.json` regeneration so the two surfaces cannot drift again.
- In `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder`, after `extractSprayTicketFields`, call `sprayTicketCompleteness(sprayTicketEffectFields(ticketParsed.ticket))` and return `data.ticketCompleteness` (present count, missing fields, readBackConfirmed) on the OK/QUEUED envelope so the agent gets immediate feedback.
- Add `get_spray_ticket_status(order_id)` to `src/farmbench/tools/registry/observe.ts#observeToolEntries`, returning the stored precision fields, completeness, and the parsed stop cutoff from `effectData`.
