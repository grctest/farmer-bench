# Stage 2 — Ticket writing (spray ticket, v4)

A complete ticket is now expressible through the public dispatcher; the v3 rejection is gone.

**Works (FIXED F-01).** `mapRef`/`map_ref`, `bufferM`/`buffer_m`, `rateCardId`/`rate_card_id`, `readBack`/`read_back` and `stopRule`/`stop_rule` are in `V3_HANDLER_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:195-204`), which is merged into both `COMMON_TOOL_ARG_KEYS` (`:268-269`, used by `fallbackArgKeysFor` at `:393-399`) and `ALL_TOOL_ARG_KEYS` (`:258-260`, used by `VALIDATION_ARG_KEYS` at `src/farmbench/tools/registry.ts:301-309`). The `spray_field` description now advertises all five (`src/farmbench/tools/registry/field-work.ts:197-198`). Seed-1 probe with all five fields returned `INSUFFICIENT_INVENTORY`, not `VALIDATION_ERROR`. `createSprayWorkOrder` calls `extractSprayTicketFields(input)` at `src/farmbench/tools/registry-work-orders.ts:990`.

**Limit.** The probe could not source herbicide inventory (`order_input` returned `UNKNOWN_ID`), so storage of all five fields in `effectData` is source-verified, runtime not re-probed.
