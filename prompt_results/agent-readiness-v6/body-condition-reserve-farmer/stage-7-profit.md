# Stage 7 — Profit

Verdict: **not verifiable** economically; **partially functional** technically
Evidence: source-verified; no runtime probe.

## Question
Do watched, neglected, frozen and under-fed herds differ through survival, production, cull/sale condition, inventory, cash and NAV?

## What source proves
- Watched herds get a persisted 14-entry BCS history and a trend read; neglected herds do not, so the falling-trend alert only fires for watched herds.
- Water freeze reduces usable water while preserving the physical reserve, cutting sufficiency and raising mortality terms; heated water avoids it.
- Feed quality (value/kg below 90% of 30c nominal) lowers usable feed and raises mortality; nominal stored-feed value is a read, not a cash mark.
- Cull value scales with condition (`cullValueCents` condition factor 0.6..1.0), so condition losses hit sale proceeds as well as mortality.
- Mortality writes off head and book value once through the ledger; NAV therefore falls once per death.

## What source cannot prove
The actual NAV spread between watched and neglected herds on a fixed seed within 365 days. That requires an authorized fixed-seed run; none was performed, and no generic reference profitability is assumed.

## Technical repeatability
Shortage → mortality → recovery cycles repeat; state is bounded and validated nightly.
