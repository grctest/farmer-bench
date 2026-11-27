# Stage 4 — Latency

**Question:** does `advanceConsultationNight` deliver a reply only after the promised nights elapse?

**Source-verified — yes.** `requestConsultation` stamps `arrival = addInfoDays({yearIndex, day}, specialist.lagDays)` (lines 404-407) and writes `arrivalYearIndex`/`arrivalDay` onto the record, rejecting a booking whose reply would fall beyond the run horizon. `advanceConsultationNight` (lines 516-601) resolves a request only when `request.suggestion === undefined && now >= arrivalYearIndex*365 + arrivalDay` (lines 529-534); before that it returns the request unchanged. It is wired into the night settlement sweep at `src/farmbench/engine/finance-system.ts:145`, so one Night per simulated day drives the clock.

The confidence draw uses the isolated `consult.reliability` RNG stream keyed by `reply:${request.id}` and `clock.day` (lines 537-543), not the general weather/market streams, so resolving a consult cannot perturb other seeded outcomes. `consultationAlerts` publishes `arrivalDay` and the "pending" message until resolved.

**Verdict:** functional. No finding.
