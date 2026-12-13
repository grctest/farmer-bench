# Postharvest DON mycotoxin sample-grade farmer - findings and fixes

Ranked Critical / High / Medium / Low. Every finding is **source-verified** against current `src/farmbench`; runtime was not re-probed (fixed setup for any future probe: `--seed 1`, current ruleset, "standard diversified farm", 365 days).

Severity meaning: **Critical** = the loop cannot run or is unwinnable; **High** = the core lens mechanic is materially wrong or unreachable; **Medium** = partial, misleading or uncalibrated seam; **Low** = cosmetic, advisory or robustness.

## Summary

| Severity | Count | Ids |
|---|---|---|
| Critical | 0 | - |
| High | 1 | F63-1 |
| Medium | 4 | F63-2, F63-3, F63-4, F63-5 |
| Low | 4 | F63-6, F63-7, F63-8, F63-9 |

Prior-audit items re-checked: the advisory-only suspicion is **resolved** - the grade gate runs at every grain outlet and field DON composes into the index (`src/farmbench/engine/drying.ts:1371-1374`, `1465-1473`; `src/farmbench/engine/crop-quality.ts:1877-1892`). The old "equilibrium never reaches the grade gate" item is also **resolved**: `mycotoxinRiskContextForLot` now supplies `aerationEquilibriumTargetPct` (`src/farmbench/engine/drying.ts:1274-1298`, `1348-1356`). The prompt's remaining caveat is re-confirmed and extended: the sales readout and dockage preview compute the index at a hardcoded 20 C without the catalog profile while reporting the profile-aware grade (F63-1), and the shared gate falls back to 20 C for most lots (F63-2).

## High

### F63-1 - The sales readout prices the mycotoxin index on different inputs from the grade gate

- Evidence class: source-verified.
- Location: `src/farmbench/engine/observe-views.ts:888-896` (sales slice `mycotoxin`), `src/farmbench/engine/observe-views-slices.ts:316-321` (`elevatorDockagePreview.inspectionRecommended`); contrast `src/farmbench/engine/drying.ts:1561-1575` (`ownMycotoxinRiskIndexForCoStorage`), `src/farmbench/engine/food-safety.ts:278-281` (`lotBinTemperatureC`), `src/farmbench/tools/registry/logistics.ts:1717-1722`, `src/farmbench/tools/registry/markets-tool-sell-spot.ts:587-601`, `src/farmbench/tools/registry/observability.ts:282-310`.
- Why: the readout calls `mycotoxinRiskIndex(moisture, 20, wetHours, { donRiskPct })` - a literal 20 C and no handling profile - while the gate calls the same curve with `lotBinTemperatureC(lot)` and `mycotoxinRiskContextForLot(lot)` (catalog profile + DON + equilibrium). For a lighter-test-weight or lower-safe-moisture crop the gate coefficient is higher than the readout's, so a lot can be graded `sample` while `sampleGradeSuspected` is false; for an aerated cool bin the readout is pessimistic; a recorded hot bin reading is ignored. The agent is asked to make a DON/storage decision from a number that is not the decision rule.
- Exact fix: extract one helper `mycotoxinRiskForLot(lot) = mycotoxinRiskIndex(lot.moisturePct, lotBinTemperatureC(lot), lot.wetHoldingHours ?? 0, mycotoxinRiskContextForLot(lot))` and use it in `observe-views.ts`, `observe-views-slices.ts`, `ownMycotoxinRiskIndexForCoStorage` and the `sell_spot` path. Publish `grainTemperatureC` alongside it.
- Positive regression: for every lot, `readout.mycotoxinRiskIndex === Math.round(gate risk)` and `sampleGradeSuspected === (effectiveGradeForLot(lot) === 'sample')` whenever no other cap applies.
- Negative regression: a lot with no moisture still publishes a null index.

## Medium

### F63-2 - No harvest-time grain temperature; three provisional temperatures disagree

- Evidence class: source-verified.
- Location: `src/farmbench/engine/food-safety.ts:278-281` (20 C fallback), `src/farmbench/tools/registry/observability.ts:234`, `286` (25 C), `src/farmbench/engine/market-system.ts:573`, `670` (25 C); only writers: `src/farmbench/engine/storage-logistics.ts:93-113` (aeration), `src/farmbench/engine/bin-entry.ts:208-240` (bin entry).
- Why: the index's temperature term is `max(0, T - 10)`. A freshly harvested lot has no recorded temperature, so the gate prices it at 20 C while the storage readout and Night heating assume 25 C - regardless of weather, season or crop. Warm wet holding cannot actually be warm until the agent aerates or enters the bin, a cold snap changes nothing, and the "cool dry bin" counterfactual measures the aeration action rather than the weather.
- Exact fix: stamp `grainTemperatureC` at harvest from the stand/soil/air reading, update stored lots each Night from bin air, and route every surface through `lotBinTemperatureC` (delete the 25 C locals).
- Positive regression: a lot harvested in a 30 C spell indexes higher than the same lot at 12 C, and a Night aeration lowers the next day's index.
- Negative regression: a lot with an explicit `binTemperatureC` is unchanged.

### F63-3 - `effectiveGradeForLot` fails open on a moisture-less hazardous lot while the spot cap fails closed

- Evidence class: source-verified.
- Location: `src/farmbench/engine/drying.ts:1465-1466`, `1561-1564` (null index returns grade) vs `src/farmbench/engine/crop-quality.ts:2663-2668` (`failClosed`).
- Why: the shared gate returns the persisted grade when moisture is missing, even with `donRiskPct` at 80 or wet-holding hours; `settlementGradeCapForLot` caps the same state to `sample`. Two sale paths disagree and the "authoritative" shared gate is the lenient one.
- Exact fix: when `moisturePct` is absent and `(donRiskPct ?? 0) > 0 || (wetHoldingHours ?? 0) > 0`, use the spot path's 14% fallback for moisture (or return `sample`); keep the null-index behaviour only for lots with no hazard inputs.
- Positive regression: a moisture-less lot with DON 80 grades `sample` at every outlet.
- Negative regression: a clean produce lot with no moisture and no DON keeps its grade.

