# Stage 5: Harvest and storage

Harvest → grade/moisture/dockage → storage/drying → spoilage, with integer lots and provenance.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Verified (doc) | `harvest_field`, `store_grain`, `manage_storage`, `store_root_crop`, `manage_harvest`. |
| Reachable | Partial | Bin capacity and dryer availability; not re-traced. |
| Executed | Verified (symbol) | `engine/drying.ts#estimateDrying` (`:144-193`) computes shrink, hours and fuel from engine rates; bin-prep multipliers and wet-clock clearing are implemented (`clearWetClockIfDry`, `:119-140`). |
| Effective | Partial | Output bushels use the moisture shrink formula `q*(100-m)/(100-target)`; drying cost uses the engine rate, not caller price. |
| Observable | Verified (doc) | Wet-bin spoilage/heating notices; grade-after-drying. |
| Settled | Partial | Fuel/energy posted on drying; storage decay reduces lots. |
| Repeatable | Verified | Per-lot storage caps and decay per tick. |

## Trace

- Public tool/action: as listed.
- Registration/availability: field-work / storage groups.
- Handler: `engine/harvest.ts#harvestToInventory`, `engine/storage-logistics.ts#storageCapacityAvailable`.
- Engine mutation: inventory lots, moisture, grade, wet-holding clock.
- Scheduler/Night caller: harvest order completion; Night bin spoilage.
- Persisted state/invariants: inventory lots, wet-holding hours.
- Observation/alert: spoilage/heating notices.
- Ledger/NAV: drying fuel/energy; inventory value.
- Source symbol: `src/farmbench/engine/drying.ts#estimateDrying`.
- Evidence class: source-verified (drying) + committed-artifact (harvest/storage).

## Verdict

Partially functional. Drying math is engine-owned and integer-safe; the full harvest→store→spoil loop was not executed.
