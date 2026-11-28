# Stage 5 — Health and biosecurity

Verdict: works. Evidence: source-verified.

`recordTreatment`/`withdrawalTicksRemaining` (`livestock-health.ts:35,66`) block a carcass sale while active via `livestockSaleGate:274-411`; `advanceHerdDisease:151` progresses disease and quarantines; `herdWelfare:88` reflects condition and pen welfare. `callVetLivestock` is reachable and settles its fee through the ledger. `beefCarcassGrade:230-239` caps a diseased or low-health pen at `standard`, so a medicated/sick animal cannot be routed to a premium carcass outlet.

No dispatcher probe was run; conclusions are source-derived.
