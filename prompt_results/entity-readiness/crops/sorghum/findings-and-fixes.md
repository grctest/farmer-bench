# Findings and fixes — Sorghum (millet) (`sorghum`)

Overall verdict: **Partially functional**. Technical support: **Partially functional**. Economic viability: **Not verifiable**.

Evidence classes: **source-verified** = direct read of a current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless otherwise labelled.

Current finding count: **3** (resolved findings are listed separately and are not counted).

## Ranked findings (current)

### F-SOR-02 — Medium: US No.1 grade unreachable at the 56 lb/bu sorghum band

**Status**: Current. **Evidence class**: source-verified.

**Evidence**: `harvest.ts#harvestGrade:188` hardcodes US No.1 at `testWeight >= 58`; the sorghum grain profile is 56-56 lb/bu and `crop-quality.ts#grainTestWeightBand:1782-1827` returns that band.

**Fix**: Give the low-test-weight band its own top-grade ladder or normalise the realised test weight to the crop band in `crop-quality.ts#grainTestWeightBand` / `harvest.ts#harvestGrade`.

**Positive regression scenario**: A high-quality sorghum lot at 56 lb/bu reaches its top published grade.

**Negative regression scenario**: A light lot below the crop floor is still docked.

### F-SOR-03 — Low: Jul 5 planting to maturity before frost not runtime-probed

**Status**: Current. **Evidence class**: source-verified.

**Evidence**: `FINAL_PLANTING_DAYS.sorghum=170` (`timing-curves.ts:910`), 1,300 GDD at a 10 C base (`sorghum.json`), harvest window closes Oct 31; no fixed-seed dispatcher probe was run.

**Fix**: Run an authorised fixed-seed playthrough and assert the stated unit/binding/regrade outcome.

**Positive regression scenario**: A Jul 5 planting reaches mature within the horizon.

**Negative regression scenario**: A post-day-170 planting voids coverage and misses maturity.

### F-SOR-04 — Low: Advertised stress helpers are advisory without production callers

**Status**: Current. **Evidence class**: source-verified.

**Evidence**: `yield.ts#waterStressFactor:89` has no caller; `timing-curves.ts#lodgingLossFactor:694` is called only by `validity/metamorphic.ts:120`. The live ET-Ky path is `etDeficitYieldFactor` (`yield.ts:293-309`).

**Fix**: Wire the named helper into the live path or mark it deprecated in the public schema/docs; do not count it as a settlement mechanic.

**Positive regression scenario**: Response is identical whether the helper is called or not.

**Negative regression scenario**: Removing the helper does not change settlement.

## Now-fixed / resolved (no longer reproduce)

### F-SOR-01 — High: Prompt premise 'no WATER_STRESS_KY entry / generic fallback' is stale

**Status**: Resolved. **Evidence class**: source-verified.

**Evidence**: `yield.ts#WATER_STRESS_KY.sorghum={overall:0.65}` (`:197-200`) with a comment explaining it replaces the emergent fallback; `waterStressCropIdFor('sorghum')->'sorghum'` (`:224`) and `waterStressStageFor` returns `overall` for every stage (`:263`). The hedge is shallower than corn's 1.3/1.5.

**Fix**: None required; keep the explicit band.

**Positive regression scenario**: A dry-site ET deficit cuts sorghum yield through Ky=0.65, less than corn's.

**Negative regression scenario**: An unmapped crop still falls back safely without a harsh default.


## Now-fixed items (verified against current source)

- F-SOR-01 resolved: explicit shallow Ky (`yield.ts:197-200`) replaces the missing-entry premise.
- Earlier caller-controlled sale pricing is fixed: every outlet calls `market-sale-paths.ts#settledLotPriceCents` (market-channels.ts:933, markets-tool-sell-spot.ts:522, markets-specialty.ts:1299, markets.ts:612, logistics.ts:1627).
- Proposed-order seed charging with no bound machine/operator is fixed: work orders bind or queue via `registry-work-order-activation.ts` and `isBoundWorkOrder` gates seed consumption.
- The prompt's `MULCH_BONUS_CROPS` caution is resolved: the set is in `timing-curves.ts:1066-1075` and consumed at `crop-completion.ts:834`.
- Sorghum grain-handling profile (56 lb/bu, 13-14% ideal, 13-13.5% safe, 18% severe) is present and clamped in `grainTestWeightBand`.
- `ip_sorghum` resolves to an approved SKU (`specialty-contracts.ts:757`).

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
