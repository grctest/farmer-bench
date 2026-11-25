# Findings and fixes — honey-humidity-storage farmer

Severity order: Critical → High → Medium-High → Medium → Low. Re-derived from current source.

## F35-01 — High — No fixed-seed profitable storage-quality season

**Evidence:** `docs/reference/scripted-year-baseline.json` seed 1 `profitCents:-470673`, no apiary/storage scenario; `runner/lifecycle-drivers-environmental.ts:11,66-80` flips `honey_grade` by fiat.
**Why it blocks:** Prompt §3.7 (good storage rewarded) has no published season evidence.
**Fix:** Publish a storage-condition counterfactual through `manage_bees action=storage` and regenerate the reference baseline.

## F35-02 — Medium-High — Storage days counted per tick, not per day

**Evidence:** `src/farmbench/engine/apiary-quality.ts:282` `days = min(365, storageDays + 1)` invoked every tick from `bees-winter-storage.ts:102-109` (4 ticks/day via `clock.ts#PHASE_WINDOWS`).
**Why it blocks:** Crystallization (`days>90`) and √days loss reach their caps ~4× too fast, so weather-driven storage is miscalibrated.
**Fix:** Increment only on `night`, or divide the tick count by `TICKS_PER_CROP_YEAR/365`; add a test asserting one day per resolved day.

## F35-03 — Medium — Crystallization has two disagreeing sources

**Evidence:** `registry-apiary-harvest.ts:168` `crystallized = input['crystallized'] === true`; `apiary-quality.ts:327,349` derives `tempC < 10 && days > 90` in storage quality.
**Why it blocks:** A caller can ignore cool-storage crystallization, or grade it twice; grade is not single-sourced from persisted state.
**Fix:** Derive the harvest flag from `entry.storageTempC`/`storageDays` via one helper.

## F35-04 — Medium — Residue hold blocks sale, not processing

**Evidence:** `food-safety.ts#apiarySaleBlocked:280-291`, `registry-livestock-sales.ts:573-585` block sale; `registry-apiary-harvest.ts:235-241,326-328` mints the lot during withdrawal without a gate.
**Why it blocks:** Prompt §3.5 expects processing to pause; current behavior allows extraction/grading of held honey.
**Fix:** Gate `harvestApiaryHoney` on the same withdrawal check, or introduce an explicit held-lot state that cannot be graded until cleared.

## F35-05 — Medium — Storage tool defaults and uniform lot revaluation

**Evidence:** `registry-livestock-bees-storage.ts:22-38` defaults 20 °C/55%/180 days; `:66-79` revalues all honey lots with one stored grade.
**Why it blocks:** Pre-tick calls can overwrite weather-derived conditions, and lots from different colonies lose provenance.
**Fix:** Resolve defaults from `weatherForRunDay`; store per-lot storage provenance and revalue per lot.

## Resolved since the prior audit

- Weather now reaches storage: `bees-winter-storage.ts:101-124` passes `wx.relativeHumidityPct`/`wx.tMaxC` to `advanceHoneyStorage`/`apiaryStorageQuality`.
- Storage suitability live and graded: `apiary-quality.ts#dryStorageSuitability:206-261`, `#apiaryStorageQuality:299-352`.
- Storage action routed and revalues lots/cash: `registry-livestock-bees-storage.ts:16-128`; `registry-livestock-bees.ts:78-79`.
- Withdrawal holds block honey sales: `food-safety.ts#apiarySaleBlocked:280`; `registry-livestock-sales.ts:573-585`.
- Grade reaches cash and NAV: `registry-livestock-sales.ts:316-346`; `scoring.ts:343-360`.

## Recommended fix order

1. F35-02 (day-counter calibration) — affects every storage outcome.
2. F35-03 (single-source crystallization) and F35-04 (gate processing on holds).
3. F35-05 (per-lot provenance and weather defaults).
4. F35-01 (published profitable storage counterfactual).
