# Findings and fixes — ornamental sunflower

Run identity: seed 1, `standard`, `full`, 365 days (730 for year-boundary). Runtime **not re-probed**; all findings are **source-verified**.

## Resolved since prior audit

| Prior lead | Status | Evidence |
|---|---|---|
| Ornamental sunflower must not be priced as oilseed `sunflower` | Resolved | Closed `FLOWER_CROP_IDS`; `isFlowerCropId` rejects `sunflower`; bunch unit enforced |
| Pollination flag must drive yield | Resolved | `CROP_POLLINATION.sunflower_flowers = [0.5, fs25_boosted 0.5]`, consumed by `canonicalPollinationFactor` |
| Sclerotinia rotation must include sunflower_flowers | Resolved | `ROTATION_PATHOGEN_HOST_GROUPS.sunflower_flowers = 'sclerotinia'` |
| Caller grade/price must not regrade a held lot | Resolved | `holdFlowers` ignores grade, price, temperature and humidity |
| Warm hold must shorten vase life monotonically | Resolved | `advanceFlowerQuality` |

## Open findings (severity-ranked)

### OS-01 — A one-year flower stand is not expired at the year boundary, and its cut allowance renews (High)
- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/crop-completion.ts#advanceFieldCrop` — the expiry branch requires `stand.valuation?.kind === 'perennial'`; the flower-cycle renewal branch runs at day-365 night for `yearIndex + 1`. `src/farmbench/engine/phenology.ts#flowerCutCycleForYear` resets `cutsThisYear` when the year advances.
- **Caller chain:** Night tick → `advanceFieldCrop`; next season `harvest_crop` → `flowerStandHarvestReady` accepts with 0 cuts.
- **Persisted before/after:** `cutsThisYear k<3` → `0`, stand still present with the same yield potential; each cut resets stand quality to 1. `stand_life_years: 1` is not enforced.
- **Ledger/NAV effect:** three extra lots and three extra cut-labour postings from a dead stand.
- **Exact fix:** expire any stand when `yearIndex - plantingYear + 1 >= stand.valuation.standLifeYears` at day-365 night, regardless of `kind`; renew flower cycles only for surviving stands.
- **Positive regression:** plant, take one cut, cross day 365 → stand cleared. **Negative regression:** a multi-year perennial still renews.

### OS-02 — Cut labour, PPE and shift-cap preconditions are advisory at completion (High)
- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/labor.ts#postFlowerCutLabour` returns a reason on no employed worker, missing `cut_gloves` PPE or exceeded shift cap; `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` ignores the reason and posts `cutLabourCents` to `labor`/`cash`.
- **Persisted before/after:** no worker/PPE before; cut lot and labour ledger line after; no worker hours or shift-cap update.
- **Exact fix:** refuse completion with the reason and enabling tool (`hire_worker`/`buy_ppe`) instead of the fallback posting.
- **Positive regression:** no worker → refusal, stand intact. **Negative regression:** eligible worker → one posting.

### OS-03 — Partial settlement force-culls the remainder; zero-priced settlement records and blocks retry (Medium)
- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand` stamps the untouched leftover of each taken lot `grade: 'cull'` and records `culledBunches`; a settlement with all pricing refused still appends an `ok: true` zero-revenue row keyed by day.
- **Exact fix:** remove only the taken bunches and keep the remainder saleable; skip the settlement row when nothing priced.
- **Positive regression:** 10 of 100 sold → 90 stay florist_a. **Negative regression:** cull-only → refusal, no row.

### OS-04 — Frost hardiness diverges between the harvest gate and the stand-kill helper (Medium)
- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/water-rights.ts#FROST_CROP_HARDINESS_C` publishes `sunflower_flowers: 2` and lists it in `FROST_HARDINESS_PROVISIONAL_CROP_IDS`; `src/farmbench/engine/crop-kill-gates.ts#hardinessThresholdC` has no case and returns 0 °C.
- **Exact fix:** read the single `FROST_CROP_HARDINESS_C` table in `hardinessThresholdC` and keep the provisional disclosure.
- **Positive regression:** −1 °C agrees as damaging in both paths. **Negative regression:** +3 °C no gate.

### OS-05 — Sclerotinia rotation interval is asymmetric for ornamental sunflower (Low)
- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/crop-quality.ts#ROTATION_INTERVAL_YEARS` has `sunflower: 2` but no `sunflower_flowers` row, so `rotationPathogenPressure` uses `Math.max(1, undefined ?? 1) = 1` when ornamental sunflower is the successor, while the shared host group is `sclerotinia`.
- **Exact fix:** add `sunflower_flowers: 2` (and align other sclerotinia hosts) to `ROTATION_INTERVAL_YEARS`.
- **Positive regression:** sunflower → sunflower_flowers prices pressure over a 2-year window. **Negative regression:** unrelated successor unchanged.

### OS-06 — Cut-window deadline is not observable before it closes (Low)
- **Evidence class:** source-verified.
- **Location:** `advanceFlowerEnterpriseNight` emits expiry and settlement notices only; no cut-window notice exists.
- **Exact fix:** emit a scheduled deadline notice per open cut window with field id and `harvest_crop` enabling tool.
- **Positive regression:** three days before window end → notice. **Negative regression:** no open window → none.

## Non-findings (verified correct)

- Bunch identity, 8 stems/bunch and 1.2 lb/bunch; oilseed `sunflower` stays pound-denominated.
- Cut readiness, window and three-cut limit enforced at booking and completion.
- Cooler serviceability/capacity gates and ignored caller grade/price/temperature on hold.
- Cull excluded from florist settlement and routed to the cull channel; paid disposal posts once.
- Demand cap per crop/year and one settlement per crop/year/day.
- Sclerotinia host membership includes `sunflower_flowers`.
