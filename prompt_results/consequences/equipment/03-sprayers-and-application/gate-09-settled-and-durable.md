# Gate 9 — Settled and durable

| Field | Value |
|---|---|
| Ledger symbols | `[[src/farmbench/engine/ledger.ts#postLedgerEntry]]`, `[[src/farmbench/engine/ledger.ts#postOnceKeyedLedgerEntry]]`; `[[src/farmbench/engine/compliance.ts#recordViolation]]`; `[[src/farmbench/engine/waste-system.ts#chargeWasteDuty]]` |
| Once keys | calibration waste notice id (`NOTICE-SPRAY-CALIBRATION-<y>-<d>-<order>`), fire/spill once keys |
| Evidence class | source-verified (waste notice guard) / unverified (rinsate fine duplication) |

Assessment: sprayer over-application waste is guarded by a notice id so it posts
once per order-day (`machinery-system.ts:1228-1252`). Fire/spill settle once.
Duplicate rinsate/fine posting was not traced to a once-key in this pass.
