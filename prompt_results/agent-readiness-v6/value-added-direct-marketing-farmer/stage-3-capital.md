# Stage 3 — Capital

Stage verdict: Fully supported by source — both line kinds validate catalog ids, post capital, add NAV-bearing structures, and enforce unique ids and daily capacity.

## Scope

`build_postharvest_line` and `build_processing_line`; catalog kind validation, capital postings, NAV-bearing structures, daily capacity, unique line ids, condition/resale value, and cash prerequisites.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` (`build_postharvest_line`); `src/farmbench/tools/registry/value-added-processing.ts#valueAddedToolEntries` (`build_processing_line`) | source-verified |
| Provider schema / fallback / aliases | `kind`/`lineKind` aliases in `src/farmbench/tools/registry/value-added-processing.ts#valueAddedToolEntries`; closed schemas via `src/farmbench/tools/registry.ts#exportToolSchemas` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore`; `src/farmbench/runner/tool-validation.ts#validateToolArgs` | source-verified |
| Handler | `isProcessingLineId(kind)` then `buildProcessingLine(state, kind, clock)`; postharvest handler validates line kind and cash | source-verified |
| Engine mutation | `src/farmbench/engine/value-added-processing.ts#buildProcessingLine`, `#PROCESSING_LINES`; `src/farmbench/engine/postharvest.ts#buildPostharvestLine` | source-verified |
| Scheduler / Night caller | line capacity counters keyed by `yearIndex-day` (`ValueAddedState.processedDayKey`), reset daily | source-verified |
| Persisted state / invariants | `MAX_PROCESSING_LINES = 6`; `src/farmbench/engine/state/invariants-extra.ts#assertValueAddedState` | source-verified |
| Observation | `get_value_added_status` / `get_postharvest_status` return owned lines and capacity | source-verified |
| Ledger / NAV / scoring | capital posts `equipment`/`cash`; structure `fullResaleValueCents` basis priced by `src/farmbench/engine/scoring.ts#computeDetailedNav` | source-verified |

## Positive path

A valid line kind posts capital, appends a structure with a resale-value basis, and creates a line with `capacityKgPerDay` from `PROCESSING_LINES`/`POSTHARVEST_LINES`. The line id is used by the processing handler.

## Negative / guard path

Invalid kind returns `UNKNOWN_PRODUCT`; insufficient cash returns `INSUFFICIENT_FUNDS`; exceeding `MAX_PROCESSING_LINES` returns a record-limit rejection. Condition-zero postharvest lines are rejected at processing time.

## Source citations

- `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES`, `#buildProcessingLine`, `#MAX_PROCESSING_LINES`
- `src/farmbench/engine/postharvest.ts#buildPostharvestLine`
- `src/farmbench/tools/registry/value-added-processing.ts#valueAddedToolEntries`

## Findings

No stage-specific finding.
