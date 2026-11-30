# Findings and fixes — worker-heat-safety-farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` on 2026-11-30; the existing result folder was read for historical leads only. Evidence labels: **source-verified** (direct current-source reads), **committed-artifact** (checked-in runner/lens/baseline config). No live model provider, no full test suite and no `bun test` were run this pass; source-verified and committed-artifact claims only. Prior runtime probes were not repeated.

## Still open (4)

### Medium — Status heat factor uses raw dailyWeather while settlement uses regime-aware weather [source-verified]
get_safety_status derives its heat factor from raw weather.ts#dailyWeather while labor-system.ts:1053 computes the settled hazard with regime-aware night weather, so a hot day under a heat regime can show a lower factor than the one charged.

**Fix:** Use the same regime-aware weather source in the status path as labor-system.ts:1053, sharing one resolver.

**Positive regression:** Status heat factor equals the factor applied to safetyIncidentRate for the same day.

**Negative regression:** A cool day never raises the factor; a forged weather label cannot lower either path.

### Low — No heat→owner-capability coupling in the worker safety seam [source-verified]
Owner heat stress is published as an advisory readout but does not reduce owner work capacity in the safety seam, so a hot week does not cost the owner productive hours.

**Fix:** Feed the heat/heat-injury factor into the owner work-capacity calculation in community-welfare/labor-system paths with a bounded reduction.

**Positive regression:** A hot week lowers owner capacity and changes the season's cash outcome.

**Negative regression:** A cool week leaves capacity unchanged; no forged flag lowers it.

### Low — Certified ergonomic mitigation is 0.75, not the published halving [source-verified]
certifiedRateMultiplier (:6) applies a 0.75 ergonomic mitigation while the docs publish a halving, so certified operators are under-credited for repetitive work.

**Fix:** Set certifiedRateMultiplier to the published 0.5 (or correct the docs) with matching golden review.

**Positive regression:** A certified operator has half the ergonomic incident rate of an uncertified one at the same fatigue/PPE.

**Negative regression:** An uncertified operator keeps the full rate; the gate still refuses uncertified assignments.

### Low — Status names only buy_ppe as enabling tool [source-verified]
get_safety_status advertises only buy_ppe, omitting the certification and training tools that would satisfy other gaps (e.g. certifiedRateMultiplier prerequisites).

**Fix:** Include the certification/training enabling tools in the status payload alongside buy_ppe.

**Positive regression:** The agent sees every tool that can clear a reported safety gap.

**Negative regression:** No extra tool is advertised when no gap exists; forge flags are rejected.

## Resolved since the prior audit

- **F1 night weather source / F2 status PPE factor / F5 incident under-booking — RESOLVED.** labor-system.ts:1053 uses regime-aware night weather, tools/registry/observe.ts publishes the PPE factor, and safety.ts#recordSafetyIncident (:164) books the full cash loss through the shared path. **[source-verified]**

## Evidence chain / working mechanics (not findings)

- safety-system.ts#heatInjuryFactor, #ergonomicInjuryRate, #safetyIncidentRate **[source-verified]**
- safety.ts#evaluateWorkSafety (:71), #certifiedRateMultiplier (:6), #recordSafetyIncident (:164) **[source-verified]**
- labor-system.ts:1053 (night regime-aware weather), :203/:225 (rates), workforce.ts#MAX_SPEND_AUTHORITY_CENTS (:58), delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE (:39) **[source-verified]**
- weather.ts#dailyWeather; tools/registry/observe.ts **[source-verified]**

