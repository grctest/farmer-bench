# Stage 5 — Bunch versus pound inventory (mixed flower + oilseed sunflower)

**Stage verdict:** Not functional. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

**Scope:** `harvest_field` for sunflower lots and a stem path for flowers; trace `consumeInventoryQuantity`, `lotQuantityKg`, `harvestedYield`, `isRootWeightUnit`; verify units stay integer and distinct and no `bu` fallback converts a bunch lot.

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries:108` (`harvest_field`); `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries:63` | source-verified | Registered once. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas:802`; `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME:226` | source-verified | No stem/bunch key. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool:832` | source-verified | Quantity integer validation. |
| Handler | `src/farmbench/engine/crop-completion.ts#applyHarvestCompletion:1209`; `src/farmbench/engine/postharvest.ts#processHarvestLot:370` | source-verified | Grain-style lot settlement. |
| Engine mutation | `src/farmbench/engine/yield.ts#harvestedYield:75`; `src/farmbench/engine/value-added-processing.ts#rawLotQuantityKg:196`; `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity:481`, `#isRootWeightUnit:74` | source-verified | Weight units only; kg converters for weight. |
| Scheduler / Night caller | `src/farmbench/engine/scheduler/index.ts#runScheduler:599` | source-verified | — |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants:102`; `src/farmbench/engine/state/invariants-extra.ts#assertHistoryAndGradedLots:1910` | source-verified | Safe-integer lots, but `unit` is a free string (`storage-state.ts:39`). |
| Observation | `src/farmbench/engine/observe.ts#buildObservation:2280` | source-verified | — |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun:968` | source-verified | One inventory pool, no dual-basis split. |

## Positive path

The pound/bushel side is real: `harvestedYield:75` computes weight/volume, `applyHarvestCompletion:1209` mints an integer lot, `isRootWeightUnit:74` and `rawLotQuantityKg:196` convert weight units, and `consumeInventoryQuantity:481` decrements once. `postharvest.ts#lotQuantityKg:166` now correctly converts native units to kg and back (older unit bug closed, historical).

## Negative / guard path

There is no stem path: no flower lot can be minted, `TOOL_ARG_KEYS_BY_NAME:226` has no stem/bunch key, and `kgToLotUnit:197` converts kg back only to `bu`/`lb`/`cwt`/`t`. `isRootWeightUnit:74` recognizes only `cwt`/`t`/`short_ton`. A `bu` fallback would convert a hypothetical bunch lot because the lot `unit` is a free string (`storage-state.ts:39`) with no enterprise tag — a shared path that cannot tell the products apart. Distinct integer units and no-cross-posting are therefore unsupported.

## Findings

- **MS-03 (Critical):** add `stem`/`bunch` units and enterprise-tagged lot provenance at `src/farmbench/engine/state/storage-state.ts#InventoryLotState:39`, `src/farmbench/engine/postharvest.ts#kgToLotUnit:197`, and `src/farmbench/engine/storage-logistics.ts#isRootWeightUnit:74`; see [findings-and-fixes.md](findings-and-fixes.md).
