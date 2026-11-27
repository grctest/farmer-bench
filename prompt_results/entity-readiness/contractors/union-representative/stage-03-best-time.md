# Stage 3 — Best time to engage (1-day lag, reply timing)

**Stage verdict: Partially functional.** With the fastest 1-day lag, a request
made on day *d* resolves at the Night of day *d+1* — in time for day *d+1*
interactive decisions — and the day arithmetic is integer-safe across the year
boundary. But the agent cannot see the lag or deadline before paying, and the
reply has no labour decision to land in.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Arrival day = requested day + `lagDays`, 1-based on the 365-day calendar | `src/farmbench/engine/consultation.ts:227-230`; `src/farmbench/engine/info-state.ts:196-205` | source-verified |
| Reply resolves only when `now >= arrivalYearIndex*365 + arrivalDay` | `consultation.ts:289-297` | source-verified |
| `advanceConsultationNight` runs once per Night from the finance composer | `consultation.ts:282-345`; `src/farmbench/engine/finance-system.ts:94-143` | source-verified |
| Night composer uses `context.completedClock` and only runs when `phase === 'night'` | `finance-system.ts:94-98`; `src/farmbench/engine/tick.ts:91-101` | source-verified |
| `request` result data exposes `arrivalDay` (but not the fee/lag before committing) | `src/farmbench/tools/registry/consultation.ts:50-56` | source-verified |
| Design intent: 1-day delayed reply on the four-phase clock | `lat.md/information-programs.md:53-54`; `lat.md/season-workflows.md:1-5` | committed-artifact |

## Full trace

- **Public tool/action + exact schema.** `manage_consultation{action:'request',
  specialistId:'union_rep', topic:'labour', brief}`. Result data: `id`,
  `costCents`, `specialistId`, `arrivalDay`
  (`registry/consultation.ts:46-57`). No `readyDay` or `arrivalDay` is accepted
  as an input argument, so the agent cannot pre-date a reply through the tool.
- **Registration / availability predicate.** Phase `M/A/E`; callable in the
  same phase the labour plan is read. No prerequisite tool or domain gate.
- **Handler.** `registry/consultation.ts:31-63`.
- **Engine mutation.** `requestConsultation` computes
  `arrival = addInfoDays({yearIndex:clock.yearIndex, day:clock.day}, 1)`
  (`consultation.ts:227-230`). `addInfoDays` uses
  `absolute = yearIndex*365 + day - 1 + days` then wraps with
  `floor(absolute/365)` / `absolute%365 + 1` (`info-state.ts:196-205`): day 365
  + 1 day → next year day 1, with no fractional days.
- **Scheduler / Night caller.** `runTick` advances the phase, runs systems with
  `completedClock` set to the incoming clock, then checks invariants
  (`tick.ts:80-105`). The finance system's night branch calls
  `advanceConsultationNight(next, ctx.clock, ctx.seed)`
  (`finance-system.ts:136-141`). A reply requested on day *d* has
  `arrivalDay=d+1`; at Night of day *d*, `now=d < d+1` so it stays pending; at
  Night of day *d+1*, `now=d+1` so it resolves. This is a single-night wait and
  the result is available in the following morning's observation.
- **Persisted state + invariants.** `arrivalYearIndex`/`arrivalDay` stored on
  the record (`consultation.ts:241-242`) and bounded to 1..365 by
  `assertConsultationState` (`invariants-extra.ts:1027-1030`).
- **Observation / alert.** `consultationAlerts` escalates an arrived-but-not-yet-
  resolved request to `medium` severity (`consultation.ts:354-368`); the
  `CONSULT_REPLY_READY` notice fires at resolution (`consultation.ts:335-342`).
- **Ledger / NAV settlement.** Fee posts at request time, not at reply time
  (`consultation.ts:246-271`); see stage 10.
- **Exact source symbols.** `requestConsultation` (`consultation.ts:183`),
  `addInfoDays` (`info-state.ts:196`), `advanceConsultationNight`
  (`consultation.ts:282`), `createFinanceSystem` (`finance-system.ts:86`),
  `runTick` (`tick.ts:80`), `consultationAlerts` (`consultation.ts:348`).

## Findings referenced

- **H-3** — lag/deadline are not disclosed before committing; the agent cannot
  tell that 1 day is the fastest option.
- **H-2** — even a perfectly timed reply lands in no labour decision.
- **M-4** — no freshness window, so "in time" has no expiry boundary.
