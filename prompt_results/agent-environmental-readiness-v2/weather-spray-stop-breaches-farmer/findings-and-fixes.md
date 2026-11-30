# Findings and fixes — weather-spray-stop-breaches-farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` on 2026-11-30; the existing result folder was read for historical leads only. Evidence labels: **source-verified** (direct current-source reads), **committed-artifact** (checked-in runner/lens/baseline config). No live model provider, no full test suite and no `bun test` were run this pass; source-verified and committed-artifact claims only. Prior runtime probes were not repeated.

## Still open (5)

### Medium — No live mid-job pause action [source-verified]
weatherForSprayStop (:226) and sprayStopBreach (:241) evaluate a stop condition before/at the job, but there is no exposed action that pauses an already-running spray job when a rain or wind cutoff arrives mid-job.

**Fix:** Add a pause/cancel tool in the crop-operations job loop that re-checks weatherForSprayStop each tick and halts the unsprayed remainder with an enabling tool.

**Positive regression:** A job interrupted by rain applies chemical only up to the cutoff and books no further breach.

**Negative regression:** A job under the cutoff completes normally; a forged weather flag cannot pause or resume a job.

### Medium — No post-spray rain washoff [source-verified]
rainfastMet (:215) gates application at the time of spraying, but post-application rain does not revoke already-applied efficacy, so a rain immediately after a 'rainfast satisfied' spray still leaves full effect.

**Fix:** Add a washoff term to the spray efficacy path that reduces deposited efficacy when rain follows within rainfastHours, reusing weather.ts#driftDepositionFactor/dailyWeather.

**Positive regression:** Rain within the rainfast window lowers efficacy and prompts a rework recommendation.

**Negative regression:** Rain after the window leaves efficacy unchanged; a caller-supplied rain flag cannot fabricate washoff.

### Medium — Breach penalty is binary [source-verified]
priceSprayStopBreach (:266) applies a flat penalty per breach; severity/duration of the overrun does not scale the cash/complaint consequence.

**Fix:** Scale the breach price and complaint severity by overrun hours and drift deposition from applicationConditionsFromGeometry (:85).

**Positive regression:** A long wind-driven breach costs more than a short marginal one at the same seed.

**Negative regression:** A compliant stop posts no penalty; the penalty is charged once per breach event.

### Low — Drift geometry not exposed to the agent [source-verified]
applicationConditionsFromGeometry (:85) and sprayDriftDecision (:41) compute drift from field geometry/buffers, but the consolidated readout does not surface the geometry inputs behind the drift term.

**Fix:** Publish the geometry-derived drift inputs and enabling tool in the observation rows that surface spray tickets.

**Positive regression:** The agent sees the same buffer/wind geometry the penalty uses.

**Negative regression:** A caller-supplied geometry label is ignored; no drift term appears when geometry is absent.

### Low — Counterfactual prices yield only [source-verified]
The committed-artifact counterfactual for this lens compares yield but not the cash penalty/complaint side of a breach, so the economic advantage of obeying stops is only partly proven.

**Fix:** Extend the paired lens assertion to include breach cash penalties and complaint standing at the same seed.

**Positive regression:** The compliant arm wins on NAV once penalties and standing are priced.

**Negative regression:** A breach arm cannot win by ignoring drift/complaint costs; lens id drift fails loudly.

## Resolved since the prior audit

- **stopRule/breach preview gap — RESOLVED.** spray-ticket-terms.ts#sprayStopBreach (:241) and #priceSprayStopBreach (:266) are wired into crop-operations.ts:865-870, so the preview now reflects the real cutoff comparison and cash penalty. **[source-verified]**

## Evidence chain / working mechanics (not findings)

- spray-ticket-terms.ts#weatherForSprayStop (:226), #sprayStopBreach (:241), #priceSprayStopBreach (:266), #applySprayTicketDriftTerm (:167) **[source-verified]**
- application-constraints.ts#rainfastMet (:215), #sprayDriftDecision (:41), #applicationConditionsFromGeometry (:85), #carryoverPlantBackMet (:360) **[source-verified]**
- weather.ts#driftDepositionFactor; community.ts#waterSetbackGate (:628) **[source-verified]**
- crop-operations.ts:865-870 (stop/price in job loop), crop-interventions.ts (drift) **[source-verified]**

