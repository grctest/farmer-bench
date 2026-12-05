# 97 Stage 7 — Spoilage and lineage

Seed `1` / single ruleset / 365d. Runtime not re-probed; **source-verified**.

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | Pass | `get_lot_provenance` (`registry/quotes.ts:595-651`), `record_chain_audit`/`get_chain_audit` (chain-audit seam), `sample_lot` (specialty sampling) |
| Reachable | Pass | Provenance tool phase `*`, read-only |
| Executed | Partial | `processValueAddedBatch` stamps `processedFromLotId` + batch `sourceLotId/sourceProductId` and records a chain-audit row (:784-785,848,876-883). Readout resolves the raw bunch lot **only if it still exists in inventory** (`quotes.ts:610-617`) — a fully consumed raw lot is removed (`storage-logistics.ts:882-883`), so the readout loses the flower lineage it promises (VA-09); the batch record itself persists |
| Effective | Pass | `traceabilityComplete` requires a non-empty `processedFromLotId`/origin (`food-safety.ts:382-405`); `finishedGoodSaleGate` blocks spoiled (`EXPIRED_PRODUCT`) and untraceable lots at every outlet (stage 6) |
| Observable | Pass | Spoiled batches surface in `get_value_added_status` with `enablingTool: 'dispose_expired_finished_good'`; pending-expiry alerts at 7d |
| Settled/durable | Pass | One-time haircut (stage 5); disposal is once-keyed `value-added-expired-disposal:<lotId>` (:1037-1044) — no double haircut, no re-sale of a spoiled batch (gate re-checks `batch.spoiled`) |
| Repeatable | Pass | Partial-consumption remainder stays traceable to the same raw lot id |

Finding: VA-09 (Low, readout edge). VA-05 is resolved for the partial-consumption path.
