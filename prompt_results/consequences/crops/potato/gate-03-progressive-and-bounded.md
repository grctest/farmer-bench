# Gate 3 — Progressive and bounded (potato)

Verdict: **Partial** [source-verified; no runtime probe].

## Trace tuple

| Field | Record |
|---|---|
| Public tool/action and schema | `store_root_crop`, `configure_root_store`, `manage_storage action=protect_clamp`, `harvest_field`, `spray_field` |
| Registration / availability predicate | phase-gated; storage actions M/A/E |
| Handler | `storageToolEntries`, `fieldWorkToolEntries` |
| Engine mutation | nightly root decay, cellar rot accrual, frost exposure, cure/storability stamp, blight quality |
| Scheduler/Night caller | agronomy Night (storage sweep + frost); market-system Night (skips root lots) |
| Persisted state | `storageQuality.storageLossPct`, `cellarRotPct`, `clampCondition`, lot `grade`, lot quantity/value; `field.cropQuality.blightPressure`; stand `cumulativeQuality` |
| Observation/alert | `rootHoldingAlerts`, `cropQualityOutlook`, `potatoFieldCureForecast`, `ROOT_FROST_EXPOSURE` notice |
| Recovery action | `configure_root_store`, `protect_clamp`, sell, sort |
| Buyer/disposal gate | grade discount and bruise cap at every outlet |
| Ledger/NAV settlement | inventory quantity/value shrink; NAV reads lot value and stand value |
| Exact source symbol | `crop-quality.ts#advanceStoredCropQuality` (1264), `#potatoCellarRotSharePct` (1237), `#rootCellarConditionMultiplier` (1190), `#rootFrostExposureLossPct` (474), `#potatoBlightPressure` (65); `storage-logistics.ts#rootStructureConditionFactor` (215) |
| Evidence class | source-verified |

## Bounded curves

| Channel | Bound | Source |
|---|---|---|
| Storability | 0.45–0.95 | `potatoCureOutcome` |
| Ideal 30-day loss | 1%–12% = `clamp((1 − storability) × 30, 0.01, 0.12)` | `advanceStoredCropQuality` |
| Cellar multiplier | 1–3 from warm/cold/dry + bruise/rot shares | `rootCellarConditionMultiplier`, `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` |
| Clamp-condition multiplier | protected 1, warm 1.8, wet 2.4, frozen 3 | `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` |
| Cellar rot share | 0–60% | `potatoCellarRotSharePct` |
| Applied monthly loss | clamped 0.01–0.60 (i.e. up to 60%/30 days, not the 12% ideal band) | `advanceStoredCropQuality` |
| Structure condition | up to ×2 at condition 0 | `rootStructureConditionFactor` |
| Ventilation off | ×1.5 | `advanceStoredCropQuality` |
| Frost exposure | 0.5% per sub-zero degree, max 5%/night, regrades | `rootFrostExposureLossPct` |
| Blight quality | `clamp(1 − 0.6 × pressure, 0.4, 1)` | `potatoBlightQuality` |
| Cumulative loss | ≤ 0.95 | `advanceStoredCropQuality` |

## Gaps

- **Blight is a snapshot, not a progression.** `potatoBlightPressure` is recomputed from that night's weather and overwrites the prior value; a wet week followed by a dry night resets pressure toward 0 and no lesion/epidemic state accumulates. The only slow term is prior-season count (max +0.25). [source-verified `agronomy.ts`, `crop-quality.ts#potatoBlightPressure`]
- **No in-ground frost or rot** on a mature stand: kill gates are skipped at `mature` and growth stops at the GDD target, so a stand left past Oct 15 never accrues a frost-damage stamp or tuber rot; late blight can still lower `cumulativeQuality` because the season index is a mean over all daily records. [source-verified `crop-kill-gates.ts#evaluateCropKillGates`, `phenology.ts#advanceCropStandTick`, `#seasonQualityIndex`]
- **No shared-cellar progression**: root lots are skipped by the market-system mixing pass, so rot does not spread between co-stored lots (F11).
- Cellar decay is bounded and regrades monotonically; no arbitrary reset was found (year rollover keeps the lot's stored day/year). [source-verified]
