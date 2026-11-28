# Findings and fixes: Sorghum (millet) (`sorghum`)

Severity rubric: Critical (core-loop blocker/state corruption/money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localised schema/document/helper drift).
Every current finding is **source-verified** against the checked-out source; no finding depends on a runtime probe that was not run. Items previously reported but now fixed are listed at the end and are not counted as current findings.

## F-SOR-02 - US No.1 grade unreachable at the 56 lb/bu sorghum band

**Severity**: Medium. **Evidence class**: source-verified.

**Evidence**: harvest.ts#harvestGrade hardcodes US No.1 at >=58 lb/bu; crop-quality.ts#grainTestWeightBand returns published.max=min=56 for sorghum.

**Fix**: Normalise the realized test weight to the crop band or give sorghum a published top grade in harvestGrade/grainTestWeightBand.

**Regression scenarios**:

- Positive: a high-quality sorghum lot at 56 lb/bu reaches its top published grade
- Negative: a light lot below the crop floor is still docked

## F-SOR-03 - Jul 5 planting to maturity before frost not runtime-probed

**Severity**: Low. **Evidence class**: source-verified.

**Evidence**: FINAL_PLANTING_DAYS.sorghum=170; 1,300 GDD at a 10 C base; harvest closes Oct 31. No fixed-seed dispatcher probe was run.

**Fix**: Run an authorised fixed-seed playthrough asserting a mature stand before first frost.

**Regression scenarios**:

- Positive: a Jul 5 planting reaches mature within the horizon
- Negative: a post-day-170 planting voids coverage and misses maturity

## F-SOR-04 - Advertised stress helpers are advisory without production callers

**Severity**: Low. **Evidence class**: source-verified.

**Evidence**: yield.ts#waterStressFactor and timing-curves.ts#lodgingLossFactor have no production caller; the live ET-Ky path is etDeficitYieldFactor.

**Fix**: Wire the named helpers into the live path or mark them deprecated in the public schema/docs.

**Regression scenarios**:

- Positive: response identical whether the helper is called or not
- Negative: removing the helper does not change settlement

## Now-fixed items (removed from the current finding count)

- F-SOR-01: Prompt premise 'no WATER_STRESS_KY entry / generic fallback' is stale — RESOLVED — **fixed at current source**: yield.ts#WATER_STRESS_KY.sorghum={overall:0.65} with a comment that it replaces an emergent fallback; waterStressCropIdFor maps sorghum explicitly and waterStressStageFor returns 'overall' for every stage. The hedge is shallower than corn's 1.3/1.5.
- The prompt's 'no WATER_STRESS_KY entry / generic fallback' premise is resolved by an explicit shallow sorghum Ky (yield.ts#WATER_STRESS_KY.sorghum={overall:0.65}).
- Sorghum grain-handling profile (56 lb/bu calibrated band, 13-14% ideal, 13-13.5% safe) is present and clamped in grainTestWeightBand.
- Header scope for sorghum is explicitly covered by the corn header (scheduler/machine-capability.ts#headerCoversCrop).
