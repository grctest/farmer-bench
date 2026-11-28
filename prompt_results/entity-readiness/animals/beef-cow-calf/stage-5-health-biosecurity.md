# Stage 5 — Health and biosecurity

Verdict: partial. Evidence: source-verified.

`recordTreatment`/`withdrawalTicksRemaining` (`livestock-health.ts:35,66`) block calf or cull-cow sale via `livestockSaleGate:274-411`; `advanceHerdDisease:151` progresses disease and quarantines; `herdWelfare:88` reflects condition. `callVetLivestock` is reachable and posts fees through the ledger (`tools/livestock/registry-livestock-husbandry.ts`).

Dystocia: `livestock-husbandry.ts#dystociaAtCalving` and `manage_livestock action:parturition(assist)` (`tools/livestock/livestock.ts:90`) are live, and `giveColostrum` (`livestock-nutrition.ts:406`) with `COLOSTRUM_WINDOW_DAYS = 2` (`:28`) gives 2 L per calf inside the window; a missed window reduces calf health. Consequences were not runtime-probed (C-F3).
