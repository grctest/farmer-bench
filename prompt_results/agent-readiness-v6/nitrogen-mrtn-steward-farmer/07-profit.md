# 7. Profit — Not verifiable (economics); technical Partially functional

Seed/ruleset/horizon: not re-probed / single / 365d. Committed-artifact README seeds1–3 unprofitable.

| Tool/schema | Registration | Handler | Mutation | Night caller | Persisted | Observation | Ledger/NAV | File:symbol | Evidence | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|
| season loop fertilise→uptake→harvest→sell | TOOL_REGISTRY:584 | invokeTool:967, scheduler, agronomy:1151 | over-application punished via cost (inventory value expense crop-operations:543), burn factors (lat crop-operations:25), leach efficacy (stage4); right-rate rewarded via sufficiency→yield | finance Night composer | ledger/inventory/soil pools | NAV breakdown | computeNav:782 scoreFarmRun:1033 invariants:118 | engine/scoring.ts#computeNav:782; engine/state/invariants.ts#assertStateInvariants:118; engine/observe.ts#buildObservation:2965 | source-verified mech / committed-artifact ref | econ not verifiable |

Mass balance at harvest capped (stage5). Second cycle: fertilizer reservation counts non-terminal orders (registry-work-orders:1524) so second application after completion works source-wise; no runtime repeat probed. Technical: Partially functional. Economic: Not verifiable — no persona 365d run, no counterfactual right-vs-over rate probed; reference profitability (negative) is scripted driver, not MRTN persona.
