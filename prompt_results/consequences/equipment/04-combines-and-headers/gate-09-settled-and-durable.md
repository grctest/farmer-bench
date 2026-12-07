# Gate 9 — Settled and durable

| Field | Value |
|---|---|
| Engine symbols | `[[src/farmbench/engine/harvest.ts#hasCombineLossApplied]]`, deterministic lot id `L-<order.id>`, `[[src/farmbench/engine/ledger.ts#postLedgerEntry]]` |
| Once keys | combine-loss stamp on the lot; fire/spill once keys; repair `lastRepairKey` |
| Evidence class | source-verified (idempotency) / unverified (snapshot replay) |

Assessment: the lot-level `combineLossApplied` flag plus deterministic lot id
prevents duplicate loss under completion/Night/replay. Snapshot replay itself was
not run.
