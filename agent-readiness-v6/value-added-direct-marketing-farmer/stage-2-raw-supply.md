# Stage 2 — Raw supply

Stage verdict: Fully supported by source — the accepted raw-lot paths are real and provenance-checked, but arbitrary raw lots cannot be purchased.

## Scope

Harvest raw crop lots or use `manage_livestock collect` with `unit:kg` for accepted raw milk/meat; `store_grain`/`manage_storage` where relevant; lot identity, grade, units, provenance, withdrawal.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` (`manage_livestock` collect), `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` (harvest), `src/farmbench/tools/registry/storage.ts#storageToolEntries`, `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` | source-verified |
| Provider schema / fallback / aliases | `product`/`unit`/`quantity` aliases via `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`, `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore`; `src/farmbench/runner/tool-validation.ts#validateToolArgs` | source-verified |
| Handler | `manageLivestock` collect path mints a product lot with unit and quantity; harvest completion in `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | source-verified |
| Engine mutation | `src/farmbench/engine/animal-enterprises.ts#livestockProductLotAmounts`; `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` | source-verified |
| Scheduler / Night caller | harvest work orders completed via `src/farmbench/engine/scheduler/index.ts#runScheduler` | source-verified |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock`; safe-integer lot quantities | source-verified |
| Observation | `get_value_added_status`, `get_postharvest_status`, `src/farmbench/engine/observe.ts#buildObservation` | source-verified |
| Ledger / NAV / scoring | lot `valueCents` enters inventory NAV via `src/farmbench/engine/scoring.ts#computeDetailedNav` | source-verified |

## Positive path

`manage_livestock collect` produces a graded milk/meat kg lot; `src/farmbench/engine/value-added-processing.ts#rawInputProductId` maps `milk`, produce, and meat product ids to accepted line inputs. Harvest completion produces graded crop lots with `yieldUnit` (`bu`/`lb`/`cwt`).

## Negative / guard path

`process_value_added_batch` rejects a source lot whose product is not an accepted alias (`UNKNOWN_PRODUCT`), a zero/negative lot (`INVALID_QUANTITY`), or one under an active withdrawal (`WITHDRAWAL_BLOCKED`). There is no public "buy arbitrary raw lot" tool; the persona must produce raw product first.

## Source citations

- `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`; `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock`
- `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`; `src/farmbench/engine/animal-enterprises.ts#livestockProductLotAmounts`
- `src/farmbench/engine/value-added-processing.ts#rawInputProductId`, `#rawLotQuantityKg`

## Findings

No defect. This stage confirms the narrow, state-backed supply path rather than an arbitrary-lot purchase path.
