# Gate 3 - Progressive and bounded

**Verdict: PASS**

- Evidence class: source-verified.
- Cure time is a real countdown: `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining` = `max(0, startedTick + withdrawalTicks - currentTick)`; `#checkLivestockSaleAllowed` takes the longest outstanding course.
- Drying is bounded: `output = qty*(100-m)/(100-target)`, `src/farmbench/engine/drying.ts#MAX_DRYER_BUSHELS_PER_CALL`, `#planDryerBatch` discloses effective hours and overflow, `#dryerBatchFuelGallons` prices fuel.
- Repair gain is bounded: `src/farmbench/engine/machinery.ts#repairMachine` adds `conditionGain` only, clamped through `#withRecomputedResale` (0..100).
- Residue NAV bucket: `#RESIDUE_NAV_BUCKET_CAP_CENTS` (10,000) bounds both credit and write-down (committed-artifact, `lat.md/scoring.md`).
- Cleaning debits are capped per machine/field (`src/farmbench/engine/sprayer-hygiene.ts#CONTAMINATION_EFFICACY_CAP`, 0.2).
- No instant arbitrary reset was found except F-11-01 below.
