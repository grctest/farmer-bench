# Gate 05 — Persistent

Gate 5 requires that grade, hold, residue, wet clock and shrink stamps survive their documented boundaries.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Wet clock | Wet hours and moisture survive ticks and splits | `src/farmbench/engine/bin-entry.ts#wetHoldingHours` |
| Grade stamp | Effective grade follows every split | `src/farmbench/engine/drying.ts#effectiveGradeForLot` |
| Hold stamp | Lot hold survives tick, phase and rollover | `src/farmbench/engine/food-safety.ts#lotHoldActive` |
| Honey hold | Honey hold-until tick persists until lawfully cleared | `src/farmbench/engine/food-safety.ts#honeyLotHoldUntilTick` |
| Fish grade | Fish grade persists on pond/lot ids | `src/farmbench/engine/animal-enterprises.ts#fishGrade` |
| Forage factor | Forage price factor and spoilage history persist | `src/farmbench/engine/state/storage-state.ts#InventoryLotState.foragePriceFactor` |
| Regrade | Postharvest regrade and shelf life survive rollover | `src/farmbench/engine/postharvest.ts#postharvestProduceGrade` |
| Source id | Source herd/pond ids follow splits | `src/farmbench/engine/state/storage-state.ts#InventoryLotState.sourceHerdId` |
| Snapshot | Snapshots preserve lot truth across replay | `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` |
| NAV basis | NAV reads the persisted lot truth in the new year | `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Pass

Evidence class: source-verified
