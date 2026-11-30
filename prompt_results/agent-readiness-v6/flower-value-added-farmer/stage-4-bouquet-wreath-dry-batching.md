# Stage 4 — Batching (source-verified)

Control: seed **1** recorded (not executed), ruleset **`standard`**, scenario **`standard`**, canonical `buildStartingState`, 365 days / 1460 ticks; runtime **not runtime-probed**.

Batching consumes one raw lot and mints a positive `processed_*` lot with labour/energy charges and capacity bounds; caller grade/price are ignored.

| Claim | Public tool / source symbol | Evidence class | Status |
|---|---|---|---|
| batch handler | `engine/value-added-processing.ts#processValueAddedBatch` (`:590+`) | source-verified | supported |
| yield ratio / integer kg | profile yield ratio, integer quantity checks | source-verified | supported |
| labour/energy cost | `VALUE_ADDED_LABOUR_CENTS_PER_MINUTE` (`:294`), energy charge | source-verified | supported |
| per-line/day capacity | `MAX_PROCESSING_BATCHES` (`:280`) | source-verified | supported |
| positive processed lot | `processed_bouquet`/`processed_wreath`/`processed_dried_flowers` mint (`:44-188`) | source-verified | supported |
| rejection rollback | `processValueAddedBatch` returns `{ok:false}` before state mutation | source-verified | supported |
| caller grade/price ignored | `tools/registry/value-added-processing.ts:70-73` ignored args | source-verified | supported |

**Trace:** `process_value_added_batch` → validate line/lot/capacity → consume raw once → mint finished lot → ledger → NAV → observation. Rejections leave state unchanged. Flower finished-good prices are provisional in-code (VA-06).

**Verdict: supported (VA-06 carried).** Economics not verifiable from source.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `getLotProvenance`, `processValueAddedBatch` (`packaged` arg now passed), `PROCESSING_LINES`, `finishedGoodPriceCentsPerKg`. Historical stage analysis above is retained.
