# Gate 9 - Settled and durable

Prompt `03-dairy-cow-and-milk` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Settlement**: milk lot quantity removed and cash posted by `sellLivestockProduct`; dumped
  share reduces revenue once; herd and book value removed by
  `src/farmbench/engine/livestock-value.ts#removeHeadAndValue`; vet/replacement/cooler costs post
  through `src/farmbench/engine/ledger.ts#postLedgerEntry`.
- **Once-only guards**: collection/dump/hold stamps, treatment ids, product-spill cleanup key,
  dispatcher idempotency key.
- **Durability**: milk lots and herd records persist across snapshots and year rollover; NAV reads
  the same state (`computeNav`, `forcedLiquidationNav`).
- **Double-post checks**: duplicate sale hooks settle once; `invokeBatch` rolls back a failed batch.

Result: **PASS**.
