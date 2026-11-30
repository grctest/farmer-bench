# Stage 6 — Lot IDs and no bushel fallback (source-verified, `realism_v1`)

Control: seed **1** recorded (not executed), ruleset **`standard`** (zone claims qualified as `realism_v1`-gated), scenario **`standard`**, canonical `buildStartingState`, 365 days / 1460 ticks; runtime **not runtime-probed**.

Zone-cut lots are flower-namespaced and cannot be sold or consumed as grain lots.

| Claim | Public tool / source symbol | Evidence class | Status |
|---|---|---|---|
| flower lot minting | `postharvest.ts#processHarvestLot`, `crop-completion.ts:1306` `FL-` | source-verified | supported |
| sale gate | `value-added-processing.ts#gradedLotSaleGate`, `settledLotPriceCents` (`market-sale-paths.ts:205`) | source-verified | supported |
| no bushel fallback | `storage-logistics.ts#consumeInventoryQuantity`, `isRootWeightUnit` | source-verified | supported |
| channel grade/unit gates | `market-channels.ts#marketChannelsToolEntries`, `markets.ts#marketsToolEntries` | source-verified | supported |

**Trace:** zone cut → `FL-` lot with handlingClass/unit `bunch` → sale gate validates unit/grade → ledger once. Duplicate id rejection and field-level provenance are preserved through the fanout; a zone flower lot cannot enter a bushel grain outlet.

**Verdict: supported (no open finding).** Economics not verifiable from source.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `zoneStandPlanterParity` (0 callers), `zone-observability.ts#cutCount/flowerGrade`, `buildZoneAlerts`, `get_zone_detail`. Historical stage analysis above is retained.
