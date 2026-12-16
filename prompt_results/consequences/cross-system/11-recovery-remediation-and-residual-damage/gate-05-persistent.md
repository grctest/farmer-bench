# Gate 5 - Persistent

**Verdict: PARTIAL**

- Evidence class: source-verified.
- Durable residual state: treatment/withdrawal records, heat-damage stamps, lower machine condition and hours, pest contamination flags, perennial yield history, liability markers; snapshots verify on read (`src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`/`#parseSnapshotRow`).
- **Gap F-11-01 (High)**: `clear_honey_residue` clears `chemicalResidueViolation` from a caller boolean (`src/farmbench/tools/registry/food-safety-residue-lab.ts#clearHoneyResidue` -> `src/farmbench/engine/food-safety.ts#clearApiaryResidueViolation`); the cleared state is persisted while the evidence for it is not.
- **Low F-11-02**: `src/farmbench/engine/drying.ts#clearWetClockIfDry` deletes the wet-holding clock/history on drying, so residual wet exposure is not disclosed after recovery (heat damage, if any, remains).
- No day-365 clearing of residual grade/hold/NAV was found.
