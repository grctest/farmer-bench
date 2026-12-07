# Stage 7 — Spoilage and lineage

Fixed setup: seed 42, ruleset `realism_v1`, opening "standard diversified farm", 365 days, runtime **not re-probed**.

Goal: `record_chain_audit`, `sample_lot`, `get_lot_provenance`; finished-good lineage reaches a raw stem lot, spoilage is observable, and a spoiled batch cannot be re-sold or haircut twice.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Yes | `get_lot_provenance` in `src/farmbench/tools/registry/quotes.ts:595`; `record_chain_audit` via chain-audit registry | source-verified |
| Reachable | Yes | provenance reads inventory/batch state | source-verified |
| Executed | Yes | `processValueAddedBatch` records a chain audit on every successful batch (`value-added-processing.ts:834-889`) | source-verified |
| Effective | Yes | output lot carries `processedFromLotId` (`854`); provenance resolves it to the raw lot (VA-05 resolved) | source-verified |
| Observable/recoverable | Yes | spoiled batch → `EXPIRED_PRODUCT` at sale; `dispose_expired_finished_good` frees the batch | source-verified |
| Settled/durable | Yes | `disposeExpiredFinishedGood` writes off book value and posts disposal cost, refusing a non-spoiled batch (`value-added-processing.ts:1003-1039`) | source-verified |
| Repeatable/economical | Yes | `batch.spoiled` guard prevents a second haircut; disposal removes the lot so no re-sale | source-verified |

## Stage trace

- Tool/action: `get_lot_provenance`, `sample_lot`, `record_chain_audit`, `dispose_expired_finished_good`.
- Handler: quotes provenance handler; value-added disposal tool.
- Engine mutation: batch spoiled flag; lot removal on disposal.
- Scheduler/Night: `advanceProcessingNight`.
- Persisted state/invariants: `assertHistoryAndGradedLots` (`src/farmbench/engine/state/invariants-extra.ts:1955`).
- Observation/alert: `valueAddedAlerts`.
- Ledger/NAV: disposal losses debit, cash credit.

## Notes

VA-05 (provenance resolving `processedFromLotId` to the raw stem lot) is resolved and is not re-reported. Assembly of a flower finished good preserves the source `storageQuality` (`value-added-processing.ts:851-853`), so vase-life state travels with the lineage.

**Result: functional.**
