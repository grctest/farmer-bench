# Stage 4 — Separate postings

**Question.** Do the owner-hour conflict and the balanced labour posting settle
separately from the revenue?

**Status: works for a live event; a zero-revenue event throws** (`source-verified`, `runtime-probed`).

## Separate balanced postings

`hostAgritourism` writes two balanced postings behind independent once keys:

```
memo "Agritourism revenue: U-pick day"  onceKey agritourism-revenue:AGRI-0-1
  cash debit 6000 / other_income credit 6000
memo "Agritourism labour: U-pick day"   onceKey agritourism-labour:AGRI-0-1
  labor debit 10800 / cash credit 10800
```

Probed with 60 `u_pick` heads on day 200 (`SEED=1`): the ledger journal closes on
exactly these two postings, the income leg is `other_income` and the cost leg is
`labor`, so the salary is not netted against the revenue. Cash moved
10,000,000 → 9,995,200 (−4,800 = 6,000 revenue − 10,800 labour).

Labour is priced by `DIRECT_LABOUR_CENTS_PER_HOUR` (1,800) ×
`offering.labourMinutesPerHead × heads / 60`. The owner hours are charged to
`wellbeing.workedHoursToday` in the same write, so the shared owner-day budget
(`ownerHoursForState`, budget 10h) sees the event.

## Owner-hour conflict

Before any posting, `hostAgritourism` calls
`ownerHourConflict(ownerReadout.ownerHoursUsed + ownerHours, ownerReadout.ownerHoursBudget)`
where `ownerReadout` is `src/farmbench/engine/scheduler/capacity.ts#ownerHoursForState`.
An over-budget booking returns `CAPACITY_EXCEEDED` with `ownerHours`,
`ownerHoursUsed`, `ownerHoursBudget` and `remainingOwnerHours`, and no state
mutation.

## Defect: zero-revenue events crash the ledger

When `revenueCents` resolves to `0` — the phase cap already spent, or the season
ceiling reached — `hostAgritourism` still calls
`postOnceKeyedLedgerEntry(..., amountCents: revenueCents)`. The posting helper
throws `ledger entry amount must be a positive safe integer`, the dispatcher
wraps it as `HARNESS_ERROR` with `harness: true`, and the whole call is rolled
back. Reproduced with two seeds:

```
SMALL               OK   revenue 6000, labour 720, cash +5280
SAME_PHASE_REPEAT   HARNESS_ERROR {"message":"ledger entry amount must be a positive safe integer","harness":true}
```

This is the natural second call an agent makes ("one more small event this
phase"). It should be a clean `CAPACITY_EXCEEDED` with
`reason: "ancillary_cap_exhausted"` and `enablingTool: "end_phase"`, not a
harness fault. The same path fires if the 4,000,000-cent season ceiling is
exhausted by any ancillary source.

## Other small notes

- The labour posting is booked even when the revenue is heavily capped (e.g. 60
  heads: 10,800c labour vs 6,000c paid revenue), so the agent can lose money
  inside the tool with no `dry_run` preview.
- No work order is created for the event; owner hours go straight to the
  wellbeing counter. That is consistent with "owner work" and avoids a queued
  partial-settle path, but a `WORK_ORDER` reference is absent from the response.
