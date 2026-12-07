# Stage 9 - Profit, invariants and repeatability

## Verdict: partially functional

Mass and caps are invariant-checked and the amendment record is durable, but a
profit reconciliation and a second-season replay were not executed, and the
turn-labour economics are incomplete.

## Evidence matrix

| Gate | Subject | Mechanism | Source | Evidence |
| --- | --- | --- | --- | --- |
| Settled | feedstock mass | `windrowFeedKg` ledger >= sum of windrow feedstock | `manure-invariants.ts` (windrow reconciliation) | source-verified |
| Settled | caps | windrows <= 12 | `manure-invariants.ts` | source-verified |
| Settled | amendment record | persisted with `durationDays`, `untilYearIndex`, capped `untilDay` | `soil-amendments.ts:301-317` | source-verified |
| Partial | turn labour | booked at turn, charged only at cure | `manure-storage.ts:652-667,952-956` | source-verified |
| Not verified | profit | cash amendment + cure labour vs nutrients returned | n/a | not re-probed |

## Trace

- The amendment record keeps a capped expiry stamp (<= 730) plus the authored `durationDays`, so a long-persistence amendment applied late in the year is not silently shortened (`soil-amendments.ts:179-197,301-317`).
- Turn labour accumulates in `windrow.labourHours` and is charged once at cure; a windrow abandoned before cure never pays its turn labour -> CW-05.
- Economic viability is **not established**; no fixed-seed 365-day run was executed and one seed would not establish entity profitability anyway.