### F63-4 - Whole-field wheat harvest persists no field DON, the zoned path does

- Evidence class: source-verified.
- Location: `src/farmbench/engine/crop-completion-harvest.ts:966-980` (`donRiskPct` set only under `if (crop.id === 'barley')`), `1326-1327`; contrast `src/farmbench/engine/crop-zone-commit.ts:472-533` (`winter_wheat` and `barley` both stamp), `1092-1094`.
- Why: the Fusarium timing adjustment is computed for wheat on both paths, but only the zoned path persists it as `donRiskPct`. The same wheat crop enters storage with a DON floor when harvested in zones and without one when harvested whole-field, so the sample cap and malting-style refusal depend on harvest style rather than on the season's disease truth.
- Exact fix: stamp `donRiskPct` for every crop whose `fusariumTimingAdjustment` runs, on both whole-field and zoned paths, from the same helper.
- Positive regression: a wheat lot harvested whole-field after a high-pressure unsprayed head window carries the same `donRiskPct` as its zoned equivalent.
- Negative regression: a dry, clean head window stamps no DON.

### F63-5 - `sell_spot`'s sample cap omits the co-storage contagion the shared gate applies

- Evidence class: source-verified.
- Location: `src/farmbench/tools/registry/markets-tool-sell-spot.ts:620-626` (`settlementGradeCapForLot`), `src/farmbench/engine/crop-quality.ts:2641-2678`; contrast `src/farmbench/engine/drying.ts:1465-1473`, `1482-1485`, `1541-1560` (`coStoredMycotoxinRisk`).
- Why: `effectiveGradeForLot` raises a clean lot's risk by a bounded share of a wet co-stored mate (cap 25 points), while the spot cap prices only the lot's own risk. A co-stored lot can be `sample` in the quote/Night fill and pay a better grade at spot, so the two "authoritative" gates disagree by up to the contagion cap.
- Exact fix: compute `spotGrade` from `effectiveGradeForLot` (or pass `coStoredMycotoxinRisk` into `settlementGradeCapForLot`) so all outlets share one risk.
- Positive regression: a clean lot co-stored with a heating wet mate grades `sample` at spot exactly when the quote says so.
- Negative regression: an isolated lot prices as today.

## Low

### F63-6 - The settlement ticket's mycotoxin dockage line has no production caller

- Evidence class: source-verified.
- Location: `src/farmbench/engine/elevator.ts:895` (input field), `958` (ticket line).
- Why: `mycotoxinDockageCents` is declared and printed but never supplied by a handler. Today that is correct - the penalty reaches cash once through the grade price - but it is a ready-made double-charge seam for a future caller.
- Exact fix: delete the field or document on it that the grade cap already prices mycotoxin, and add a test asserting no caller passes both a sample grade and a mycotoxin dockage.
- Positive regression: the "sample penalty once" invariant is pinned by a test.
- Negative regression: existing ticket shapes are unchanged.

### F63-7 - The readouts omit the index inputs, so the agent cannot reconcile the number

- Evidence class: source-verified.
- Location: `src/farmbench/engine/observe-views.ts:904-948` (sales slice fields), `src/farmbench/tools/registry/observability.ts:305-360` (`get_storage_status` grain rows).
- Why: `donRiskPct`, `grainTemperatureC` and the coefficient source (catalog profile or default) are not published beside the index, so an agent cannot tell why a lot is suspect or how to fix it. `get_storage_status` does publish the temperature basis but not DON or the profile.
- Exact fix: publish `grainTemperatureC`, `donRiskPct` and a short `mycotoxinBasis` (profile crop id or `default`) beside the index.
- Positive regression: every published index can be recomputed from published fields.
- Negative regression: no extra keys for a lot with no moisture reading.

### F63-8 - The sample cap is silently disabled for lots without a published test-weight band

- Evidence class: source-verified.
- Location: `src/farmbench/engine/crop-quality.ts:2661-2668` (`suspect = band !== undefined && ...`), `2616-2632` (`publishedTestWeightBandForCrop` only reads grain/oilseed profiles).
- Why: a lot whose crop has no grain/oilseed test-weight band is never capped by the index on the spot path, even at index 100. All grain/oilseed profiles publish a band, so this is a boundary for root/produce lots that reach bushel pricing paths rather than a grain-enterprise defect.
- Exact fix: gate on the handling profile's existence rather than on a test-weight band, or use the default coefficient when the band is absent.
- Positive regression: a non-grain lot with a high index is capped instead of silently passing.
- Negative regression: every grain lot grades exactly as today.

### F63-9 - NAV carries a refused/sample lot at full book value

- Evidence class: source-verified.
- Location: `src/farmbench/engine/scoring.ts:800-810` (inventory sums `lot.valueCents`), `1063-1069` (`computeNav`), `1084-1093` (forced-liquidation haircuts).
- Why: the sample cap and the barley DON refusal are sale-time only; they never rewrite `valueCents`. A barley lot with DON >= 50 has no cash outlet (refused with zero payable, disposal cost only) yet still counts at full book value in NAV, so the score overstates a condemned lot.
- Exact fix: persist the sample/refusal cap into the lot value at Night (or apply a sample haircut in `collectRawSums` for refused lots), so NAV and realizable cash agree.
- Positive regression: a refused lot's NAV contribution drops to its disposal value.
- Negative regression: a sound lot's NAV is unchanged.
