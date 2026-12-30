# Stage 4 — Latency

**Question:** does `advanceConsultationNight` deliver a reply only after the promised number
of nights elapses?

## Contract

`lat.md/information-programs.md#Professional consultations`: "requestConsultation ... sets
a reply day with `info-state.ts#addInfoDays`", and "advanceConsultationNight resolves
replies on the isolated `consult.reliability` stream". `SPECIALISTS` publishes `lagDays`:
vet 2, agronomist 3, nutritionist 2, accountant 5, lawyer 6, union_rep 1.

## Live call chain (source-verified)

- `requestConsultation` sets
  `arrival = addInfoDays({yearIndex: clock.yearIndex, day: clock.day}, specialist.lagDays)`
  (`consultation.ts`), rejects when `arrival.yearIndex > clock.yearIndex`, and records
  `arrivalYearIndex`/`arrivalDay` on the `ConsultationRecord`.
- `advanceConsultationNight` is called once per day from the Night finance system:
  `src/farmbench/engine/finance-system.ts:7` imports it; `finance-system.ts:182` runs it
  after `settlementSweepsNight` and before `covenantsNight` inside the
  `if (clock.phase !== 'night') return state;` gate (`finance-system.ts:138`).
- `advanceConsultationNight` (`consultation.ts:629`) resolves any record whose
  `suggestion === undefined` and `now >= arrivalYearIndex * 365 + arrivalDay`, where
  `now = clock.yearIndex * 365 + clock.day`.
- The clock enters `night` with the *ending* day number: `end_phase` from `evening` runs
  `evening→night` (systems see `clock.day = D`) and then `night→morning` (`clock.day =
  D + 1`) — `runner/phase-advance.ts#advanceInteractivePhase`.

## Fixed-seed probe (`--seed 1`, request day 1 morning)

Vet (lagDays 2, `arrivalDay: 3`):

| step | state after | suggestion |
|---|---|---|
| request | day 1 morning | `undefined` |
| end_phase ×3 + end_day | day 2 morning | `undefined` |
| +1 day | day 3 morning (**arrivalDay**) | `undefined` |
| +1 day | day 4 morning | `change_plan` (conf 0.723) |

The same window was reproduced at engine level (`endPhase` loop): `resolved at day 4
morning`.

## Verdict

**Fail — off by one night.** The promise "reply on day 3" (`arrivalDay: 3`; the pending
alert says `reply day 3`) is not visible at day 3 morning. The reply resolves during the
Night of day 3 and is first readable on day 4 morning. With `lagDays = 2` the agent waits
**3 nights**, not 2.

Root cause: the Night system runs with the day that is *ending*. `arrivalDay = requestDay +
lagDays` is compared against `now = clock.day` (the ending day), so the earliest resolving
Night is the Night of `arrivalDay` itself, and delivery surfaces on `arrivalDay + 1`.

### Fix

In `advanceConsultationNight` (`src/farmbench/engine/consultation.ts:629`), compute
`const deliveryDay = clock.yearIndex * 365 + clock.day + 1;` and resolve when
`deliveryDay >= request.arrivalYearIndex * 365 + request.arrivalDay`. Alternatively set
`arrival = addInfoDays(clock, specialist.lagDays - 1)` in `requestConsultation` (but then
the published `arrivalDay` no longer means the visible delivery day). The first fix keeps
`arrivalDay` as the morning on which the reply is readable. Add a regression test asserting
`day(request) + lagDays` morning resolves.
