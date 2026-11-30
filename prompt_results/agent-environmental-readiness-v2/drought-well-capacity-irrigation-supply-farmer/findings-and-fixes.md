# Findings and fixes — drought-well-capacity-irrigation-supply-farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` on 2026-11-30; the existing result folder was read for historical leads only. Evidence labels: **source-verified** (direct current-source reads), **committed-artifact** (checked-in runner/lens/baseline config). No live model provider, no full test suite and no `bun test` were run this pass; source-verified and committed-artifact claims only. Prior runtime probes were not repeated.

## Still open (4)

### Medium — Drought never raises pumping energy [source-verified]
irrigationEnergyCostCents (:518) charges a flat pumping cost per litre and is not raised by droughtSeverityForState even though lower well capacity implies deeper pumping and higher energy, so a valid-right farm is supply-limited but not cash-penalised on energy.

**Fix:** Scale irrigationEnergyCostCents by droughtSeverityForState (e.g. divide by well-capacity efficiency) and book the higher cost once per delivered litre.

**Positive regression:** A severe-drought litre costs more energy than a normal-year litre at the same seed.

**Negative regression:** A no-drought year keeps the baseline cost; a refusal delivers no water and posts no energy.

### Medium — WELL_CAPACITY_EXCEEDED refusal carries no enabling tool [source-verified]
checkIrrigationFeasibility (:360) returns WELL_CAPACITY_EXCEEDED (:471) with no enablingTool, so the agent cannot tell which action (reduce litres, buy a larger right, or wait) would clear the refusal.

**Fix:** Attach an enablingTool and the discounted capacity ceiling to the refusal payload from wellCapacityMm (:270).

**Positive regression:** The refusal names a concrete next action and the maximum deliverable litres.

**Negative regression:** A feasible pass still succeeds; a forged caller severity cannot bypass the gate.

### Medium — get_water_status omits discounted capacity and energy [source-verified]
The water readout does not expose the purchased well's drought-discounted capacity or the per-litre energy, so the agent cannot plan a pass against the real supply limit before it is refused.

**Fix:** Publish droughtSeverityForState, wellCapacityMm (:270) and irrigationEnergyCostCents (:518) in get_water_status with the enabling tool.

**Positive regression:** The status ceiling equals the capacity the feasibility gate enforces.

**Negative regression:** No well right means no capacity is advertised; stale event state is not cached into the readout.

### Low — No paired drought counterfactual lens [source-verified]
No drought-well-capacity-irrigation-supply-farmer lens exists in the runner drivers/baseline artifact, so the yield and cash penalty versus a non-drought counterfactual is unproven at season level.

**Fix:** Add a paired cropLens comparing a seeded drought year against the same seed without the event, asserting yield, energy and NAV delta.

**Positive regression:** The drought arm has lower delivered water, higher energy and lower NAV.

**Negative regression:** The no-drought arm keeps baseline yield; lens id drift fails loudly.

## Resolved since the prior audit

- **Unwired severity readout / valid-right / capacity checks — RESOLVED.** water-rights.ts#checkIrrigationFeasibility (:360) now consumes droughtSeverityForState and #wellCapacityMm (:270); clamped passes are discharged in the water operations loop. **[source-verified]**

## Evidence chain / working mechanics (not findings)

- water-rights.ts#droughtSeverityForState, #wellCapacityMm (:270), #checkIrrigationFeasibility (:360), #irrigationEnergyCostCents (:518), #WELL_CAPACITY_EXCEEDED (:471) **[source-verified]**
- weather.ts#dailyWeather, #weatherYearFor (:1478); agronomy.ts#waterStressKyDiagnostics (:166) **[source-verified]**
- tools/registry/water.ts, tools/registry/field-work-irrigation-gates.ts:15; scoring.ts#computeNav **[source-verified]**

