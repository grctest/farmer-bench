# Stage 4 - Worst time to engage and lag consequences

**Stage question (section 3.4):** even a 1-day lag can miss a same-day pay decision or a year-boundary close. Verify `advanceConsultationNight` truly advances the clock, that a late request cannot be backdated to day 0, and that no caller-supplied ready day bypasses the single-night lag or a phase lock.

**Fixed context:** seed `contractors-union-representative`; ruleset `realism_v1`; opening `buildStartingState(loadCatalogBundle())`; horizon 365 days. Source-only; runtime **not re-probed**.

## Evidence matrix

| Gate | Check | Evidence | Class |
|---|---|---|---|
| Executed | Night caller runs | `createFinanceSystem` runs only when `completedClock.phase === 'night'` (`finance-system.ts` :140`) and calls `advanceConsultationNight(next, ctx.clock, ctx.seed)` (:184). `runTick` passes the pre-advance clock as `completedClock` (`tick.ts` :94-100), so the call happens on the night-to-morning tick with `clock.day = D` | source-verified |
| Reachable | Cannot backdate | `arrival` is computed from `clock` inside `requestConsultation`; `consult_union_rep` passes `state.clock` (`registry/consultation.ts` :382-389); no tool argument named arrival/ready/day is declared in either schema (`registry/consultation.ts` :67-163, :365-375) | source-verified |
| Reachable | Cannot bypass the lag | The dispatcher validates the declared schema and rejects unknown keys (`dispatcher.ts` :1361-1381); `requestKey` only dedupes (`consultation.ts` :417-427) | source-verified |
| Reachable | Phase lock | `consult_union_rep` and `manage_consultation` are `M/A/E`; Night mutations are rejected with `PHASE_NOT_ALLOWED` (`dispatcher.ts` :1242-1262; `clock.ts` :20-49) | source-verified |
| Effective | Day-365 request | Rejected: `arrival.yearIndex (1) > clock.yearIndex (0)` -> `VALIDATION_ERROR` with `field: 'arrivalYearIndex'` (`consultation.ts` :478-494) | source-verified |
| Effective | Day-364 request | **Accepted and charged.** Union lag 1 -> arrival day 365, resolves on the terminal Night; the agent never gets an interactive turn afterwards. No horizon check exists in `requestConsultation` | source-verified arithmetic |
| Effective | Year-boundary advice freshness | `expires` uses absolute `yearIndex*365 + day` comparisons (`info-state.ts` :337-345; `consultation.ts` :1269-1283), so an unexpired reply stays usable across the year boundary | source-verified |
| Observable | Rejection is specific | Day-365 rejection names the field and reason; `INSUFFICIENT_FUNDS`/cap rejections carry no enabling tool (`consultation.ts` :475-477, :454-462) | source-verified |
| Settled | Fee on the never-read path | The fee posts at request (`consultation.ts` :523-539); the terminal Night still runs `advanceConsultationNight` and writes the reply and notice, but no agent turn follows to read it | source-verified arithmetic |

## Complete trace

- **Public tool:** `consult_union_rep`, `manage_consultation`.
- **Registration/availability:** phase `M/A/E`, no predicate.
- **Dispatcher:** phase (:1178-1192), night (:1242-1262), schema (:1361-1381).
- **Handler:** `requestConsultation` (`consultation.ts` :367-586).
- **Engine mutation:** arrival/expiry fields (:478-522).
- **Night caller:** `advanceConsultationNight` (`finance-system.ts` :184).
- **Persisted state/invariants:** `ConsultationRecord`; `assertConsultationState` (`invariants-extra.ts` :1565).
- **Observation/alert:** pending card with `deadlineDay = arrivalDay` (`consultation.ts` :1446).
- **Ledger/NAV:** fee at request; NAV via cash.
- **Symbols:** `requestConsultation`, `addInfoDays`, `advanceConsultationNight`, `consultationAlerts`, `PHASE_WINDOWS`.

## Reality vs intent

The clock advance is real and the lag cannot be forged: there is no caller-supplied ready day, and the Night phase lock is enforced at the dispatcher. Two consequences are weaker than the design implies:

1. A request booked on the last day on which arrival stays inside the year (day 364 for a 1-day lag) is paid and resolved only on the final Night. The agent cannot read it. The only guard is the year-index check, which does not know the attempt horizon. In a 365-day run the last *useful* union booking day is 363 (booked day 363 -> arrival 364 -> resolved night 364 -> readable morning 365).
2. In a multi-year run, the same year-index check rejects a day-365 booking even though the next year exists (`arrival.yearIndex > clock.yearIndex`), so the guard is both too weak at the season boundary and too strict across an internal year boundary.

## Findings

- **UR-06 (Medium)** - last-day booking is charged but never consumable; the horizon is not consulted, and the year-index guard rejects legitimate cross-year bookings in multi-year runs.

## Stage verdict

**Partial.** The lag is real and non-forgeable, but the horizon boundary is unguarded.
