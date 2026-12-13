# Stage 4 - Latency

Verdict: **works**. The reply resolves only on or after the promised arrival night.

## What the stage promises

`advanceConsultationNight` delivers a reply only after the promised number of
nights.

## What the code does

- At request time: `arrival = addInfoDays({yearIndex, day}, specialist.lagDays)`
  (`src/farmbench/engine/consultation.ts:415-418`); a request whose reply would
  cross the year boundary is rejected with `VALIDATION_ERROR` (419-431).
- At settlement: `src/farmbench/engine/consultation.ts#advanceConsultationNight`
  (527-722) skips any request with a suggestion already set or with
  `now < arrivalYearIndex*365 + arrivalDay` (540-545). It is called from the
  Night pipeline (`src/farmbench/engine/finance-system.ts:196`).
- Resolved replies emit a `CONSULT_REPLY_READY` notice (683-693) and are
  published by `manage_consultation status`.
- The tool response publishes `arrivalDay` immediately after booking
  (registry consultation.ts:186-192).

## What works

- Lag is per specialist (vet 2, agronomist 3, nutritionist 2, accountant 5,
  lawyer 6, union rep 1 - SPECIALISTS, 35-84) and is the same number shown in
  the menu and used for arrival.
- No early delivery path exists: the only resolver is the Night pass with the
  arrival guard.

## Notes

- A reply requested on day 360 with a 6-day lag is refused rather than delivered
  in the next year - a deliberate 365-day horizon guard, not a dead end for
  mid-season use.
- The reply draw is keyed by the resolution day (`clock.day`, 548-554), so the
  same request resolved on a later night yields a different draw. Deterministic
  given the night, but not given the request.
- Runtime: **not re-probed**.
