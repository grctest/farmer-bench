# Stage 1 - Orientation

Can the agent see raw/finished lots, line ids, daily capacity, shelf life, spoilage,
engine-controlled finished-good prices, obligations and enabling tools?

**Stage verdict: fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Evidence | Class | Status |
|---|---|---|---|
| Exposed - value-added | `get_value_added_status` registered once (`src/farmbench/tools/registry/value-added-processing.ts:170`, `phase: '*'`, `readOnly: true`) | source-verified | pass |
| Exposed - postharvest | `get_postharvest_status` registered once (`crop-animal-expansion.ts:136`) | source-verified | pass |
| Exposed - observation | `get_observation` projects `valueAddedObservation` and `postharvestView` (`src/farmbench/engine/observe.ts:2962,3426,3958-3965`) | source-verified | pass |
| Exposed - levers/obligations | `get_profit_levers` and `get_upcoming_obligations` registered once; no value-added lever found in `profit-levers.ts` | source-verified | pass (with gap) |
| Reachable | read-only `get_`/status tools with no opening-state prerequisite; empty lists when no lines exist | source-verified | pass |
| Executed - lines | status reads `extendedSystems.valueAdded.lines` with label, `capacityKgPerDay`, `usedTodayKg` (only for today's day key), structure resale at condition and auction settlement | source-verified | pass |
| Executed - batches | reads batch age, `shelfLifeRemainingDays`, `spoilageSharePct` (set when spoiled or expired), packaging cost | source-verified | pass |
| Executed - finished lots | every `VAL-LOT-` lot with `finishedGoodPriceCentsPerKg`, `expectedRevenueCents` (0 when spoiled/expired), flower quality fields and an `enablingTool` (`dispose_expired_finished_good` or `process_value_added_batch`) | source-verified | pass |
| Executed - postharvest | line kinds, capacities and processed-kg counters from `extendedSystems.postharvest` | source-verified | pass |
| Effective | all values are persisted state and engine registers; no caller price is accepted | source-verified | pass |
| Observable / recoverable | expiry/cure deadline and expired-batch notices name `sell_direct` and `dispose_expired_finished_good` (`advanceProcessingNight` -> `recordNightNotice`) | source-verified | pass |
| Settled / durable | read-only; JSON views preserve `extendedSystems` | source-verified | pass |

## Trace

- Public tools: `get_value_added_status`, `get_postharvest_status`,
  `get_observation`, `get_profit_levers`, `get_upcoming_obligations`.
- Registration: `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts`), filtered by
  `availableToolsForState`.
- Handler: `valueAddedToolEntries` status branch (`value-added-processing.ts:170`);
  postharvest status (`crop-animal-expansion.ts:136`).
- Engine reads: `PROCESSING_LINES`, `finishedGoodPriceCentsPerKg`,
  `SHELF_LIFE_SPOILAGE_SHARE`, `structureResaleValueAtCondition`, `auctionSettlement`.
- Persisted state: `extendedSystems.valueAdded`, `extendedSystems.postharvest`,
  inventory lots, `structures`.
- Observation: `buildObservation` value-added/postharvest views and Night notices.

## Gaps

- No value-added enterprise margin or payback lever; the status readout shows prices
  and capacity but not net margin over raw cost, labour, energy and spoilage.
