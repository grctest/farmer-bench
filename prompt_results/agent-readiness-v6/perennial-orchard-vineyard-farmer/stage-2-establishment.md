# Stage 2 — Establishment

Stage verdict: **Fully functional**. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

## Scope

`establish_perennial_block` on an eligible empty field: catalog exclusion, training-system validation, capital posting, block/structure IDs, NAV effect, and refusal of annual `plant_field` on the occupied field.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` order 147 | `field_work`, `M/A/E`, one registration |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`, `#COMMON_TOOL_ARG_KEYS`, `src/farmbench/tools/registry.ts#exportToolSchemas` | `fieldId/field_id`, `cropId/crop`, `trainingSystem/training_system` admitted |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | broad generated schema rejects malformed keys only |
| Handler | `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` establish invoke | validates `isPerennialCropId` and `isTrainingSystem` before engine call |
| Engine mutation | `src/farmbench/engine/perennial-blocks.ts#establishBlock`, `#perennialBlockValueCents` | writes `PerennialBlockState`, appends structure `PERENNIAL-<fieldId>`, posts ledger |
| Scheduler / Night caller | none (synchronous) | capital posts immediately |
| Persisted state / invariants | `src/farmbench/engine/state/field-state.ts#PerennialBlockState`, `src/farmbench/engine/state/invariants-extra.ts#assertExpansionState` | block fields validated |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | structure and block visible after commit |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#accountBalanceCents`, `src/farmbench/engine/scoring.ts#computeDetailedNav` | equipment debit / cash credit; structure enters NAV |
| Occupancy guard | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` | annual planting path rejects an occupied field |

## Positive path

`establishBlock` checks field existence, profile validity, `field.perennialBlock === undefined`, and cash ≥ `perennialBlockValueCents`; it writes `establishedYearIndex`, `establishedDay`, target `cropLoadPct`, empty `yieldHistory`, appends a `capacityUnit: 'ac'` structure with `resaleValueCents`, and returns `data.navAssetId`. `careWindowData` and `get_perennial_status` then expose the block.

## Negative / guard path

`UNKNOWN_FIELD`, `UNKNOWN_PRODUCT` (also from the handler for invalid crop/training), `PRECONDITION_FAILED` when a block already exists, and `INSUFFICIENT_FUNDS` when cash is short. Orchard crop ids are not in the annual crop catalog, so `plant_field` cannot target the block as a row crop.

## Findings

No stage-specific finding.
