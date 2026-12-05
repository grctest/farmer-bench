# 7. Profit — Not verifiable (economics); technical Partially functional

Seed/ruleset/horizon: not re-probed / single baseline / 365d. Committed-artifact: README.md:3 scripted seeds1–3 = −23,045,970/−27,508,202/−16,597,981 cents, profitable flags checked. Historical: prompt notes.

| Tool/schema | Registration | Handler | Mutation | Night caller | Persisted | Observation | Ledger/NAV | File:symbol | Evidence | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|
| (season loop) plant→harvest→score | registry.ts TOOL_REGISTRY:584 | invokeTool dispatcher:967; scheduler; agronomy | yield fitness: calibratedPlantingYieldFactor + FINAL_PLANTING_VOID_FACTOR 0.7 (crop-completion:806-824); replant seed cost | finance-system Night composer (insuranceSettlementNight:178, settlementSweepsNight:197) | ledger, inventory lots | get_nav_breakdown | computeNav:782, scoreFarmRun:1033 (scoring.ts); assertStateInvariants:118 (state/invariants.ts) | engine/scoring.ts#computeNav:782 #scoreFarmRun:1033 | source-verified (mechanism) / committed-artifact (reference NAVs) | econ not verifiable |

Mechanism rewards on-time: plantingFitness multiplies stand (crop-completion:806-813), late void ×0.7, replant costs seed expense, insurance indemnity posts once (stage 5). Caller labels cannot set fitness (finalPlantingOverride rejected whole-field; forecastMinC caller ignored registry-work-order-planting:1325-28).

Not established: no fixed-seed persona run probed (operator authorization absent per prompt §2); reference driver is not this persona; second-season repeatability and terminal invariants not runtime-probed. Separate results — Technical: Partially functional. Economic: Not verifiable / profitability not established (reference seeds unprofitable is committed-artifact about scripted driver, not persona counterfactual).
