# Stage 11 — Death and disposal

Verdict: partial. Evidence: source-verified.

Death from dystocia, disease or old age (lifespan 2,920 d) settles through `settleMortality` and death movements; `assertStateInvariants` prevents a dead animal being sold or counted in the herd and returns specific non-destructive codes. `advanceHerdDisease` quarantines; `livestockSaleGate` blocks a diseased/withdrawn animal from a live-sale bypass; `depopulationPlan`/indemnity paths exist in `livestock-reportable.ts`.

Dystocia-at-calving and colostrum failure are live helper paths, but their assisted-vs-unassisted consequences were not runtime-probed (C-F3). Disposal observability is via `care.ts#dispose` and predation/disposal multipliers (`lat.md/livestock-systems.md#Predation and barn hygiene:111-113`).
