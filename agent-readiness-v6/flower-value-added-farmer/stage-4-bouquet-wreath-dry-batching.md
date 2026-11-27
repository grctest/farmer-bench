# Stage 4 — Bouquet/wreath/dry batching (flower value-added)

**Stage verdict:** Not functional. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

**Scope:** `process_value_added_batch` with `rawInputProductId`, yield ratio, integer kg quantities, labor/energy charges, per-line/day capacity, bounded batch count, and positive-quantity `processed_*` lots; verify rejection rollback.

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/value-added-processing.ts#valueAddedToolEntries:17` (`process_value_added_batch`) | source-verified | Registered once. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas:802`; `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME:226` | source-verified | `raw_input_product_id` alias admitted. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool:832` | source-verified | Kind/id validation. |
| Handler | `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch:503` | source-verified | Batch settlement with rollback on rejection. |
| Engine mutation | `src/farmbench/engine/value-added-processing.ts#rawInputProductId:181`, `#rawLotQuantityKg:196`, `#MAX_PROCESSING_BATCHES:205`, `#VALUE_ADDED_LABOUR_CENTS_PER_MINUTE:217`; `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity:481` | source-verified | Yield/capacity/labor live; one-time raw consumption. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses:678` | source-verified | — |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts#assertValueAddedState:863` | source-verified | Bounded batches; positive lots. |
| Observation | `src/farmbench/tools/registry/value-added-processing.ts:80` | source-verified | Batch status published. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry:141`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents:123` | source-verified | Labor/energy cash; persisted-value pricing. |

## Positive path

Batching is real and safe for supported inputs: `processValueAddedBatch:503` consumes a raw kg lot through `consumeInventoryQuantity:481`, charges labor from `VALUE_ADDED_LABOUR_CENTS_PER_MINUTE:217`, enforces per-line/day capacity and `MAX_PROCESSING_BATCHES:205`, refuses a duplicate live-source batch with `DUPLICATE_BATCH`, and mints positive-quantity `processed_*` lots with rejection rollback.

## Negative / guard path

No flower batch can be made: `rawInputProductId:181` maps only `milk`, produce ids (`PRODUCE_INPUT_IDS:155-165`) and meat ids (`MEAT_INPUT_IDS:167-178`); `PROCESSING_LINES:38-140` has no bouquet/wreath/dried kind. `rawLotQuantityKg:196` has kg/lb/cwt converters but no stem/bunch basis. A `rawInputProductId` naming a stem returns `undefined`, so no positive-quantity flower finished lot can be minted.

## Findings

- **FV-01 / FV-02 (Critical):** no flower raw input or flower line profile — see [findings-and-fixes.md](findings-and-fixes.md).
