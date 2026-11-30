# Gate 05 — Persistent

Residual grade, hold, residue debit, wear and replacement history, and liability markers survive documented boundaries.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Residual grade | post-dry grade persists on lot | src/farmbench/engine/drying.ts#effectiveGradeForLot |
| Withdrawal hold | hold persists to countdown end | src/farmbench/engine/food-safety.ts#herdWithdrawalActive |
| Residue debit | field contamination persists | src/farmbench/engine/sprayer-hygiene.ts#contaminationFactor |
| Wear history | repair retains prior wear | src/farmbench/engine/machinery.ts#repairMachine |
| Yield history | block history survives removal choice | src/farmbench/engine/perennial-blocks.ts#recordBlockYield |
| Liability markers | duties persist to settlement | src/farmbench/engine/waste-system.ts#deadStockCompliance |
| NAV residue | signed residue bucket persists | src/farmbench/engine/scoring.ts#environmentalQualityBreakdown |
| NAV cap | bucket capped against runaway credit | src/farmbench/engine/scoring.ts#RESIDUE_NAV_BUCKET_CAP_CENTS |
| Snapshot proof | residual state round-trips | src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl |
| Invariant proof | invariants hold residual facts | src/farmbench/engine/state/invariants.ts#assertStateInvariants |

Verdict: Partial

Evidence class: source-verified with noted gap
