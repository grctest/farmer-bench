# Gate 9 — Settled and durable

| Field | Value |
|---|---|
| Ledger symbols | `[[src/farmbench/engine/ledger.ts#postLedgerEntry]]`, `[[src/farmbench/engine/ledger.ts#postOnceKeyedLedgerEntry]]` |
| Once keys | repair `lastRepairKey`; fire/spill once keys |
| Evidence class | source-verified (guards) / unverified (replay, rollover) |

Assessment: seed consumption, fuel and repair post through the shared ledger with
once-key guards for retryable repair/fire/spill. Duplicate completion of a plant
order double-consuming seed was not re-probed; the haul path has an explicit
idempotent receipt key (`haulReceiptLotId`) but I did not confirm an equivalent
for planting.
