# Gate 9 — Settled and durable (potato)

Verdict: **supported** by source structure; replay not re-probed.

## Trace tuple

- Public action: plant, spray, harvest, cure, store, sell, till.
- Handler: planting/harvest/storage/sale completions; `ledger.ts#postLedgerEntry`.
- Idempotency: work orders settle once; harvest summary key `fieldId:cropId:yearIndex`
  (`harvest-summary.ts#upsertHarvestSummary`); clamp protection refuses a second paid call
  (`storage.ts#protectClampPaid`); sale consumes inventory via
  `storage-logistics.ts#consumeInventoryQuantity` (over-draw throws).
- Persisted state: lot, `storageQuality`, `plowRequiredNext`, `fieldHistory`, ledger,
  receivables, harvest summaries (four-year retention, `harvest-summary.ts#HARVEST_SUMMARY_RETENTION_YEARS`).
- Invariants: `state/invariants.ts#assertStateInvariants` plus
  `harvest-summary.ts#assertHarvestSummaryState` and
  `state/invariants-sensing-marketing-water.ts` for cure/storage fields.
- Replay/rollover: lots and ledger are ordinary state; the year boundary does not zero them.
- Observation: storage/field status.
- Buyer gate: consumeInventoryQuantity.
- Ledger/NAV: `computeNav` counts cash + inventory + liabilities; sale moves value, no double
  count.
- Exact symbols: `postLedgerEntry`, `consumeInventoryQuantity`.
- Evidence class: **source-verified**.

## Caveat

Duplicate scheduler completion, reflection retry and replay are asserted by these keys but were
not executed in this source-only pass.
