# Stage 5 — Health and biosecurity

Verdict: partial. Evidence: source-verified.

`recordTreatment` (`livestock-health.ts:35`) persists care; `withdrawalTicksRemaining:66` gates meat-chicken sale via `livestockSaleGate:142,274-411`; `get_herd_status` shows withdrawal ticks and the enabling tool (`observe-alerts.ts:1841-1844,2172-2175`). `advanceHerdDisease:151` progresses disease and quarantines; `herdWelfare:88` reflects condition/health; `callVetLivestock` (`tools/livestock/registry-livestock-husbandry.ts`) settles fees through the ledger.

HPAI gap (B-F2): natural HPAI is dairy-only (`livestock-disease.ts:34-39`); a broiler batch can only be depopulated after an operator `report_disease high_path_ai`/`orderStandstill` (6.2-mile zone, once-only indemnity at `livestock-reportable.ts:377`), after which it cannot gain or sell.
