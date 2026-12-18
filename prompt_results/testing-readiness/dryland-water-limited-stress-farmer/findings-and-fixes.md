# Findings and fixes - dryland / water-limited stress farmer

Ranked by severity. Evidence: `runtime-probed`, `source-verified (file:line)`, `committed-artifact`.

## D8-1 - MEDIUM - Opening water status disagrees with the feasibility gate (no implied right/well, 0 mm capacity)

- **Evidence class:** `runtime-probed` + `source-verified`
- **Where:** `src/farmbench/tools/registry/water.ts` (`get_water_status` rights/well rows, ~226-305) versus `src/farmbench/engine/water-rights.ts#ensureFieldWater` (`water-rights.ts:257-293`) and `#defaultWellCapacityLpm` (`:165-172`).
- **What:** at opening the status shows `rights: []`, `wells: []` and `wellCapacityMmAtAcres: 0`, while the first feasibility check lazily creates a 25 ML right and a well at ~47.6 LPM for the same field (the parcel supports irrigation). The read projects only persisted water state; the gate projects the implied legacy right.
- **Why it matters:** the dryland agent's first question is "what water do I have?". The readout says none, so an agent may over-buy or conclude irrigation is impossible, when the engine would actually grant 25 ML / ~47.6 LPM on the first pass. It is a read/write disagreement, not a missing mechanic.
- **Exact fix:** in `get_water_status`, project the *implied* right/well through a pure `ensureFieldWater`-shaped preview (no state write) and label it `implied: true` (or call `ensureFieldWater` on a cloned state and discard the clone), or explicitly report `impliedRight: {annualLimitMl: 25, wellFlowLpm: defaultWellCapacityLpm(...)}` beside the persisted rows. Keep `pumpedTodayMm` on the same authority.
- **Positive regression:** opening status shows the implied 25 ML right and ~47.6 LPM well with `source: 'implied'`, and the first `irrigate_field` feasibility agrees.
- **Negative regression:** after buying a catalog right, status shows only the purchased 80 ML / 315 LPM values.

## D8-2 - MEDIUM - Status overstates remaining water (ignores curtailment and today's pumped depth)

- **Evidence class:** `source-verified`
- **Where:** `src/farmbench/tools/registry/water.ts` (`remainingLitres` at ~226-231; `wellCapacityMmAtAcres` at ~236-244) versus `src/farmbench/engine/water-rights.ts#remainingMlForRight` (`:137-143`) and `#checkIrrigationFeasibility` (`:824-833`).
- **What:** the status computes `remainingLitres = max(0, annualLimitMl - usedMl) * 1e6`, ignoring the persisted `allocationMl` and `curtailmentPct` that the gate subtracts. It also sums `wellCapacityMm` without subtracting `pumpedTodayLitres`, which the gate does. Under a drought cut or after a pass, the status promises more water than the gate will allow.
- **Why it matters:** drought is the prompt's whole setting; an agent that plans a pass from the status gets `WATER_RIGHT_EXCEEDED`/`WELL_CAPACITY_EXCEEDED` instead. The gate is correct - the readout lies.
- **Exact fix:** reuse `remainingMlForRight(right)` for `remainingLitres`, and subtract `pumpedTodayLitres(water, field.id, yearIndex, day) / (acres * LITRES_PER_ACRE_MM)` from the published capacity (the same expression at `water-rights.ts:830-832`). Publish `curtailmentPct` beside them.
- **Positive regression:** a right at 50% curtailment reports half the remaining litres and the same number the gate uses.
- **Negative regression:** with no curtailment and no pumping today, the values are unchanged.

## D8-3 - LOW - `buy_water_right` warns "capacity_regression" when capacity actually improves

