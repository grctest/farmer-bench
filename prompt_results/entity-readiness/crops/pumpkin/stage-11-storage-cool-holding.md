# Stage 11 — Storage: ideal conditions, rot, spoilage-to-price

**Verdict: fully functional.** All claims source-verified.

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
|---|---|---|
| Catalog produce profile, not grain bin: 10–13 °C, 70–75% RH, 168–336 h (7–14 d), 80–85% harvest water, <10 °C injury note | `catalog/data/grain-handling.json:248-267`; `crop-quality.ts#produceHoldingProfileForCrop:717-725` | source-verified |
| Produce/cool-holding clock exists | `crop-quality.ts#produceHoldingDays:733`, `#produceHoldingWindowStatus:740-767`; lot `storageQuality` (`state/storage-state.ts:35-36,261-263`) | source-verified |
| `advanceStoredCropQuality` degrades grade over holding window | `crop-quality.ts#advanceStoredCropQuality:1264`, produce branch `:1410-1451`; called `agronomy.ts:2196` | source-verified |
| Warm/wet holding accelerates rot; sub-10 °C chilling injury | `crop-quality.ts#produceHoldingLoss:798-847`, `#PUMPKIN_CHILLING_INJURY_MAX_C = 10:789`; heat/wet/dry/chill channels `:815-831` | source-verified |
| Agent can record actual holding conditions | `tools/registry/storage.ts#hold_produce` (`:3123-3221`) stamps `temperatureC`/`relativeHumidityPct` onto lot storageQuality; validated physical bounds, price/grade claims ignored | source-verified |
| Spoilage flows into price | `advanceStoredCropQuality` reduces `valueCents` and sets grade `chilled`/`rotted`; `settledLotPriceCents` uses `valueCents/quantity` and grade haircut (`chilled` 0.25, `rotted` 0.4); `drying.ts#effectiveGradeForLot:1431-1463` caps chilled grade at every outlet | source-verified |
| `binMixingSpoilageShare`/`siloHeatingRisk` only where they apply | `storage-logistics.ts#binMixingSpoilageShare:1217` consumed `drying.ts:652` (grain drying); `#siloHeatingRisk:1039` consumed grain/night paths; produce uses `produceHoldingLoss` instead | source-verified |
| Mycotoxin relevance only to grain | `drying.ts#mycotoxinRiskIndex:1330`; produce lots are `handlingClass: 'produce'`, not wet-grain bins | source-verified |

## End-to-end trace

| Gate | Trace |
|---|---|
| **Exposed** | `hold_produce`, `manage_storage` (bin/structure assignment), `get_storage_status`, `get_field_status`, `sell_spot`/`sell_direct`/specialty delivery. |
| **Reachable** | A harvested pumpkin lot carries `handlingClass: 'produce'` with stored day/year from `harvestQualityOverlay` (`crop-quality.ts:1102-1155`), so the holding clock has a baseline. `hold_produce` requires an existing lot and a produce profile. |
| **Executed** | Nightly `agronomy.ts:2196` calls `advanceStoredCropQuality`; the produce branch recomputes `produceHoldingLoss` from persisted `holdingTempC`/`holdingRhPct`, bruise floor and prior chilling, lowers `valueCents`, and regrades the lot in place. |
| **Effective** | Cool 10–13 °C / 70–75% RH holds value across the 7–14 day window; warm/wet conditions raise `lossPct` up to 0.85 and grade `rotted`; below 10 °C adds a bounded pumpkin chilling share (to 30%) and grade `chilled`, even if the catalog midpoint band is nominally safe. |
| **Observable / recoverable** | `get_storage_status`/storage desk publish holding window, days held, `holdingTempC`, `holdingRhPct` (`observe-views-slices.ts:216-234`, `observability.ts:321-357`), storage loss and enabling tool `sell_spot`. |
| **Settled / durable** | Value and grade changes persist on the lot; invariants validate holding clock bounds (`invariants-sensing-marketing-water.ts:200-207`) and structure compatibility (`state/invariants.ts:809-837`). |
| **Repeatable** | Decay is keyed by elapsed ordinal from persisted `storedYearIndex/storedDay`, so a replay cannot double-age a lot. |

No open finding specific to this stage.
