# Stage 11 — Death and disease

Verdict: partial. Evidence: source-verified.

Mortality 0.0002/day settles integer head loss via `settleMortality` and death movements; `assertStateInvariants` prevents a dead animal being sold or counted in the pen with specific codes. `advanceHerdDisease:151` quarantines; `livestockSaleGate` blocks a diseased/withdrawn animal from any carcass or live-sale bypass. `depopulationPlan`/indemnity paths exist in `livestock-reportable.ts` and settle once.

No runtime probe confirmed the rejection-code path end-to-end; conclusions are source-derived. Disposal observability comes from `care.ts#dispose` and predation/disposal multipliers.
