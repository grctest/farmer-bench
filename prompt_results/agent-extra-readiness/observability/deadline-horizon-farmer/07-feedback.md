# 07 — Feedback

## Scope

Once an obligation is discharged, does the deadline slice update?

## What the docs promise

- `lat.md/tools.md#Observations` — the observation is rebuilt per round; `notices`
  and `deadlines` are computed from the same state.
- `lat.md/finance.md#Obligations, tax, and bankruptcy` — "Obligations settle once
  through persisted completion keys"; a settled obligation should no longer be a
  payable.

## What the code does (source-verified)

- Lease rent: `leaseRentNight` (`obligations-night.ts`) posts
  `settlement:lease-rent:<id>:<year>:<day>` (once-key) on days 1 and 215;
  `upcomingObligationItems` checks that once-key for past installments, so the
  row drops out the next morning. Same-day rows are still shown until the Night
  pass (expected).
- Lease notice: `namedDeadlines` never consults the `lease_notice:<id>:...`
  application marker or `noticeYearIndex`/`renewalYearIndex`, so the row persists
  forever (and goes overdue after day 185).
- Generic RMA deadlines: `namedDeadlines` pushes
  `insurance:rma:sales_closing`/`acreage_report`/`premium_due`/`dec10_cutoff`
  unconditionally, so enrollment does not clear the generic row.
- Compliance filings: `namedDeadlines` checks `complianceFiledDay(...)` for
  `filing:*` rows, so those do clear when filed (but `file_report` does not
  perform the underlying lease notice; see 06/F6).
- `state.obligations` is never cleared because it is never written (F10).

## Probe evidence (`--seed 1`)

`probes/probe-07-feedback.seed1.ts` (output `probe-07-feedback.seed1.out`) —
one **live** simulated day (dispatcher `end_phase` × 3 from day 1 morning to day
2 morning, including the Night pass):

- Day 1 morning: `lease_rent:lease-rent-home_place_40-0-1`, `daysUntil: 0`,
  54,000 c; cash 10,000,000 c.
- Day 1 afternoon/evening: row still present (not yet settled).
- Day 2 morning: lease-rent row is **gone**; ledger contains once-key
  `settlement:lease-rent:home_place_40:0:1`; cash is 9,859,347 c.
- **The suspected "lease-rent deadlines persist after the installment is paid"
  does not reproduce in the live loop; the row clears the morning after the
  Night settlement.**

`probes/probe-06-action.seed1.ts` and `probe-09-...`: the lease notice deadline
does **not** clear after `give_lease_notice`, and the generic RMA sales-closing
row does **not** clear after `enroll_insurance`.

`probes/probe-04-named-deadlines.seed1.out`: after day 185 the lease notice and
renewal rows remain and are flagged `overdue: true` for days 190 and 200
(`daysUntil` clamped to −5 / −7) with no way to clear them.

## Verdict

**Mixed.** Payable feedback works for auto-settled lease rent (probe-07). Named
deadline feedback is broken for lease notice/renewal (persists after notice and
after renewal) and for the generic RMA rows (persist after enrollment).

Findings: **F1**, **F3**, **F6**.

