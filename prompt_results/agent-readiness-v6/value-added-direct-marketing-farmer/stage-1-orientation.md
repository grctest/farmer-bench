# Stage 1 — Orientation

Stage verdict: Fully supported by source — status, capacity, shelf life, prices, obligations, and enabling tools are exposed by registered read tools; runtime visibility was not probed.

## Scope

`get_value_added_status`, `get_postharvest_status`, `get_observation`, `get_profit_levers`, and `get_upcoming_obligations` as the discovery surface for raw/finished lots, line ids, capacity, shelf life, spoilage, engine-controlled prices, and prerequisites.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/value-added-processing.ts#valueAddedToolEntries` (`get_value_added_status`, phase `*`); `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` (`get_postharvest_status`); `src/farmbench/tools/registry/observe.ts#observeToolEntries`; `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries`; `src/farmbench/tools/registry/finance.ts#financeToolEntries` | source-verified |
| Provider schema / fallback / aliases | closed schemas via `src/farmbench/tools/registry.ts#exportToolSchemas`; fallback keys via `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`; `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore`; `src/farmbench/runner/tool-validation.ts#validateToolArgs` | source-verified |
| Handler | `get_value_added_status` projects lines, batches, and `VAL-LOT-` finished lots with `salePriceCentsPerKg` and `expectedRevenueCents` | source-verified |
| Engine mutation | none (read-only) | source-verified |
| Scheduler / Night caller | n/a for reads; `src/farmbench/engine/labor-system.ts#runNightDomainPasses` advances processing Night | source-verified |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts#assertValueAddedState`, `#assertExpansionState` | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` carries value-added/profit opportunities | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#computeDetailedNav` prices structures and inventory; `src/farmbench/engine/value-added-processing.ts#finishedGoodPriceCentsPerKg` is the price authority | source-verified |

## Positive path

`get_value_added_status` returns owned lines, batch records (including `spoiled`), and each finished lot's engine price and expected revenue (`src/farmbench/tools/registry/value-added-processing.ts#valueAddedToolEntries`). `get_postharvest_status` covers wash/pack/cool/grade lines. `get_profit_levers` lists prerequisite tools; `get_upcoming_obligations` exposes the payable wall.

## Negative / guard path

Read-only tools bypass phase mutation locks. Optional `valueAdded`/`postharvest` seams default to empty arrays, so a farm with no lines sees an empty status without crashing.

## Source citations

- `src/farmbench/tools/registry/value-added-processing.ts#valueAddedToolEntries`
- `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries`
- `src/farmbench/engine/value-added-processing.ts#finishedGoodPriceCentsPerKg`
- `src/farmbench/engine/observe.ts#buildObservation`

## Findings

No stage-specific finding.
