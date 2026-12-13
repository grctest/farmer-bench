# Stage 5 - Late liability: does a late job debit cash or standing?

## Intended

A late custom job should carry a liability claim and a standing hit, so over-accepting jobs is net negative.

## Source

- `customWorkLateLiabilityCents` (`ancillary-income.ts:152-166`) = promised x (0.25 + 0.1 x min(daysLate, 10)); zero when on time.
- `record_ancillary_income` (`finance.ts:2915-2922`): `liabilityCents = min(recordedCents, lateLiability)`; net cash is reduced by it and a `losses` debit is posted (`:2965-2990`).
- `accept_custom_job` (`custom-job-market.ts:405-455`): liability = min(revenue, lateLiability + 0.25 x promised when not completed); posts `losses`/`cash` for it.
- Standing: `customWorkStandingHit(daysLate, completed)` (`ancillary-income.ts:169-179`) is called at `finance.ts:3080`; `customJobStanding` (`custom-job-market.ts:110-134`) posts reputation and neighbour standing.

## Assessment

Cash and standing effects are real. But `daysLate` and `completed` are **caller-supplied** in both tools (`finance.ts:2800-2805`, `market-channels.ts:1418-1424`), and the offer's published `deadlineDay`/`deadlineYearIndex` (`custom-job-market.ts:230-235`) is never compared to the clock. An agent can report 0 days late for a late job and avoid the liability and hit (F2, medium). Fix: derive lateness from `state.clock` versus the offer deadline (and the work order's completion date), and treat a mismatch between the claim and the derived value as a validation error.

Runtime: not re-probed.
