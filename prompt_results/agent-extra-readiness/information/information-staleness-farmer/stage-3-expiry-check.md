# Stage 3: Expiry check

Does `infoNotExpired` gate whether a record is still usable, and is it consulted live?

- Stage gate: Effective + Observable
- Verdict: Functional

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Predicate is inclusive (expires today is current) | Pass | `info-state.ts:324-332` uses `<=` on absolute day |
| Advice reads filtered by it | Pass | `info-state.ts:240-253` `activeAdviceReads` |
| Imagery freshness filtered by it | Pass | `imagery.ts:95-101` `imageryFresh` |
| Consultation freshness filtered by it | Pass | `consultation.ts:1136-1153` `consultationIsFresh` |
| Sensor/subscription expiry | Pass | `info-sensors.ts:161`, `info-subscriptions.ts:128` |
| Market advice expiry | Pass | `market-advice.ts:221` |
| Machinery recommendation expiry | Pass | `machinery.ts:1006` |
| Observation-side consultation check | Pass | `observe-alerts.ts:2666` |

## Trace

- Tool/schema: n/a (predicate).
- Registration/availability: exported `engine/info-state.ts`.
- Handler: consumed by the reads above.
- Engine mutation: none; it gates use, not writes.
- Scheduler/Night caller: expiry is evaluated on read and in gates, not swept nightly.
- Persisted state/invariants: records keep `expiresYearIndex`/`expiresDay`; legacy records without expiry are treated as fresh (see `consultation.ts:1140-1145`).
- Observation/alert: `activeAdviceReads` drives `adviceAlerts`.
- Ledger/NAV: none.
- Source symbol: `src/farmbench/engine/info-state.ts:324`
- Evidence class: source-verified

## What works

One predicate is reused across sensors, subscriptions, consultations, advice, imagery and market signals, so freshness semantics are consistent and an expiring-today record is still usable.

## What is broken or missing for an AI agent

Nothing at this stage. Legacy records with no expiry default to fresh; that is a deliberate snapshot-compatibility choice, noted but not scored as a defect.
