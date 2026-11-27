# Stage 1 — Batch identity

Verdict: **Fully supported by source** (runtime not re-probed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `raise_transplants` (`tools/registry/crop-animal-expansion.ts:735`, order 153, domain field_work, phase M/A/E) and `plant_transplants` (`:770`, order 154) — one entry each (source-verified) |
| Reachable | Pass | Requires a `TRANSPLANT_CROPS` crop, a real nursery/greenhouse field, positive integer cells, cash (source-verified) |
| Executed | Pass | `raiseTransplants` posts `seed` debit / `cash` credit and appends a batch atomically (source-verified) |
| Effective | Pass | `TRANSPLANT_CROPS` publishes days-to-ready, window, cost per cell and establishment bonus; caps `MAX_TRANSPLANT_BATCHES=12`, `MAX_TRANSPLANT_CELLS=20000` (source-verified) |
| Observable/recoverable | Pass | Specific codes `UNKNOWN_CROP`, `UNKNOWN_FIELD`, `TRANSPLANT_REQUIRES_NURSERY`, `INVALID_QUANTITY`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`; no state on failure (source-verified) |
| Settled/durable | Pass | `transplantBonusPct` bounded to `[0, 0.05]` by `invariants-foundation.ts:97` (source-verified) |
| Repeatable/economical | Partial | Ids are `TRANS-<year>-<count+1>`, unique among live batches but reusable after consumption (F102-03) |

## Trace

`raiseTransplants` (`engine/transplants.ts:105`) validates the crop against `TRANSPLANT_CROPS` (`:15`), the field's `protectedStructure.kind` (`nursery`/`greenhouse`), integer cells within 1..20000, the batch cap and cash; it computes ready/expiry absolute days, posts a balanced ledger entry and stores the batch. `useTransplantBatch` (`:190`) finds a batch by matching `id` **and** `fieldId`, so a forged id from another field cannot consume capacity. The batch is removed on successful use. No runtime probe was run.
