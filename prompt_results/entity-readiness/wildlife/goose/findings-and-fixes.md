# Goose/Geese pressure — findings and fixes

Scope: only `goose` and its controls. All findings are source-verified; none were runtime-probed. Severity per prompt rubric.


## WLD-goose-02 — High — stale seasonal-pressure formula

**Claim vs source:** the prompt specifies `0.25 + 0.75xmax(0,1-|day-120|/90)`. Source at src/farmbench/engine/wildlife.ts:216-222 computes `raw = uniform(seed,'wildlife',clock.day,phase,index)` then `round(raw * max(0,1-|day-peakDay|/spreadDays) * 100)/100`. lat.md/precision-agronomy.md:71 documents the source behavior.
**Fix:** correct the prompt/derived docs; do not add a 0.25 baseline (it would fabricate out-of-season animals).
**Positive regression:** on a planted host field at day 120, pressure equals the seeded draw rounded to 2 dp and is reproducible for a fixed seed.
**Negative regression:** outside the seasonal band the species value is exactly 0 and wildlifeObservation publishes all zeros.

## WLD-goose-01 — Medium — stale damage cap

**Claim vs source:** prompt says MAX_WILDLIFE_DAMAGE_SHARE = 0.4; source constant is 0.18 at src/farmbench/engine/wildlife.ts:147 (comment: sum of per-species bands is 0.185).
**Fix:** update prompt/docs to 0.18, or recalibrate with a documented per-species change.
**Positive regression:** with stacked unprotected pressure the factor floors at 0.82.
**Negative regression:** no single field factor below 0.82 is producible.

## WLD-goose-03 — Medium — two economic thresholds

**Claim vs source:** the prompt treats one economicThresholdPressure floor; source uses a 10-day exposure + cheapest-control floor in wildlifeFieldFactor (wildlife.ts:386,445-455, ~0.079 for `goose`) and a 90/120-day exposure decision in wildlifeTreatmentDecision (:319-337, repellent 0.024 / bird_netting 0.049), which is what tools publish.
**Fix:** share one exposure authority between the two call sites.
**Positive regression:** status threshold equals the pressure at which wildlifeFieldFactor first applies damage.
**Negative regression:** a pressure between the two old thresholds no longer shows "no payback" while silently damaging.

## WLD-goose-05 — High — advisory-only payback gate in public tool

**Claim vs source:** the prompt expects below-threshold observations not to command a control purchase; source enforces payback only when options.requireEconomicPayback === true (wildlife.ts:562-565,607-609), and the dispatcher handler never sets it (src/farmbench/tools/registry/wildlife.ts:117-122), returning economicPaybackAdvisoryOnly true.
**Fix:** pass the flag or expose an explicit enforcePayback tool argument and reject with BELOW_ECONOMIC_THRESHOLD.
**Positive regression:** above-threshold install posts the cost and returns payback true.
**Negative regression:** below-threshold install returns BELOW_ECONOMIC_THRESHOLD with unchanged cash and ledger.

## WLD-goose-04 — Medium — per-acre benefit vs acre-scaled cost

**Claim vs source:** installWildlifeControl charges field.acres x costCentsPerAcre (wildlife.ts:593-596) while wildlifeTreatmentDecision reports per-acre netBenefitCentsPerAcre (:338-342,601-606).
**Fix:** scale decision loss by field acres or label the advisory explicitly as per-acre.
**Positive regression:** a 40-acre install reports net benefit matching the 40x cost.
**Negative regression:** a large-field install no longer shows a positive advisory while total cash cost exceeds total avoided loss.

## WLD-goose-08 — Low — all-zero scout opens the damage seam

**Claim vs source:** recordWildlifeObservation always creates field.wildlife (wildlife.ts:684-706) even when the observation is all zero; damage remains gated by planted stand and vulnerable day (:435-442), but the seam exists.
**Fix:** skip seam creation when every value is 0, or document the opt-in explicitly.
**Positive regression:** a scout on a planted host field activates the documented damage path.
**Negative regression:** a scout on fallow/out-of-season ground leaves no hidden-pressure seam.

## Finding inventory

| ID | Severity | Status |
|---|---|---|
| WLD-goose-02 | High | confirmed source drift |
| WLD-goose-05 | High | advisory economic gate |
| WLD-goose-01 | Medium | stale constant |
| WLD-goose-03 | Medium | divergent thresholds |
| WLD-goose-04 | Medium | cost/benefit unit mismatch |
| WLD-goose-08 | Low | seam opt-in side effect |
