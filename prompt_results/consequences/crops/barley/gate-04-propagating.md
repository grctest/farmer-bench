# Gate 4 — Propagating (barley)

Verdict: **Partial.** Rotation quality, bin mixing and grade haircuts propagate through real callers; Fusarium inoculum and DON do not inherit a preceding cereal's host-group pressure.

Run identity: seed `1`, `standard`, `full`, `herd`, `baseline`, `standard`, `pragmatist`, 365 days (730 for rotation/Fusarium), `realism_v1` for zone/weather seams. Runtime **not re-probed**.

| Trace item | Evidence |
|---|---|
| Public tool/action and schema | `plant_field` after a cereal year, `spray_field` (skip), `harvest_field`, `store_grain`, `sell_spot`/`settle_elevator`. |
| Registration / availability predicate | Phase-gated only. |
| Handler | Planting `createPlantingWorkOrder:661`; spray `applySprayWorkOrder`; harvest `:233`; storage `storage.ts`; sale `settle_elevator:1406`. |
| Engine mutation | Rotation quality `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor:643` (host group + `rotationPathogenPressure:1722`), also applied to zoned stands in `src/farmbench/engine/spatial/grid-tick.ts:982`; infection pressure `src/farmbench/engine/crop-zones.ts:1931-1946`; bin mixing `src/farmbench/engine/storage-logistics.ts#binMixingSpoilageShare:1217`; co-storage `src/farmbench/engine/drying.ts#coStoredContagionUplift`. |
| Scheduler / Night caller | Night shrink/mixing `src/farmbench/engine/market-system.ts:602-775`; co-storage stamp `:752-755`. |
| Persisted state | `field.fieldHistory` (4-season bound), `zone.priorCropHistory`, lot `donRiskPct`, `storageQuality`, `coStoredMateRiskIndexes`, `grade`. |
| Observation / alert | Rotation hints and zone stand stage in `get_field_status`; SILO_HEATING notice; storage status. |
| Recovery action | Rotate away, dry/aerate, move the wet lot out, sell at the graded outlet. |
| Buyer / disposal gate | `settledLotPriceCents:476` applies the persisted grade at every outlet. |
| Ledger / NAV settlement | Storage/heating loss postings `postMarketRealizedLoss:143`; NAV inventory bucket. |
| Exact source symbol | `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS:1652` (`barley: 'sorghum_small_grain'`), `#rotationPathogenPressure:1722`, `#refinedRotationQualityFactor:643`. |
| Evidence class | **Source-verified**. |

## Propagation that works

- A preceding wheat/oats/barley stand reduces the next barley's management quality through `rotationPathogenPressure` (host-group match) inside `refinedRotationQualityFactor`, which is called for whole stands (`agronomy.ts:2038`) and zoned stands (`grid-tick.ts:982`). This can push `cumulativeQuality` under the 0.75 malting threshold in `maltingBarleyQuality` (`crop-quality.ts:1970`).
- Wet-into-dry co-storage damages mates: every lot in a bin computes `binMixingSpreadPct` from all resident moistures and pays `binMixingSpoilageLoss` (`market-system.ts:633-717`), capped at 25%.
- Downgraded grades propagate to cash through `settledLotPriceCents` → `GRADE_DISCOUNTS` (`market-sale-paths.ts:367,572`) at every outlet.

## Propagation that does not

- Harvest inoculum for Fusarium is `same-crop history count / 3` only (`crop-zones.ts:1940-1945`); a preceding winter wheat or oats stand in the shared `sorghum_small_grain` host group contributes zero. `donRiskPct` is `infectionPressure × 100` (`crop-completion-harvest.ts:1159`), so DON does not inherit cereal rotation pressure.
- Rotation pressure is quality-only; it never feeds `donAdjustedMycotoxinRisk` or the malting DON rejection (`MALTING_DON_REJECT_RISK_PCT` 50, `crop-quality.ts:1905`).
