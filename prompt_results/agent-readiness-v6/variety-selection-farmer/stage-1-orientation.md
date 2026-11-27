# Stage 1: Orientation — variety-selection-farmer

## Stage verdict

Partially functional (source-verified)

## Scope

`get_field_status` (`*`), `get_variety_ranking` (`*`), and `get_market_offers` (`*`): soil class, stone load, compaction, lime status, water, field history, registered ranking and destination prices. The ranking tool does not take a field or market destination.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `get_field_status` in `observabilityToolEntries` (`*`), `get_variety_ranking` and `get_market_offers` in `observeToolEntries` (`*`, read-only) | source-verified |
| Provider schema / fallback / aliases | Fallback keys include `fieldId`/`field_id`, `crop`/`cropId`/`crop_id`, `remainingGdd`, `frostRisk`; `providerVisibleTools` and `exportToolSchemas` emit all three | source-verified |
| Dispatcher validation | `validateToolArgs` applies the generated closed schema; `normalizeToolArgKeys` mirrors `field_id`/`crop_id` | source-verified |
| Handler | `get_field_status` builds a field row with `soilClass`, `stoneLoad`, `compaction`, `lime`, soil/water; `get_variety_ranking` calls `rankVarieties`; `get_market_offers` ignores args and lists spot/forward prices | source-verified |
| Engine mutation | None: all three are read-only projections | source-verified |
| Scheduler / Night caller | Not applicable; reads consume persisted field/market state at call time | source-verified |
| Persisted state / invariants | Field status reads `field.soil`, `field.stoneLoad`, `field.compaction`, `field.lime`; market reads `state.market` and catalog crops | source-verified |
| Observation / alert | `buildObservation` and `fieldDecisionProjection` carry field alerts; ranking is only on demand | source-verified |
| Ledger / NAV / scoring | No settlement effect from reads | source-verified |

## Positive path

An agent reads field stress and history from `get_field_status`, requests a ranking for a crop, and reads destination prices from `get_market_offers` separately, then combines the three itself.

## Negative / guard path

An unknown crop yields `UNKNOWN_CROP` from the ranking tool; a missing field id yields a validation error from `get_field_status`. Omitted ranking inputs fail before any ranking is produced (H-56-2), and no field or destination is passed to the ranking (by design).

## Exact source citations

- src/farmbench/tools/registry/observability.ts#observabilityToolEntries#get_field_status
- src/farmbench/tools/registry/observe.ts#observeToolEntries#get_variety_ranking#get_market_offers
- src/farmbench/engine/varieties.ts#rankVarieties
- src/farmbench/engine/observe.ts#buildObservation

## Evidence labels

**source-verified** for all traced rows; **historical** for prior audit leads. No row is **runtime-probed**.

## Stage-specific findings

- **H-56-2 (High)** — ranking inputs cannot be obtained from this read surface; see stage 2.
