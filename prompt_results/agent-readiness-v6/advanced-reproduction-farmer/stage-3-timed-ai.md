# Stage 3 - Timed AI

Does Night resolve timed AI on the recorded AI date with conception probability, weather, efficacy, a seeded outcome and breeding-state mutation?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `advanceReproductionNight` is exported (`src/farmbench/engine/advanced-reproduction.ts:231`). |
| Reachable | Pass | Wired into the Night reproduction system. |
| Executed | Pass | Due check uses the protocol's `aiYearIndex`/`aiDay` ordinal (`:266-272`); only due or past protocols resolve. |
| Effective | Pass | Weather at the AI day feeds `syncProtocolConception`; efficacy multiplies; draw is on `breeding.conception` (`:274-298`). |
| Observable/recoverable | Pass | Record is marked `completed` with `succeeded`; failed protocols free the herd to book again (`:303-308`). |
| Settled/durable | Pass | `breeding` is set to `bred` only when still open (`:309-322`). |
| Repeatable | Pass | One-time completion flag prevents re-resolution. |

## Trace

- Public tool/action: none (Night).
- Registration/availability: reproduction Night system.
- Handler: `advanceReproductionNight`.
- Engine mutation: protocol completion, `breeding`.
- Scheduler/Night caller: Night.
- Persisted state/invariants: `protocols[].completed/succeeded`, `breeding.daysBred`.
- Observation/alert: pending/overdue alerts.
- Ledger/NAV: none at resolution.
- Source symbols: `src/farmbench/engine/livestock-ration.ts#conceptionProbability`, `src/farmbench/core/rng.ts#RNG_STREAMS`, `src/farmbench/engine/livestock-genetics.ts#syncProtocolConception`.
- Evidence class: source-verified.

## Notes

A natural service in the meantime is not overwritten because `stillOpen` is required before setting `bred` (`:309-311`). Not every protocol resolves on the next Night: the due date is 7/10/14 days out.
