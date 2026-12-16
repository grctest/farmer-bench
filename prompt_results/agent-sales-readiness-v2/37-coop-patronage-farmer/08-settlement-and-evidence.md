# Stage 8 — Settlement and evidence

Question: does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or
buyer standing, or is the mechanic cosmetic?

## What works

- **source-verified** Cash patronage lands in `cash` through a once-keyed balanced entry; equity lands in both the `coop_equity` ledger asset and the co-op state, and `coopEquityValueCents` carries 85% of it into NAV (`transfers-night.ts:114-150`; `scoring.ts:303-306`).
- **source-verified** Capital calls remove cash and add equity; failure removes the equity asset and state and hits standing.
- **source-verified** The distribution is reachable inside the season: the day-365 Night pass runs in a full-year run.
- **committed-artifact** `lat.md/community-welfare.md#Cooperatives` and `lat.md/finance.md#Night settlement` document the co-op settlement order.

## What is missing for an evidence claim

- **source-verified** No runtime probe was run in this session; the cash/equity/NAV movement is traced from the posting code.
- **source-verified** The lifecycle-driver lens for co-op patronage (`saleLens('37-coop-patronage-farmer', 'co-op lot value', ...)`, `lifecycle-drivers-environmental.ts:1360-1368`) exists as a committed scenario pair but was not executed here.

Verdict: real cash, equity and NAV effects, with a year-end-only accrual limitation.
