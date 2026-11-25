# Stage 2 — Ticket writing — spray-ticket writer

## Stage verdict

Partially functional.

## Scope

`spray_field` (`action=spray`, M/A/E) must accept `field_id`/`fieldId`, `product_id`/`productId`, `rate_l_ac`/`rateLPerAcre`, setup fields and `mapRef`, `bufferM`, `stopRule`, `rateCardId`, `readBack` with aliases; trace reservation, malformed-ticket rejection, blank-ticket behavior and `OK` versus `QUEUED`.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | `spray_field` in `fieldWorkToolEntries` `registry/field-work.ts:121`, M/A/E | Exposed | source-verified |
| Provider schema / fallback / aliases | `V3_HANDLER_ARG_KEYS` ticket keys feed `COMMON_TOOL_ARG_KEYS`/`ALL_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts`); `field_id`, `product_id`, `rate_l_ac` aliases | Admits all keys | source-verified |
| Dispatcher validation | `validateToolArgs` and `normalizeToolArgKeys` | Enforced | source-verified |
| Handler | `createSprayWorkOrder` `registry-work-orders.ts:888`; `extractSprayTicketFields` `:991` | Real handler | source-verified |
| Engine mutation | inventory draw rounds `rateLPerAcre * acres` to safe integer (`crop-operations.ts:474`) | Mutates | source-verified |
| Scheduler / Night caller | `maybeActivateCropWorkOrder` binds machine/operator or queues | Runs | source-verified |
| Persisted state / invariants | integer quantity invariant | Guarded | source-verified |
| Observation | proposed order alert naming `activate_work_order` | Observable | source-verified |
| Ledger / NAV / scoring | cost posted at completion | Settled | source-verified |

## Positive path

All ticket keys are admitted on both provider schema and dispatcher validation surfaces; a proposed order needs `activate_work_order` with a serviceable machine and a `sprayer_applicator`-qualified operator, and otherwise queues with an actionable `enablingTool`.

## Negative / guard path

A malformed ticket that fails validation returns `VALIDATION_ERROR`; fractional L rates are rounded before inventory draw (`crop-operations.ts:474`). A blank ticket is not explicitly priced as a blank: completeness feeds the drift multiplier, but a blank does not post a re-filing/rework cost (see S-01).

## Exact citations

- `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` (`:121`)
- `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` (`:888`)
- `src/farmbench/engine/spray-ticket-terms.ts#extractSprayTicketFields` (`:507`)
- `src/farmbench/engine/crop-operations.ts#applySprayWorkOrderCore` (`:474`)
- `src/farmbench/tools/input-schema-fallbacks.ts#V3_HANDLER_ARG_KEYS`

## Evidence labels

source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| S-01 | High | Blank/vague ticket has no re-filing/rework debit; `sprayTicketReworkHours` has no caller. |
