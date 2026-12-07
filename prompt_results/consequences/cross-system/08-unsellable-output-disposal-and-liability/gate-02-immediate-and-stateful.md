# Gate 02 — Immediate and stateful

The first effect changes persisted grade/hold/withdrawal/waste/policy/inventory state that
disposal and sale gates read.

| State | Persisted field | Reader | Evidence |
|---|---|---|---|
| Unsound grade | `lot.grade` in `UNSOUND_LOT_GRADES` | `lotGradeHoldQuarantineBlock` | source-verified `food-safety.ts:480-489,565-571` |
| Hold / quarantine | `lotHoldUntilTick`, `quarantined` | same block | source-verified `food-safety.ts:556-564` |
| Residue | `residueTestResult` | invariant + block | source-verified `state/storage-state.ts:181-187` |
| Egg contamination | `eggContaminationPct` | `eggLotContaminationShare` | source-verified `food-safety.ts:507-524` |
| Waste liability | spill record + posting stamp | `wasteLiabilityStamp` | source-verified `waste-system.ts:262-267` |
| Insurance | policy claim keys | `preventedPlantingPaidKey` | source-verified `insurance-engine.ts:425,464` |

Caller labels cannot clear these stamps. Verdict: **pass** (source-verified).
