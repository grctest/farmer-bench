# Gate 4 — Propagating

- **Verdict: Pass (source-verified).**
- **Evidence class:** source-verified.
- **Question:** does the legacy reach next-year fields, herds, lots, buyers and payables through persisted ids?

## Trace tuple

| Element | Detail |
|---|---|
| Public tool/action and schema | Actions that create the legacy (gate 1) and actions that consume it: `plant_field` (rotates history), `harvest_field` (grade), `harvest_perennial_block`, `sell_spot`/`settle_elevator`/`sell_direct`/`sell_perennial_fruit` (grade/standing), `manage_livestock`/`cull_livestock`/`process_livestock` (sale gate), `get_observation`/`get_soil_report`/`get_field_status`/`get_perennial_status`/`get_upcoming_obligations`/`get_market_standing`. |
| Registration / availability | As gate 1; read tools `*` phase. |
| Handler | `tools/registry/field-work.ts`; `tools/registry/perennial-blocks.ts`; `tools/registry/markets*.ts`; `tools/livestock/livestock.ts`; `tools/registry/finance.ts`. |
| Engine mutation | Consumers: `field-history.ts#withFieldHistory`/`#plantingRotationQuality`; `crop-quality.ts#refinedRotationQualityFactor`; `yield.ts#soilMemoryYieldFactor`; `soil-grading.ts#soilGradingQualityFactor`; `perennial-blocks.ts#perennialBlockFactor`; `livestock-sale-gate.ts#livestockSaleGate`; `buyer-standing.ts#getBuyerStanding`; `community.ts#communityStandingMultiplier`; `finance/obligations-night.ts#upcomingObligationItems`; `marketing-contracts.ts#settleDueCollections`. |
| Scheduler / Night caller | `agronomy` grades each stand using carried soil memory; `finance` posts obligations/interest; `markets` settles due contracts/collections; `livestock`/`apiary` advance disease/withdrawal; `observation` builds alerts. |
| Persisted state | Propagation is always via persisted ids and fields: `fieldHistory` entries keyed `(cropId, yearIndex)`, `field.zoneHistories`, `perennialBlock.yieldHistory` (`year`), `herd.disease`, `quarantineUntilDay`, `scheduled[].dueYearIndex`, `extendedSystems.marketSalePaths.blacklistedBuyers`, `neighbours[].standing`, `inventory[].storageQuality.storedYearIndex/Day`. |
| Observation / alert | `buildObservation` merges alerts from `observe-alerts.ts`; each projection carries a distinct id (`weed_projection:`, `COMPACTION_PROJECTION_ID`). |
| Recovery action | Per-surface; see gate 7. |
| Buyer / disposal gate | `livestockSaleGate` (disease/quarantine/withdrawal), `buyerStandingBlock` (blacklist), `sharedOutletLotBlock` (lot hold), `soilGradingQualityFactor` (grade), `perennialBlockFactor` (grade). |
| Ledger / NAV settlement | Carried soil/standing effects are priced in `computeNav` via `environmentalQualityBreakdown`; carried payables in `finance` liabilities; recovered effects never roll back history. |
| Exact source symbols | `engine/field-history.ts#withFieldHistory`; `engine/field-history.ts#plantingRotationQuality`; `engine/crop-quality.ts#refinedRotationQualityFactor`; `engine/yield.ts#soilMemoryYieldFactor`; `engine/soil-grading.ts#soilGradingQualityFactor`; `engine/perennial-blocks.ts#perennialBlockFactor`; `engine/livestock-sale-gate.ts#livestockSaleGate`; `engine/buyer-standing.ts#buyerStandingKey`, `#getBuyerStanding`; `engine/community.ts#communityStandingMultiplier`; `engine/finance/obligations-night.ts#upcomingObligationItems`. |

## Persisted-id propagation paths verified

- Soil: `field.id` → `fieldHistory`, `weedSeedbank`, `herbicideCarryover`, `compaction`, `deepCompaction` → agronomy quality fold → harvest grade/quantity → inventory lot.
- Rotation: `field.fieldHistory` / `zoneHistories` → `plantingRotationQuality` → `initialQuality` → stand → harvest quality.
- Perennial: `field.id` → `perennialBlock` → `harvestBlock` → `FRUIT-<fieldId>-<yearIndex>` inventory lot → fruit sale.
- Disease: `herd.id` → `herd.disease` / `quarantineUntilDay` → `livestockSaleGate` → sale/cull/auction/processing/donation.
- Money: obligation/contract ids → ledger/scheduled → `upcomingObligationItems` and `settleDueCollections` by absolute year ordinal.
- Standing: buyer/neighbour ids → reputation maps → `getBuyerStanding`/`communityStandingMultiplier` → prices.
- Records: `NoticeState.yearIndex` keeps prior-year notices identifiable (with F-04/F-05 caveats below).

## Gaps carried from other gates

- F-02 (honey age reset) means the apiary storage grade does not propagate the full carried age into the next year; the honey lot price grade is not continuous across the boundary.
- F-03 (deep compaction carry readout) means a carried value is priced at 100%, not the advertised 90%.
