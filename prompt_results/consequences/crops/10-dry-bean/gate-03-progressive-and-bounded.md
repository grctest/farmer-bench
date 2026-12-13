# Gate 3 - Progressive and bounded

Verdict: **Partially functional.** The shatter, moisture-dock and storage-age curves are bounded, but the storage-age/shrink curve never sees a dry-bean lot and the shatter curve ignores acres.

Audit identity: seed 1, standard ruleset, 365-day horizon, full observability,
herd livestock detail, baseline perturbation, standard difficulty, pragmatist
stance. No runtime probe was run.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `harvest_field`, `manage_storage`, `sell_spot` |
| Registration and availability predicate | standard |
| Handler | `crop-completion-harvest.ts#applyHarvestCompletion`; `market-system.ts` Night; `crop-quality.ts#advanceStoredCropQuality` |
| Engine mutation | lot quantity/value/grade; stand |
| Scheduler/Night caller | Night |
| Persisted state | lot and (absent) storage record |
| Observation/alert | shatter, wet-limit |
| Recovery action | timely harvest, aeration, disposal |
| Buyer/disposal gate | `settledLotPriceCents`; `dryBeanDockCentsPerLb` |
| Ledger/NAV settlement | loss postings; NAV |
| Source symbols | `crop-quality.ts#dryBeanPodShatterLb` (`min(400, past*12)`), `#DRY_BEAN_SEVERE_MOISTURE_PCT`, `#dryBeanDockCentsPerLb`; `harvest-moisture.ts#moistureCoupledHarvestLossPct`; `storage-logistics.ts#binMixingSpoilageShare`, `#siloHeatingRisk`; `drying.ts#cropHeatDamageShare`, `#clampDryBeanHeatRecovery` |
| Evidence class | source-verified |

## Curves

| Loss | Formula | Bound | Reachable by a dry-bean lot |
|---|---|---|---|
| Pod shatter | `min(400, daysPastOct20 x 12)` (acres ignored) | 400 lb per field | Yes (whole-field) |
| Moisture dock | +1c >16%, +3c >18%, +6c >22% | plus splits/FM up to 8c each | Yes |
| Harvest moisture/delay loss | 0.4/pt above safe, 0.3/day | helper clamp | Yes |
| Grade cap | >22% -> sample | - | Yes (shared pricing) |
| Dryer heat damage | `(air - 35)/40 x wetness x hours x 0.05` | 1 | **No** (dryer refuses) |
| Bin shrink / heating | per-lot shrink, 1.25x storage-sensitive | proportional | **No** (Night skips) |

The shatter cap is flat per field, so on a 40-acre field the maximum is 10 lb/ac against a 2,000 lb/ac crop (0.5%); the catalog `acres` input is accepted but unused. Zoned settlement does not call the helper at all (see gate 8 and findings).
