# weather-spray-stop-breaches-farmer — agentic readiness audit (v2, renewed 2026-11-30)

## Verdict

**Real cutoff comparison, stop-rule/breach previews, complaint and cash penalties, drift deposition and rainfast factors are live in current source. Five gaps remain (3 Medium, 2 Low): no live mid-job pause action, no post-spray rain washoff, a binary breach penalty, drift geometry not exposed to the agent, and a counterfactual that prices yield only. The prior stopRule/breach preview gap stays resolved.**

Evidence: **source-verified** (current `src/` / `lat.md` reads) and **committed-artifact** (checked-in runner/lens/baseline config). No live provider, no test suite and no runtime probe this pass; no files outside the assigned folder modified.

## Lens

One narrow environmental lens: rain and wind spray stops

## Design docs read first

`lat.md/compliance-trade.md` — Spray rules, breaches, drift terms, and penalties. `lat.md/weather.md` — Field weather, rain, and wind. `lat.md/tool-catalog.md` — Spray ticket and application tools, schema fallbacks. `lat.md/tool-domains.md` — Application and compliance tool groups. root `README.md`.

## Key source symbols (source-verified)

- spray-ticket-terms.ts#weatherForSprayStop (:226), #sprayStopBreach (:241), #priceSprayStopBreach (:266), #applySprayTicketDriftTerm (:167)
- application-constraints.ts#rainfastMet (:215), #sprayDriftDecision (:41), #applicationConditionsFromGeometry (:85), #carryoverPlantBackMet (:360)
- weather.ts#driftDepositionFactor; community.ts#waterSetbackGate (:628)
- crop-operations.ts:865-870 (stop/price in job loop), crop-interventions.ts (drift)

## Stage documents

1. [Orientation](stage-1-orientation.md) · 2. [Stop Rules](stage-2-stop-rules.md) · 3. [Breach Pricing](stage-3-breach-pricing.md) · 4. [Drift Term](stage-4-drift-term.md) · 5. [Job Wiring](stage-5-job-wiring.md) · 6. [Rainfast](stage-6-rainfast.md) · 7. [Profit](stage-7-profit.md)

## Finding count: 5 (3 Medium, 2 Low); 1 resolved since the prior audit

1. **Medium** — No live mid-job pause action.
2. **Medium** — No post-spray rain washoff.
3. **Medium** — Breach penalty is binary.
4. **Low** — Drift geometry not exposed to the agent.
5. **Low** — Counterfactual prices yield only.
- **Resolved:** stopRule/breach preview gap.

Full ranking, exact fixes and positive/negative regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).
