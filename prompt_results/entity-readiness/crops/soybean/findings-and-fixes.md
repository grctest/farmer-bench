# Findings and fixes — Soybeans (`soybean`)

Overall verdict: **Partially functional**. Technical support: **Partially functional**. Economic viability: **Not verifiable**.

Evidence classes: **source-verified** = direct read of a current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless otherwise labelled.

Current finding count: **2** (resolved findings are listed separately and are not counted).

## Ranked findings (current)

### SB-02 — Low: Legacy `waterStressFactor` is advisory-only with no live caller

**Status**: Current. **Evidence class**: source-verified.

**Evidence**: `waterStressFactor` is defined at `yield.ts:89` and aliased as `waterStress` at `:175`; a caller search finds no production use. Live soybean water stress is `WATER_STRESS_KY.soybean` {overall:0.85, R1_R2:0.5, R3_R5:1.1} (`yield.ts:192,250-253`) consumed through `etDeficitYieldFactor` (`:293-309`) by `agronomy.ts:150-164`.

**Fix**: Wire the named helper into the live path or mark it deprecated in the public schema/docs; do not count it as a settlement mechanic.

**Positive regression scenario**: An R3-R5 ET deficit cuts soybean yield through Ky=1.1.

**Negative regression scenario**: Calling `waterStressFactor` from a tool cannot change a harvested lot.

### SB-03 — Low: Published magnitudes carry `confidence: low` provenance

**Status**: Current. **Evidence class**: source-verified.

**Evidence**: `catalog/data/crops/soybean.json:81-105` marks calendar/GDD/seeding/economics entries as estimate or fs25_reference with `confidence: low`.

**Fix**: Keep provenance surfaced in `get_crop_guide`; do not present estimate/low magnitudes as calibrated measurements.

**Positive regression scenario**: `get_crop_guide` returns the provenance band alongside the number.

**Negative regression scenario**: A test treating 70 bu/ac or 1,150¢/bu as calibrated fails against the metadata.

## Now-fixed / resolved (no longer reproduce)

### SB-01 — High: Catalog storage_sensitive flag ignored by the engine's storage-spoilage mirror

**Status**: Resolved. **Evidence class**: source-verified.

**Evidence**: `STORAGE_SENSITIVE_CROP_IDS` lists barley/canola/corn/corn_early/dry_bean/oats/sorghum/soybean/sunflower/winter_wheat (`catalog/crops.ts:250-261`) with a load-time flag/mirror assertion (`crops.ts:133-140`); `isStorageSensitiveCrop` is consumed by `crop-quality.ts#grainGradeAfterStorageDays` (`:1198,:1224,:1863-1872`) and `market-system.ts` (`:129`).

**Fix**: None required; keep the load-time assertion so the mirror cannot drift.

**Positive regression scenario**: A wet flagged lot held 30 days regrades faster and earns less than a dry lot.

**Negative regression scenario**: An unflagged crop cannot claim storage-sensitive spoilage.


## Now-fixed items (verified against current source)

- Earlier caller-controlled sale pricing is fixed: every outlet calls `market-sale-paths.ts#settledLotPriceCents` (market-channels.ts:933, markets-tool-sell-spot.ts:522, markets-specialty.ts:1299, markets.ts:612, logistics.ts:1627).
- Proposed-order seed charging with no bound machine/operator is fixed: work orders bind or queue via `registry-work-order-activation.ts` and `isBoundWorkOrder` gates seed consumption.
- The prompt's `MULCH_BONUS_CROPS` caution is resolved: the set is in `timing-curves.ts:1066-1075` and consumed at `crop-completion.ts:834`.
- The 40 lb/ac legume N credit and +2% rotation quality are consumed by live code: `crop-completion-harvest.ts:558` and `crop-quality.ts#refinedRotationQualityFactor` (`:582`) via `agronomy.ts:1503`; canola-only exclusion at `crop-quality.ts:571-578`.
- The 0.5 bu/ac soybean shatter rule is live in `calibrated-weather.ts#soybeanShatterBushelsPerAcre:471-479` consumed at `crop-completion-harvest.ts:533`; calibrated drydown/EMC is in `calibrated-weather.ts:404-417`.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
