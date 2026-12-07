# Gate 05 — Persistent

Every listed stamp survives tick, phase and day-365 rollover for its documented duration.

- `advancePhase` at the last phase of day 365 returns `{ yearIndex: +1, day: 1, phase: 'morning',
  ticks: +1 }` and changes nothing else (`clock.ts:122-130`). There is no year-boundary state
  wipe in the clock.
- Legacy fields live on `FieldState`, `HerdState`, inventory lots and the ledger, which the
  clock does not touch.
- Holds use absolute ticks (`lotHoldUntilTick`, `food-safety.ts:467,556`).
- Food-bank reset preserves `donations` and `donationStandingPoints` (`community.ts:349-356`).
- Notices carry a `yearIndex` (`state/record-state.ts#NoticeState.yearIndex`) so a prior-year
  notice is not read as a current deadline.

No field that resets silently at day 365 was found in the audited surfaces. Verdict: **pass**
(source-verified). A 730-day continuation was not run.
