# Stage 7 — Profit and repeatability

Verdict: **not verifiable** economically; **partially functional** technically
Evidence: source-verified; no runtime probe.

## Question
Do repeated daily and interval chores across a season change cash/NAV through eggs, litter, health and care, and do duplicate same-day calls fail safely?

## What source proves
- Each chore call posts its published cost; eggs book accrued units into a saleable graded lot; litter/brooder/health stamps feed production, welfare and mortality.
- Same-tick (and same-day for `mortality_pickup`) repeats are refused.
- Because intervals are not enforced, an agent can overspend by repeating chores; the benefit saturates at health 100.
- `mortality_pickup` is pure cost.

## What source cannot prove
Whether a chore programme pays on a fixed seed in 365 days. Requires an authorized fixed-seed run; none performed. No reference profitability assumed.
