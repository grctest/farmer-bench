# Stage 2 — Raw stem supply

Fixed setup: seed 42, ruleset `realism_v1`, opening "standard diversified farm", 365 days, runtime **not re-probed**.

Goal: `harvest_field` and `process_harvest_lot`; verify the actual public supply path for a stem raw lot, its grade, units, provenance and one-time consumption.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Yes | `harvest_field`, `process_harvest_lot` in the field-work registry | source-verified |
| Reachable | Yes | flower stand at flowering inside a cut window (`src/farmbench/engine/flower-contract.ts:130`) | source-verified |
| Executed | Yes | harvest mints a bunch lot (`src/farmbench/engine/crop-zones.ts:1131-1155`; whole-field `src/farmbench/engine/crop-completion.ts:1368`) | source-verified |
| Effective | Yes | lot carries flower grade and `storageQuality.flowerQuality`; unit `bunch` | source-verified |
| Observable/recoverable | Yes | cooling gate queues with `COOLING_REQUIRED` rather than failing silently (`crop-completion.ts:1445-1477`) | source-verified |
| Settled/durable | Yes | one-time consumption via `consumeInventoryQuantity` (`src/farmbench/engine/storage-logistics.ts:864`) | source-verified |
| Repeatable/economical | Yes | each cut is a separate lot | source-verified |

## Stage trace

- Tool/action: `harvest_field` (optionally zone-scoped), `process_harvest_lot`.
- Handler: harvest completion → `harvestToInventory`; postharvest `processHarvestLot` (`src/farmbench/engine/postharvest.ts:433`).
- Engine mutation: inventory lot creation; postharvest mints `*-GRADED` unique id and stamps a seven-day life (`POSTHARVEST_GRADED_SHELF_LIFE_DAYS`, `postharvest.ts:185`).
- Scheduler/Night: `runScheduler`; `advancePostharvestNight` (`postharvest.ts:676`).
- Persisted state/invariants: lot unit `bunch`, ornamental handling class.
- Observation/alert: `FLOWER_CUT_STATUS`; postharvest alerts.
- Ledger/NAV: lot value from reference price and grade discount.

## Notes

The raw product id is not missing: `cut_flowers` and `sunflower_flowers` are real product ids and `rawInputProductId` maps them to the line input `'flower'` (`src/farmbench/engine/value-added-processing.ts:228-254`). The prompt's "record the missing flower raw-input product id" lead is stale (see FV-05). The supply path is the bunch lot, not a grain lot.

**Result: functional.**
