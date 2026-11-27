# Findings and fixes: Sorghum (millet) (`sorghum`)

Severity rubric: Critical (core-loop blocker/state corruption/money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localised schema/document/helper drift).
Every finding is source-verified; no finding depends on a runtime probe that was not run.

## F-SOR-01 - Prompt premise "no WATER_STRESS_KY entry / generic fallback" is stale

**Severity**: High. **Evidence class**: source-verified.

**Evidence**: src/farmbench/engine/yield.ts#WATER_STRESS_KY now has an explicit sorghum entry { overall: 0.65 } with a comment that it replaces an emergent fallback; waterStressCropIdFor maps sorghum explicitly. The drought hedge is shallower than corn (1.3 overall / 1.5 VT_R1) but is no longer a "missing entry".

**Fix**: Update the prompt/design docs to describe the explicit 0.65 Ky entry and re-derive the drought-hedge thesis from that constant.

**Regression scenarios**: Positive: an ET deficit cuts sorghum yield by 0.65x the corn response. Negative: a forged sorghum-specific Ky of 1.5 is never read.

## F-SOR-02 - US No. 1 grade unreachable at the 56 lb/bu sorghum band

**Severity**: Medium. **Evidence class**: source-verified.

**Evidence**: src/farmbench/engine/harvest.ts#harvestGrade US No. 1 threshold >=58; src/farmbench/engine/crop-quality.ts#grainTestWeightBand returns published.max=56 and min=56 for sorghum.

**Fix**: Publish a sorghum-specific grade ladder or compare test weight against the crop band instead of the corn/soy 58/54 thresholds.

**Regression scenarios**: Positive: clean sorghum at 56 lb/bu earns the top published grade. Negative: sub-band sorghum is docked.

## F-SOR-03 - Jul 5 planting to maturity before frost not runtime-probed

**Severity**: Low. **Evidence class**: source-verified.

**Evidence**: Source arithmetic: FINAL_PLANTING_DAYS.sorghum=170; gdd target 1,300 at 10 C base; harvest window closes Oct 31. No fixed-seed dispatcher probe was run, so terminal-state reachability is not established.

**Fix**: Run an authorised fixed-seed probe planting on day 186 (Jul 5) and assert stand.mature before the Oct 31 harvest end.

**Regression scenarios**: Positive: late-Jul planting matures and is sellable. Negative: an even later planting is voided and does not mint a lot.

## F-SOR-04 - Advertised stress helpers are advisory without production callers

**Severity**: Low. **Evidence class**: source-verified.

**Evidence**: src/farmbench/engine/yield.ts#waterStressFactor and src/farmbench/engine/timing-curves.ts#lodgingLossFactor have no live caller (lat.md/crops.md confirms advisory); live ET Ky path is etDeficitYieldFactor.

**Fix**: Mark advisory or remove from the cited surface.

**Regression scenarios**: Positive: removing the alias leaves settlement unchanged. Negative: live ET deficit still moves yield through WATER_STRESS_KY.
