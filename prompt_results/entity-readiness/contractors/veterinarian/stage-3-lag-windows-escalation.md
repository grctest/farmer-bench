# Stage 3 — Best/worst time to hire: lag windows and escalation

**Stage verdict: Partially functional** — the 2-day lag is enforced on the `consult.reliability` stream, but the observation does not name a concrete next decision point for a pending consult, and the consult has no livestock/herd prerequisite.

The persona's best window (first health decline/quarantine or before a planned procedure) is reachable because `get_herd_status`/`buildObservation` expose herd health and care-due reasons; the engine does not, however, couple consult timing to that trajectory.

## Public tool / action and exact schema

`manage_consultation action=request` with `specialistId:'vet'`, `topic:'health'`, `brief` (≥12 chars). Reply is not a callable action — it is generated at Night. `CONSULT_REPLY_READY` notice (`engine/consultation.ts:340`).

## Registration / availability predicate

Always available in M/A/E (stage 1). There is no availability predicate requiring a herd, no phase lock beyond the global phase gate, and no cash gate at discovery (cash is checked in the handler, `consultation.ts:224-226`).

## Handler / engine mutation

- `requestConsultation` computes `arrival = addInfoDays({yearIndex: clock.yearIndex, day: clock.day}, specialist.lagDays)` (`consultation.ts:227-230`), with `vet.lagDays = 2` (`consultation.ts:20`).
- `addInfoDays` (`engine/info-state.ts:196-205`) advances on a fixed 365-day absolute coordinate; a day-364 request resolves next-year day 1, so the horizon boundary is handled.
- `advanceConsultationNight` compares `now = yearIndex*365 + day` to `arrivalYearIndex*365 + arrivalDay` and resolves only when `now >= arrival` and `suggestion === undefined` (`consultation.ts:289-297`). **A caller cannot forge or accelerate a reply** — the only writer of `suggestion` is this engine function.

## Scheduler / Night caller

`engine/finance-system.ts:139` calls `advanceConsultationNight(next, ctx.clock, ctx.seed)` inside the Night finance composer after covenants and before manure/market/strip passes. Night has zero interactive rounds (`lat.md/simulation.md`, `engine/clock.ts#PHASE_WINDOWS`), so the lag is bound to real day transitions (`runTick`, `engine/tick.ts:80`).

## Persisted state and invariants

`arrivalYearIndex`/`arrivalDay` persisted on each `ConsultationRecord` (`consultation.ts:130-131`); `invariants-extra.ts:1027-1030` bounds `arrivalDay` to 1..365.

## Observation / alert

- `consultationAlerts` (`consultation.ts:348-369`) emits a low/medium `event` alert: `Consult requested from vet` / `Consult reply pending from vet`. It is merged into `buildObservation` via `observe-views.ts:2147`.
- `CONSULT_REPLY_READY` notice is appended once at resolution (`consultation.ts:326-343`) and surfaced in `Observation.notices` (`observe.ts:1756`).
- **Gap:** the alert names no enabling tool and the observation does not surface a "next decision point" tied to herd decline; herd trajectory is available only through the separate `get_herd_status` view. Finding `VET-02` (Medium) and `VET-05` (Medium, no-herd prerequisite).

## Ledger / NAV settlement

Fee posts at booking (`consultation.ts:246-262`); no second charge at reply (`advanceConsultationNight` writes only consultation/notices). NAV falls once via cash.

## Exact source symbols

| Symbol | File:line |
|---|---|
| `advanceConsultationNight` arrival check | `src/farmbench/engine/consultation.ts:282-297` |
| `addInfoDays` | `src/farmbench/engine/info-state.ts:196-205` |
| Night caller | `src/farmbench/engine/finance-system.ts:139` |
| `consultationAlerts` | `src/farmbench/engine/consultation.ts:348-369` |
| Observation merge | `src/farmbench/engine/observe-views.ts:2147` |
| `CONSULT_REPLY_READY` | `src/farmbench/engine/consultation.ts:333-343` |

## Evidence matrix

| Gate | Check | Result | Evidence class |
|---|---|---|---|
| Reachable | Agent can book before/after decline via public tool | Pass | source-verified |
| Executed | Lag enforced by Night, not caller | Pass | source-verified |
| Observable | Pending/reply alerts and notice published | Partial — no next-tool hint | source-verified |
| Observable | Herd trajectory visible via separate `get_herd_status` | Pass | source-verified |
| Effective | Advice cannot be accelerated or forged | Pass | source-verified |
| Settled | No charge on reply | Pass | source-verified |
| Repeatable | Year-boundary arrival valid | Pass | source-verified |

## Regression scenarios

- **Positive:** Request on day 1 → no suggestion on days 1–2 → on day 3 Night sets `suggestion` and emits exactly one `CONSULT_REPLY_READY` notice.
- **Negative:** A status call that supplies `suggestion:'treat'` is ignored (no `suggestion` argument in the schema; only engine writes it); a request on day 364 resolves next-year day 1 without an invariant failure.

Runtime: **not re-probed**.
