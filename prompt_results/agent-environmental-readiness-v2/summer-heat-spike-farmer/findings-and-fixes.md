# Findings and fixes — summer-heat-spike-farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` on 2026-11-30; the existing result folder was read for historical leads only. Evidence labels: **source-verified** (direct current-source reads), **committed-artifact** (checked-in runner/lens/baseline config). No live model provider, no full test suite and no `bun test` were run this pass; source-verified and committed-artifact claims only. Prior runtime probes were not repeated.

## Still open (2)

### Medium — Spike probability/band unpublished; plain forecast cannot see the spike [source-verified]
HEAT_SPIKE_PROBABILITY (:183) and the max/min uplift band live inside weather.ts#dailyWeather but are not published in the climate readout, and the ordinary forecast path does not reflect the seeded draw, so the agent cannot see the spike probability or band before the hot day.

**Fix:** Publish HEAT_SPIKE_PROBABILITY and the max/min uplift band in the climate/forecast readout and have the forecast path consume the same seeded draw as dailyWeather.

**Positive regression:** The forecast discloses a 5% spike chance and the published band before the hot day.

**Negative regression:** A seed without a spike shows no uplift in either forecast or realised weather; a forged band label is ignored.

### Low — floweringHeatYieldFactor citation drifts [source-verified]
The prompt cites yield.ts#floweringHeatYieldFactor, but the live owner is agronomy.ts#floweringHeatYieldFactor (:117, called :1411); a reader following the stale citation finds no such symbol in yield.ts.

**Fix:** Update the citation to agronomy.ts#floweringHeatYieldFactor (and its :1411 caller) in the doc/index; no code change is required.

**Positive regression:** Citation resolves to the symbol that actually multiplies flowering heat loss.

**Negative regression:** No duplicate factor is introduced in yield.ts; the doc-only fix changes no mechanics.

## Resolved since the prior audit

- **Central notice-only suspicion: spike probability used only for a notice — RESOLVED.** weather.ts#dailyWeather applies the seeded draw and weather.ts#weatherForRunDay feeds the raised tMax/tMin into agronomy.ts#floweringHeatYieldFactor (:1411), the livestock tick and labor-system.ts safety risk. **[source-verified]**

## Evidence chain / working mechanics (not findings)

- weather.ts#HEAT_SPIKE_PROBABILITY=0.05 (:183), #dailyWeather, #climateRegimeForYear (:887), #cropCoefficient **[source-verified]**
- events.ts#HEAT_DOME_REQUIRED_HOT_DAYS, #activeHazardCount (:1099) **[source-verified]**
- agronomy.ts#floweringHeatYieldFactor (:117, called :1411); weather.ts#weatherForRunDay; livestock-tick.ts; labor-system.ts; observe-alerts.ts; scoring.ts#computeNav **[source-verified]**

