# Gate 9 — Settled and durable (barley)

Verdict: **supported** by source structure; runtime replay not re-probed.

## Trace tuple

- Public action: plant, fertilise, harvest, dry, sell.
- Handler: `crop-completion.ts#applyPlantCompletion`,
  `crop-operations.ts#applyFertilizerWorkOrder`,
  `crop-completion-harvest.ts#applyHarvestCompletion`, `markets.ts#sellSpotLot`,
  `ledger.ts#postLedgerEntry`.
- Idempotency: work orders settle once on completion; the harvest summary key is
  `fieldId:cropId:yearIndex` (`harvest-summary.ts#upsertHarvestSummary`); the straw-income once
  key is `straw-bedding:other_income` (`market-sale-paths.ts:245-253`); seed/N expenses post at
  order completion.
- Persisted state: `HarvestSummaryRecord` (`state/types.ts`) retained four crop years and
  validated by `harvest-summary.ts#assertHarvestSummaryState` from
  `state/invariants.ts#assertStateInvariants`.
- Replay/rollover: lots, ledger and summaries are ordinary persisted state; the year boundary does
  not zero them (gate 5).
- Observation: `manage_harvest` status returns summaries.
- Buyer gate: sale consumption uses `storage-logistics.ts#consumeInventoryQuantity` (refuses
  over-draw).
- Ledger/NAV: `computeNav` reads cash + inventory + liabilities; a sale moves inventory value to
  cash without a second posting.
- Exact symbols: `postLedgerEntry`, `upsertHarvestSummary`, `consumeInventoryQuantity`.
- Evidence class: **source-verified**.

## Caveat

Duplicate-completion and reflection-retry behaviour is asserted by the idempotency keys above,
but was not replayed at runtime in this source-only pass.