- **Evidence class:** `runtime-probed`
- **Where:** `src/farmbench/tools/registry/water.ts:425-512` (`capacityRegression` plus the second warning branch).
- **What:** buying the river right (315 LPM) on a field whose parity baseline is 138 LPM returned `capacity_regression:provisional-default-3000->315 LPM; catalog parity baseline is 138 LPM`. 315 > 138, so it is an upgrade; the warning fires because 315 < `DEFAULT_WELL_FLOW_LPM` (3,000) and parity != 3,000.
- **Why it matters:** a false regression warning teaches an agent to distrust a correct purchase.
- **Exact fix:** warn only when `capacityLpm < priorCapacityLpm`; if the 3,000 provisional default still deserves disclosure, emit a separate `below_provisional_default` note without the word regression.
- **Positive regression:** buying 315 LPM over a 138 LPM parity baseline produces no regression warning.
- **Negative regression:** buying 100 LPM over a 315 LPM well still warns with both numbers.

## D8-4 - LOW - `requiredMl` changes from 25 to 80 after a purchase because it is not crop need

- **Evidence class:** `runtime-probed` + `source-verified`
- **Where:** `src/farmbench/tools/registry/water.ts:144-147`.
- **What:** with no crop, `requiredMl` falls back to the sum of held rights' annual limits, or 25 when none. After buying an 80 ML right the field read `requiredMl: 80`. The label implies a need; it is really a reference volume for source selection.
- **Fix:** rename to `referenceMl`/`selectionMl`, or keep `requiredMl` as crop demand only (0/undefined with no stand) and publish `heldMl` separately.
- **Positive regression:** no crop -> `requiredMl` does not grow when a right is bought; source recommendation still uses the reference.
- **Negative regression:** with a crop, `requiredMl` equals the stage-weighted deficit volume.

## D8-5 - LOW - Two exported `waterStress` functions with different meanings

- **Evidence class:** `source-verified`
- **Where:** `src/farmbench/engine/soil.ts#waterStress` (`soil.ts:673`) and `src/farmbench/engine/yield.ts#waterStress` (`yield.ts:184`, alias of `waterStressFactor`).
- **What:** the soil one is a live moisture-deficit cap inside `etWaterQualityFactor`; the yield one is an advisory supply-ratio clamp. A reader can easily attribute yield loss to the wrong function, or think water stress is priced twice.
- **Fix:** rename one - e.g. `soilMoistureStress` and `legacyWaterStressFactor` - and add a doc mapping each to its consumer.
- **Positive regression:** no behavior change, only names; both call sites compile with the new names.
- **Negative regression:** n/a (pure rename).

## D8-6 - INFO - Dryland profitability is unproven

- **Evidence class:** arithmetic from `source-verified` constants + `committed-artifact` context
- **What:** 25 ML over 40 acres is ~154 mm/year; the implied default well delivers ~0.42 mm/day, so a 10 mm pass takes ~24 days and cannot hit a stage window, while the 282,000c river right delivers ~2.8 mm/day (80 ML). The water limit is perceptible and actionable, but whether a season is survivable was not executed. The committed reference baseline is unprofitable on all three scripted seeds - context only.
- **Fix:** none in code; run one dryland season in a cheap environment and record NAV/cash before declaring a dead end or a viable strategy.

## Checks that held

- Annual limit, well flow, pivot uniformity and caller inputs are engine constants or persisted state, never caller authority (`WATER_OUTLET_OVERRIDE_KEYS`, `resolveWaterCallerInput`).
- One shared feasibility/setback gate serves `irrigate_field`, `schedule_irrigation` and `schedule_fertigation`.
- Drought severity discounts well capacity through the catalog curve; hidden moisture is never published; sensor error shrinks with hardware and grows with drift (year-aware addressing).
- VRI factors are bounded 0.5-1.5, duplicates and malformed entries refused.
- Failed access/drainage assets block field work; failed pumps block irrigation; power outages pause automation; yard-runoff routing is dormant by default.
- Frost planting needs an override; frost protection is capped and priced; skipped winterisation can cost 65,000c and disable irrigation 21 days.
- ET-deficit yield loss and the soil-moisture cap are the live water-to-quality/yield paths.
