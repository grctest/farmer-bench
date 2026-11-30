# Stage 7 — Spoilage and lineage (source-verified)

Control: seed **1** recorded (not executed), ruleset **`standard`**, scenario **`standard`**, canonical `buildStartingState`, 365 days / 1460 ticks; runtime **not runtime-probed**.

Finished-good lineage now resolves to the raw stem/bunch lot; spoilage is one-time and observable.

| Claim | Public tool / source symbol | Evidence class | Status |
|---|---|---|---|
| provenance readout | `tools/registry/quotes.ts#getLotProvenance` (`:554-595`) | source-verified | **VA-05 fixed** |
| raw-lot resolution | `processedFromLotId` → `rawBunchLot`, `sourceLotId` (`:571-585`) | source-verified | **VA-05 fixed** |
| chain audit / sampling | `chain-audit.ts#recordChainAudit`, `sample_lot` | source-verified | supported |
| one-time spoilage | `value-added-processing.ts:857,888` haircut once via Night guard | source-verified | supported |
| re-sale blocked | `finishedGoodSaleGate`, `finishedGoodSaleBlock` | source-verified | supported |

**Trace:** batch → `processedFromLotId` stamped → Night spoilage (guarded) → provenance read resolves raw bunch → sale gate refuses spoiled goods. A spoiled batch cannot be sold twice or haircut twice.

**Verdict: supported (VA-05 resolved; no open finding).** Economics not verifiable from source.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `getLotProvenance`, `processValueAddedBatch` (`packaged` arg now passed), `PROCESSING_LINES`, `finishedGoodPriceCentsPerKg`. Historical stage analysis above is retained.
