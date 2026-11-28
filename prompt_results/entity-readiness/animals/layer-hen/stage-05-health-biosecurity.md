# Stage 5 — Health and biosecurity

Verdict: partial. Evidence: source-verified.

`recordTreatment` (`livestock-health.ts:35`) persists courses; `withdrawalTicksRemaining:66` is consumed by `livestockSaleGate` (`livestock-sale-gate.ts:142,274-411`) so eggs/spent hens cannot ship while active; `get_herd_status` shows withdrawal ticks and blocked status (`observe-alerts.ts:1841-1844,2172-2175`). `advanceHerdDisease:151` progresses infection and quarantines (`herdQuarantined:146`); `herdWelfare:88` reflects condition/health. `callVetLivestock` is a reachable husbandry tool that settles fees through the ledger (`tools/livestock/registry-livestock-husbandry.ts`).

HPAI gap (L-F1): `orderStandstill` (`livestock-reportable.ts:201`) applies the calibrated 6.2-mile control zone and `depopulationPlan` indemnity (`DEPOPULATION_INDEMNITY_RATE`, `:377`) only when an operator reports `high_path_ai`; there is no natural poultry draw (`livestock-disease.ts:34-39`, `livestock-reportable.ts:134-137`). Once ordered, a depopulated flock cannot lay or sell — the control zone feeds the sale gate.
