# 3. Best and worst time to hire: lag windows and production cycles

## Scope

Verify that best/worst booking timing follows from the 2-day lag being enforced
by `advanceConsultationNight`; that the reply resolves on the arrival day inside
the feeding/phase cycle; and that observations expose ration, FCR and mineral
state before the agent commits.

## Evidence matrix

| Check | Tool / schema | Handler | Mutation | Night caller | Persistence / invariant | Observation | Symbol | Evidence |
|---|---|---|---|---|---|---|---|---|
| 2-day lag scheduled | `manage_consultation action=request` | `requestConsultation` | `arrival = addInfoDays(clock, 2)` | — | `arrivalYearIndex/arrivalDay` | alert `arrivalDay`/`deadlineDay` | `requestConsultation` | source-verified |
| Lag enforced | — | `advanceConsultationNight` | resolves only when `now >= arrival` | Night finance composer | `record.suggestion` becomes defined | `CONSULT_REPLY_READY` | `advanceConsultationNight` | source-verified |
| No early reply | — | `advanceConsultationNight` | `request.suggestion !== undefined || now < arrival` returns record | Night | — | pending alert | `advanceConsultationNight` | source-verified |
| Same-day booking | validated against the recorded seed | `requestConsultation` | arrival day 3 from day 1 | — | — | — | `addInfoDays` | source-verified |
| Horizon edge | `arrival.yearIndex > clock.yearIndex` rejected before charge | `requestConsultation` | — | — | — | `VALIDATION_ERROR` | `requestConsultation` | source-verified |
| Pre-commit observation | `buildObservation`/status | `observe-views#buildObservationTail` | read-only | — | — | alerts `arrivalDay`, `briefQuality`, `conflictOfInterest`; herd `get_herd_status` | `consultationAlerts` | source-verified |
| Phase cycle | tool phase `M/A/E` | `availableToolsForState` | booking only in M/A/E | Night resolves | — | — | `consultationToolEntries` | source-verified |

## Trace

- **Booking and scheduling:** `requestConsultation` computes
  `arrival = addInfoDays({yearIndex, day}, SPECIALISTS.nutritionist.lagDays)`.
  With the fixed frame (day 1), a nutritionist booked on day 1 receives a
  reply on day 3. The request rejects (before charging) if the arrival would
  cross into `yearIndex + 1`.
- **Enforcement:** `advanceConsultationNight` runs in the Night finance
  composer (`createFinanceSystem`) and skips any record whose
  `arrivalYearIndex * 365 + arrivalDay` is in the future. Neither the `status`
  action nor any other writer can set `suggestion` before the arrival day.
- **Decision cycle:** booking is limited to `M/A/E`, so the agent can observe
  `get_herd_status`/`get_livestock_guide` and the ration state
  (`evaluateRation`, `feedLot`) on the booking day and can receive the reply at
  the Night of day 2 → visible morning of day 3. The 2-day lag fits inside the
  daily/phase feeding cadence.
- **Observations before commit:** the observation tail carries
  `consultationAlerts` with `arrivalDay`, `briefQuality`, `conflictOfInterest`
  and `used`/`max`; herd ration/FCR/mineral state is exposed separately via
  `get_herd_status` / herd observation (`rationCompleteness`, `mineralStatus`,
  `feedReserveKg`).

## Notes

- `applyNutritionistAdvice` checks `consultationIsFresh` (90-day stale window)
  so a late action after the reply can return `ADVICE_EXPIRED` with
  `enablingTool: manage_consultation action=request`.
- The 365-day horizon check means a booking on day 364/365 always rejects.
  This matches the published one-year horizon (`NUT-006`).

## Stage outcome

**Reachable / Executed (timing): fully functional (source-verified).** The
2-day lag is enforced and observable; outside the one-year horizon boundary no
early reply is possible.
