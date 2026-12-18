# Gate 3 — Progressive and bounded

**Verdict: Partially functional.**

Exposure-driven losses do worsen with exposure and are explicitly clamped with integer settlement, but the dry-bean-specific pod-shatter curve is effectively flat (a per-field cap that ignores acres), is not applied on the zoned path, and its standing accrual is never settled. Bin-mixing progression is unreachable for dry bean because a dry-bean lot cannot be co-stored.

| Field | Evidence |
|---|---|
| Public tool/action and schema | `harvest_field`, `manage_storage` (`dry_batch`, `aerate`, `prep_bin`), `sell_spot`/`sell_direct`/`deliver_to_coop`; Night advance via `end_phase`/`end_day`. |
| Registration/availability predicate | `availableToolsForState`; `store_grain` refuses `lb` grain lots (`NON_GRAIN_STORAGE_PROFILE`). |
| Handler | `createHarvestWorkOrder`; `dryBatch`; `aerateStorage`; sale handlers. |
| Engine mutation | `src/farmbench/engine/drying.ts#grainNightShrinkLoss`, `#advanceStoredCropQuality`, `#cropHeatDamageShare`, `src/farmbench/engine/storage-logistics.ts#clampDryBeanHeatRecovery`, `#binSpoilageLossBu`, `#binMixingSpoilageShare`, `src/farmbench/engine/crop-quality.ts#dryBeanPodShatterLb`, `#grainGradeAfterStorageDays`, `#donAdjustedMycotoxinRisk`. |
| Scheduler/Night caller | `src/farmbench/engine/market-system.ts#createMarketSystem` (grain shrink, wet clocks, silo heat, co-storage); `src/farmbench/engine/agronomy.ts#createAgronomySystem` (root/perennial stored quality). |
| Persisted state | `lot.quantity`, `valueCents`, `grade`, `moisturePct`, `wetHoldingHours`, `heatDamageShare`, `coStoredMateRiskIndexes`, `storageQuality.storageLossPct`. |
| Observation/alert | `get_storage_status` (`src/farmbench/engine/drying.ts#grainStorageRiskReadout`), `crop:bean_shatter` alert, `WET_HOLDING_LIMIT` and `SILO_HEATING` notices. |
| Recovery action | `aerate` (paid fan hours), `dry_batch` (bushel lots), `bait`/`prep_bin` (stored lots), disposal. |
| Buyer/disposal gate | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`. |
| Ledger/NAV settlement | `postMarketRealizedLoss` for storage/heating; dryer once keys; NAV through `computeNav`. |
| Evidence class | source-verified. |

## Per-mechanism bounds

| Mechanism | Progressive? | Bound / clamp | Integer? | Verdict |
|---|---|---|---|---|
| Dry-bean pod shatter (whole-field) | 12 lb per day past Oct 20 | `DRY_BEAN_SHATTER_MAX_LB = 400` per field; `acres` only checked `> 0` | yes (`Math.round`) | Bounded but not acre-scaled; 400 lb on an 80,000-lb field is 0.5 %. |
| Dry-bean pod shatter (zoned) | No specific curve | generic `#shatterLossFactor` bounded at 0 | yes (quantity round) | Not the dry-bean curve. |
| Standing shatter | `standingShatterPct(daysStanding)` | 0–100 % recorded on `stand.shatterPct` | yes | Recorded, never settled (only `observe-alerts` reads it). |
| Wet-bin shrink | `wetBinNightHours` = min(24, max(1, hours)) | `binSpoilageLossBu` ≤ lot quantity | yes | Progressive and bounded. |
| Bin prep / mixing | prep multiplier and `binMixingSpoilageShare` capped at 0.25 | spoilage ≤ quantity | yes | Mixing unreachable for dry bean (no co-storage). |
| Silo heat | hours above threshold | one-night loss rate 0.002 | yes | `bu` lots only. |
| Mycotoxin | wetness × warmth × hours × coefficient | index capped at 100; sample at 50 | integer readout | Progressive and capped. |
| Heat damage | `(T − ceiling)/40 × wetness × hours × 0.05` | share capped at 1 | rounded share | Progressive; residual floor 0.1 via `clampDryBeanHeatRecovery`. |
| Grade aging | day ladder | floors at `sample` | n/a | Bounded ladder. |
| `storage_sensitive` | 1.25× Night shrink; 1.5× grade days | multiplier only | yes | Live only for lots that enter the grain path. |

## Notes

- Dry-bean shatter is charged against harvested quantity at completion (`harvestedQuantity ... − dryBeanShatterLbTotal`, `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`); a harvest booked inside the window but completed after day 234 is the only way the whole-field curve can fire.
- No runtime probe was authorized; bounds above are read from source.
