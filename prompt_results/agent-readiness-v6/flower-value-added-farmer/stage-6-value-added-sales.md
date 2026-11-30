# Stage 6 — Value-added sales (source-verified)

Control: seed **1** recorded (not executed), ruleset **`standard`**, scenario **`standard`**, canonical `buildStartingState`, 365 days / 1460 ticks; runtime **not runtime-probed**.

All outlets gate finished goods on traceability/spoilage and ignore caller prices.

| Claim | Public tool / source symbol | Evidence class | Status |
|---|---|---|---|
| finished-good sale gate | `engine/value-added-processing.ts#finishedGoodSaleGate` | source-verified | supported |
| price authority | `finishedGoodPriceCentsPerKg` (`:195`) — provisional register (VA-06) | source-verified | partial |
| traceability / withdrawal | `food-safety.ts#traceabilityComplete`, `#finishedGoodSaleBlock`, `chain-audit.ts#recordChainAudit` | source-verified | supported |
| caller-price rejection | `market-sale-paths.ts#settledLotPriceCents` (`market-channels.ts:359` standing) | source-verified | **AUD-03 fixed** |
| outlets | `markets.ts#marketsToolEntries`, `market-channels.ts#marketChannelsToolEntries` | source-verified | supported |

**Trace:** `sell_direct`/`sell_product` → finished-good gate + traceability/withdrawal + standing → state-derived price → one-time inventory consumption → ledger/NAV. Spoiled or untraceable goods are rejected; caller price keys are ignored.

**Verdict: supported (AUD-03 resolved; VA-06 carried).** Economics not verifiable from source.

## Renewal (current source)

Renewed 2026-11-30: VA-06 open — `PROCESSING_LINES` prices are in-code, no catalog `processed_*` rows. Current symbols: `getLotProvenance`, `processValueAddedBatch` (`packaged` arg now passed), `PROCESSING_LINES`, `finishedGoodPriceCentsPerKg`. Historical stage analysis above is retained.
