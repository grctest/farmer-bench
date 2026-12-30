# Gate 3 — Progressive and bounded

**Verdict: Partial** (source-verified)

**Bounded progression (working):**

- **Protein** — `barleyProteinPctFromNitrogen` = `9.5 + (effectiveN − 60) × 0.022`, clamped 7–16 %; top-dress weighs 1.6, side-dress 1.2. Over-band (`> 12.5`) forces `feed` in `maltingBarleyQuality`. Verified values for soil N supply 20: 60 lb/ac → 9.94 %, 100 → 10.82 %, 160 → 12.14 %, 177 → 12.51 % (feed), 110 top-dress → 12.49 %, 120 top-dress → 12.84 % (feed).
- **Shatter** — `standingShatterPct` (same curve as `shatterLossFactor`) accrues each Night past maturity with `Math.max(stand.shatterPct, ...)` so it is monotone and never resets; harvest `daysDelayed` adds the dryness term.
- **Bin shrink** — `grainNightShrinkLoss` clamps `binMixingSpoilageShare` to `≤0.25` and `binSpoilageLossBu` to the lot quantity; `storage_sensitive` barley ages at ×1.5 days in `grainGradeAfterStorageDays`.
- **Heating** — `siloHeatingRisk` requires moisture >15 %, temp >15 °C and >12 h holding; loss is `SILO_HEATING_LOSS_RATE_PER_DAY = 0.002`/day via `siloHeatingLossBu`.
- **Germination decay** — `germinationDecayPctPer30Days` 12 (wet+overheated), 5 (either), 1 (dry/cool); `decayedGerminationPct` floors at 0; `advanceStoredCropQuality` demotes a malting lot to `feed` as soon as germination <95.
- **DON** — clamped `0..1` `diseasePressure`; `donAdjustedMycotoxinRisk` clamps 0..100 and takes the max of storage and field risk; `MALTING_DON_REJECT_RISK_PCT = 50`.
- **Grade aging** — `grainGradeAfterStorageDays`: `malting` → `feed` at 180 effective days, `sample` at 365 (`storage_sensitive` ×1.5 ⇒ 120 and ~243 calendar days).

**Gaps lowering the verdict:**

1. **Early-planting calendar penalty missing (F5).** `calibratedPlantingCropForCrop('barley')` maps to `spring_grain` whose `optimalStartDay` is 91 (Apr 1) and `lateTiers` begin at 122 (May 2); the earlier catalog window end is Apr 25 (115). Planting before day 91 receives no date penalty (only the cold-seedbed `germinationFactor` path applies).
2. **No unharvested carry-over marker for barley (F4).** `UNHARVESTED_HISTORY_MARKERS` contains only `pumpkin` and `dry_bean`; `withUnharvestedCarryoverMarker` is a no-op for barley, so the next year's `unharvestedCarryoverFitnessFactor` is neutral even after a skipped barley harvest.
3. **Malting drying heat** — the dryer ceiling is `MAX_DRYING_AIR_TEMP_C = 60` for barley (F7); only dry beans get a lower 35 °C ceiling.
