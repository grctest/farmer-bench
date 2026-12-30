# Gate 3 — Progressive and bounded

**Verdict: Partially functional (source-verified).**

The curves that exist are bounded and monotone (pod shatter, heat-damage share,
wet-holding hours, silo-heating nightly %, mixing share), but two of them cannot
be reached for a `dry_bean` lot because of **F1** (`dry_batch`/`store_grain`
refuse a `lb` lot), and `dryBeanPodShatterLb` is flat per field, not per acre
(**F8**).

## Trace tuple

| Link | Evidence |
|---|---|
| Public tool/action & schema | `harvest_field`, `manage_storage dry_batch`, `manage_storage store_grain` (blocked for dry bean, F1), `sell_spot`. |
| Registration & availability predicate | `registry.ts#TOOL_REGISTRY`; `availableToolsForState`. |
| Handler | `registry-work-order-harvest.ts#createHarvestWorkOrder`; `registry/storage.ts#dryBatch` (returns `NON_GRAIN_LOT` for a `lb` lot). |
| Engine mutation | `crop-completion-harvest.ts#applyHarvestCompletion`; `drying.ts#grainNightShrinkLoss`; `storage-logistics.ts#siloHeatingLossBu`; `market-system.ts` Night loop. |
| Scheduler / Night caller | `tick.ts#runTick` → `market-system.ts` Night shrink loop (reads `wetHoldingLimitHours`, `moisturePct`, `prepMultiplier`, `moistureSpreadPct`). |
| Persisted state | `lot.quantity` (lb), `lot.storageQuality.storageLossPct`, `lot.wetHoldingHours`, `lot.heatDamageShare`, `lot.grade`. |
| Observation / alert | `crop:bean_shatter`; `SILO_HEATING`; `get_storage_status` `mycotoxinRiskIndex`. |
| Recovery action | `manage_storage dry_batch` (blocked, F1), `aerate` (conditional). |
| Buyer / disposal gate | `settledLotPriceCents`; `dispose_refused_lot`. |
| Ledger / NAV | `market-system.ts` `postMarketRealizedLoss`; `ledger.ts#postLedgerEntry`; `scoring.ts#computeNav`. |
| Source symbols | `crop-quality.ts#DRY_BEAN_SHATTER_DEADLINE_DAY`, `#dryBeanPodShatterLb`, `#DRY_BEAN_SHATTER_MAX_LB`; `drying.ts#cropHeatDamageShare`, `#STORAGE_SENSITIVE_SPOILAGE_MULTIPLIER`; `storage-logistics.ts#clampDryBeanHeatRecovery`, `#siloHeatingRisk`, `#binMixingSpoilageShare`, `#DRY_BEAN_RESIDUAL_HEAT_DOCK_SHARE`. |
| Evidence class | source-verified |

## Curves and their bounds

| Curve | Shape | Bound | Reachable |
|---|---|---|---|
| `dryBeanPodShatterLb` | 12 lb per day past day 234 | `[0, 400]` integer lb (per field, F8) | only via late completion of a pre-deadline order |
| `cropHeatDamageShare` | `(temp − 35)/40 × wetness × hours × 0.05` | `[0, 1]` | **not reachable** for a lb lot (F1) |
| `clampDryBeanHeatRecovery` | one bounded step, residual floor 0.1 | `[0, 1]` | not reachable (F1) |
| `wetHoldingHours` | `+elapsedHours` per phase window | limit = `short_term_holding_hours.min` (profile) | yes via zoned harvest clock |
| `binMixingSpoilageShare` | `min(0.25, (spread − limit) × 0.04)` | `[0, 0.25]` | only in a shared stored bin — blocked (F1) |
| `siloHeatingRisk` | `moisture > thr && temp > thr && hours > thr` | nightly loss 0.2%/day via `SILO_HEATING_LOSS_RATE_PER_DAY` | yes (wet clock from zoned harvest; grain temp defaults 25 °C) |
| `grainNightShrinkLoss` | baseline `0.001`/day × 1.25 storage_sensitive | bounded by quantity | yes (open-air path on an unstored lot) |

## Observations

- The Night shrink uses `storageSensitive: isStorageSensitiveCrop(lot.productId)`
  → `dry_bean` is in `STORAGE_SENSITIVE_CROP_IDS` (committed-artifact) so the
  1.25 multiplier applies.
- `binMixingSpoilageShare` is reached in the Night loop only for lots with a
  `storageStructureId`; because `store_grain` refuses a lb lot, co-location
  never happens for dry bean (F1).
