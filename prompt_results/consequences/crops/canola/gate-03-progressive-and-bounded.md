# Gate 3 — Progressive and bounded (canola)

Verdict: **Pass with one finding** (source-derived; not re-probed).

Every canola exposure loss worsens with exposure and is clamped; no path runs away.

## Trace tuple

| Tuple field | Evidence |
|---|---|
| Public tool/action and schema | `harvest_field`, `store_grain`, `manage_storage`, `end_day`/`end_phase` (time), `plant_field` (replant). |
| Registration and availability predicate | `TOOL_REGISTRY` / `availableToolsForState`. |
| Handler | `createHarvestWorkOrder`; `store_grain`; `dry_batch`. |
| Engine mutation | Harvest quantity/value factors (`crop-completion-harvest.ts:804-830`, `:1237-1301`); standing shatter (`phenology.ts:804-817`); storage shrink/grade (`market-system.ts:649-775`). |
| Scheduler/Night caller | `scheduler/index.ts:2689`; `market-system.ts:433`. |
| Persisted state | stand `shatterPct`, `cumulativeQuality`; lot `quantity`, `valueCents`, `grade`, `storageQuality.storageLossPct`, `wetHoldingHours`. |
| Observation/alert | shatter alert (`observe-alerts.ts:1479-1494`), wet-holding limit notice (`market-system.ts:532-547`), silo-heating notice (`:690-699`). |
| Recovery action | cut, dry, aerate, roll. |
| Buyer/disposal gate | Gate 8. |
| Ledger/NAV settlement | Gate 9. |
| Exact source symbol | See rows. |
| Evidence class | source-verified. |

## Bounded curves

| Loss | Curve and clamp | Source |
|---|---|---|
| Crusting emergence | linear 20→35% loss for 25→75 mm rain in 48 h on loam/clay-loam; 0 outside the band; emergence factor floored at 0.25 | `src/farmbench/engine/timing-curves.ts#CRUSTING_EMERGENCE:440-477`; `crop-zones.ts:1885-1888` |
| Standing shatter | generic shatter curve on 20% moisture basis, monotone in days standing | `timing-curves.ts#standingShatterPct:727-737` |
| Canola-specific shatter | `min(25, days × 0.9 + wetNights × 0.4)`% | `crop-quality.ts#CANOLA_SHATTER_MAX_PCT:2113`, `#canolaShatterPct:2121-2134` |
| Generic harvest shatter | `max(0, 1 − days × (0.004 + dryness × 0.01))` | `timing-curves.ts#shatterLossFactor:699-713` |
| Flowering heat | 3–5%/day (midpoint 4%) per hot day above 30 °C, floored at 0 | `timing-curves.ts#FLOWERING_HEAT_RULES.canola:648-656`, `#floweringHeatYieldFactor:678-696` |
| Water stress | `1 − Ky × (1 − ETa/ETm)`, Ky 0.95 overall / 1.2 flowering, floored at 0 | `yield.ts#WATER_STRESS_KY:206`, `#etDeficitYieldFactor:312-328` |
| Storage shrink | per-Night decay capped by the cumulative-loss cap 0.95 and quantity | `drying.ts#grainNightShrinkLoss:726-757`; `market-system.ts:683` |
| Mycotoxin | 0–100 index; `sample` grade at 50 | `drying.ts#MYCOTOXIN_RISK_COEFFICIENT:1236`, `#SAMPLE_GRADE_MYCOTOXIN_THRESHOLD:1238`, `#mycotoxinRiskIndex:1330-1374` |
| Storage-sensitive acceleration | ×1.25 spoilage for a `storage_sensitive` crop; canola is flagged | `drying.ts#STORAGE_SENSITIVE_SPOILAGE_MULTIPLIER:618`, `:750-752`; `catalog/crops.ts#STORAGE_SENSITIVE_CROP_IDS:256-267` |
| Grade aging | US No. 1 → US No. 2 at 60 days, US No. 3 at 120, sample at 240, ×1.5 days for storage-sensitive | `crop-quality.ts#grainGradeAfterStorageDays:2838-2864` |

## Finding

- **C3 (Medium)** — the oilseed silo-heating gate is 15% moisture while canola's published safe maximum is 10% and its elevator severe gate is 13%, so canola in the 10–15% band spoils (≈3%/day wet-bin at the 0.001/h rate × 1.25) without ever reaching the heating notice. Details and fix in `findings-and-fixes.md`.

## Notes

- Bushels are rounded at each storage settle (`market-system.ts:683`), so losses are bounded by integer settlement.
- The generic shatter curve and the canola-specific curve both price delay; this is documented as intentional stacking (`crop-quality.ts:2115-2119` "alongside the generic shatterLossFactor curve"), not a double count of the same formula.
- `stand.shatterPct` is observation-only: harvest recomputes from days delayed, so the persisted value is not applied a second time (`grep` shows reads only in `phenology.ts` and `observe-alerts.ts`).
