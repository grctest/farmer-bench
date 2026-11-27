# Stage 2 — Raw stem supply (flower value-added)

**Stage verdict:** Not functional. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

**Scope:** `harvest_field` and `process_harvest_lot`; the actual public supply path for a stem raw lot, its grade, units, provenance, and one-time consumption. Record the missing flower raw-input product id as a finding.

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries:108`; `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries:63` | source-verified | Harvest/postharvest registered once. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas:802`; `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME:226` | source-verified | No stem product key. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool:832` | source-verified | `UNKNOWN_ID` on bad lot. |
| Handler | `src/farmbench/engine/crop-completion.ts#applyHarvestCompletion:1209`; `src/farmbench/engine/postharvest.ts#processHarvestLot:370` | source-verified | Grain-style harvest and lot grading. |
| Engine mutation | `src/farmbench/engine/postharvest.ts#lotQuantityKg:166`, `#kgToLotUnit:197`; `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity:481` | source-verified | Native-unit kg conversion; one-time consumption. |
| Scheduler / Night caller | `src/farmbench/engine/scheduler/index.ts#runScheduler:599`; `src/farmbench/engine/postharvest.ts#advancePostharvestNight:532` | source-verified | Orders run; graded lots age. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants:102`; `src/farmbench/engine/state/invariants-extra.ts#assertHistoryAndGradedLots:1910` | source-verified | Unique ids; dated graded stamps. |
| Observation | `src/farmbench/engine/observe-alerts.ts#postharvestAlerts:1448` | source-verified | — |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry:141` | source-verified | Postharvest labor/energy cash. |
| Shelf life | `src/farmbench/engine/postharvest.ts#POSTHARVEST_GRADED_SHELF_LIFE_DAYS:136` (=7) | source-verified | Generic graded window; no stem lot. |

## Positive path

For a catalog crop, `applyHarvestCompletion:1209` mints a provenance lot, `processHarvestLot:370` grades it with correct native-unit→kg conversion (`lotQuantityKg:166`, historical bug closed), and `consumeInventoryQuantity:481` consumes once. A positive-quantity `*-GRADED` lot is real.

## Negative / guard path

There is no stem raw lot: no flower crop id (`schemas.ts:43-59`), no stem unit (`storage-state.ts:39`), and no raw-input alias for stems (`value-added-processing.ts#rawInputProductId:181` accepts only `milk`, produce ids, and meat ids). The postharvest graded lot carries a generic produce grade `A` (`POSTHARVEST_LINES:29`), not a stem grade. The generic path cannot name a flower raw input, so no stem-to-bouquet supply chain exists.

## Findings

- **FV-01 (Critical):** add a flower raw-input product id and alias at `src/farmbench/engine/value-added-processing.ts#rawInputProductId:181` and the `PRODUCE_INPUT_IDS` set at `:155-165`; see [findings-and-fixes.md](findings-and-fixes.md).
