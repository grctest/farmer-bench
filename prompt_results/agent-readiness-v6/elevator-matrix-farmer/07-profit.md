# 7. Profit — Not verifiable (economics); technical Partially functional

Seed/ruleset/horizon: not re-probed / single / 365d. Committed-artifact README seeds1–3 unprofitable.

| Tool/schema | Registration | Handler | Mutation | Night caller | Persisted | Observation | Ledger/NAV | File:symbol | Evidence | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|
| matrix→book→haul→settle loop | TOOL_REGISTRY:584 | invokeTool:967; rank net-of-freight (logistics:532 loads×freight/km); settle dockage lines (stage4) | destination choice changes premium/basis/drying/queue realized price; delay/wet/defect reduce paid qty/price; miss posts 8c/bu + standing | market-system Night:431 wet clocks:407 | ledger, inventory, settlements[] | NAV breakdown | computeNav:782 scoreFarmRun:1033; cash from postings only | engine/scoring.ts#computeNav:782; engine/state/invariants.ts#assertStateInvariants:118; engine/observe.ts#buildObservation:2965 | source-verified mech | econ not verifiable |

Second load: source path repeatable (remainingReceivingBu decreases, nextDeliveryId unique live, haulReservedQuantity prevents overlap) except V30-05 same-day partial-settle block. No persona 365d run probed; net-of-haul advantage over naive elevator not measured. Technical Partially; Economic Not verifiable.
