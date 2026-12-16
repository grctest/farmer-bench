# Gate 5 - Persistent

**Verdict: PASS**

- Evidence class: source-verified.
- Lot stamps survive tick/phase: `wetHoldingHours`, `heatDamageApplied`, `lotHoldUntilTick`, `grade`, `storageQuality` are canonical state fields; `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`/`#parseSnapshotRow` verify them on read.
- Splits and transfers: `src/farmbench/engine/storage-logistics.ts#transferGrainLot` keeps the quality record and clears only stale co-storage stamps; `#clearCoStorageStamps`.
- Year boundary: lot fields carry no day-365 reset; `src/farmbench/engine/state/invariants.ts` validates them regardless of year.
- Aeration rewrites the moisture copy with persisted equilibrium metadata, not a caller label (`#withAerationMetadata`).
- Residual Low note (F-05-02): `#clearWetClockIfDry` deletes the wet-holding history once dry; post-dry disclosure cannot show the prior wet exposure (heat damage remains as a separate stamp).
