# Gate 5 - Persistent

**Verdict: PASS**

- Evidence class: source-verified.
- Condition, engine hours, odometer, resale basis and lay-up year are canonical machine fields and survive snapshots/replay (`src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`/`#parseSnapshotRow`; `src/farmbench/engine/state/invariants-extra.ts` validates machine bounds).
- `machineLaidUpForYear` compares the persisted `layUpYearIndex` to the current year so a prior-year lay-up cannot leave a phantom slot next season (`src/farmbench/engine/machinery.ts#machineLaidUpForYear`).
- Repair jobs and parts orders persist in the shop seam (`src/farmbench/engine/shop.ts`).
- Upkeep accrual totals are year-keyed and persist across the boundary.
- No service/condition reset at day 365 was found.
