# Stage 3 - Best time to engage

**Stage question (section 3.3):** with the fastest 1-day lag, the rep can be engaged close to a hiring, pay or working-condition decision; verify the reply lands in time for that decision and that freshness is enforced rather than assumed. Best practice is to request once the labour plan is known; check the agent can see the lag and the deadline.

**Fixed context:** seed `contractors-union-representative`; ruleset `realism_v1`; opening `buildStartingState(loadCatalogBundle())`; horizon 365 days. Source-only; runtime **not re-probed**.

## Evidence matrix

| Gate | Check | Evidence | Class |
|---|---|---|---|
| Exposed | Lag visible before booking | `manage_consultation` description and status publish `lagDays: 1` (`registry/consultation.ts` :165, :226-237); `consult_union_rep` description publishes "1-day lag" (:377) | source-verified |
| Reachable | Request any interactive day | No `available` predicate or date prerequisite (`registry.ts` :1054-1088); `requestConsultation` rejects only when `arrival.yearIndex > clock.yearIndex` (`consultation.ts` :478-494) | source-verified |
| Executed | Arrival arithmetic | `arrival = addInfoDays({yearIndex, day}, lagDays)` (`consultation.ts` :478-481); `addInfoDays` is the fixed 365-day algebra (`info-state.ts` :320-329) | source-verified |
| Effective | Reply is consumable on the published day | **No.** `advanceConsultationNight` resolves only when `now >= arrival` (`consultation.ts` :605-611) and runs at the end of the night (`finance-system.ts` :184 with `completedClock`, `tick.ts` :94-97). A request on day D has arrival D+1, resolves on the night of D+1, and is first readable on the morning of D+2 | source-verified arithmetic |
| Observable | Deadline shown to the agent | `consultationAlerts` sets `deadlineDay: request.arrivalDay` for every pending/ready/expired card (`consultation.ts` :1446); pending message says "reply day D+1" (:1472-1474) | source-verified |
| Effective | Freshness enforced | `expiresYearIndex/Day = arrival + STALE_ADVICE_DAYS (90)` (`consultation.ts` :498, :107); `consultationIsFresh` consults `infoNotExpired` (:1207-1224); the union gate re-checks freshness (:1293-1318) | source-verified |
| Effective | Timing rewarded | No: the advice distribution does not read the labour plan or clock beyond the reply day, so booking "once the plan is known" changes nothing in quality (UR-04) | source-verified |

## Complete trace

- **Public tool:** `consult_union_rep` / `manage_consultation action=request` (`registry/consultation.ts` :59-163, :358-375).
- **Registration/availability:** `TOOL_REGISTRY` (`registry.ts` :844), phase `M/A/E`, no state predicate.
- **Dispatcher:** `invokeToolCore` (`dispatcher.ts` :1084); night is refused (:1242-1262).
- **Handler:** `requestConsultation` (`consultation.ts` :367).
- **Engine mutation:** record with `requestedYearIndex/Day`, `arrivalYearIndex/Day`, `expiresYearIndex/Day` (:507-522).
- **Night caller:** `advanceConsultationNight` (`finance-system.ts` :184).
- **Persisted state/invariants:** `ConsultationRecord`; `assertConsultationState` (`invariants-extra.ts` :1565) checks arrival day 1..365 but not that arrival is after the request day (:1599-1609).
- **Observation/alert:** `consultationAlerts` pending/ready/expired (`consultation.ts` :1422-1521); `deadlineDay = arrivalDay` (:1446).
- **Ledger/NAV:** fee posts at request (`consultation.ts` :523-539), so cash and NAV fall a day or more before the advice is usable.
- **Symbols:** `SPECIALISTS.union_rep.lagDays`, `requestConsultation`, `addInfoDays`, `advanceConsultationNight`, `consultationAlerts`.

## Reality vs intent

The lag is the shortest published and it is integer day arithmetic, but the **published deadline is one interactive day early**. `arrivalDay` is the day whose *night* resolves the reply; the first morning the agent can read it is `arrivalDay + 1`. An agent that plans a pay or hiring decision for the morning of `arrivalDay` will not have the advice. The 90-day freshness window then keeps the advice usable for later decisions, so the practical cost is the missed immediate decision, not a permanently dead reply. `assertConsultationState` also does not require `arrival >= requested`, so the invariant would not catch a negative-lag regression.

With the fixed seed, the exact suggestion is a runtime draw and was not computed; the timing conclusions are arithmetic and seed-independent.

## Findings

- **UR-05 (Medium)** - `arrivalDay` is the Night-resolution day, not the first usable day; the alert `deadlineDay` and pending message understate the lead time by one day.
- **UR-08 (Low)** - the union gate calls advice stale on the expiry day while `consultationIsFresh` still calls it fresh.

## Stage verdict

**Partial.** Lag and freshness are published and enforced; the deadline shown to the agent is off by one interactive day.
