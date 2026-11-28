# Stage 2 — Trigger detection

Stage verdict: **Fully functional by source**. Evidence: **source-verified** (F15-03 fixed and re-verified).

## Scope

Follow a weather, market, program or loss signal into a decision while the planting/insurance/lease/response window is open; forecast confidence, event lifecycle and rejection recovery.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `get_events`, `get_weather_forecast`, `get_climate`, `manage_markets` registered once. | source-verified |
| Reachable | Triggers observable through dated information and notices. | source-verified |
| Executed | `advanceEventsNight` runs in canonical system; observations filter active events by tick. | source-verified |
| Effective | `get_events` alerts carry `expiresAtTick`; no onset-only visibility (F15-03). | source-verified |
| Observable/recoverable | Notices name enabling tools with deadlines. | source-verified |
| Settled/durable | Read-only triggers; no cash effect. | source-verified |
| Repeatable/economical | Event lifecycle bounded by tick; repeat reads stable. | source-verified |

## Complete trace

- **Public tool / action and schema:** `get_events`, `get_weather_forecast`, `get_climate`, `manage_markets`, `get_observation`.
- **Registration and availability predicate:** Info/market domains; reads phase `'*'`.
- **Handler:** `buildObservationTail` emits active events as alerts with `expiresAtTick`.
- **Engine mutation:** None from reads; events advance in canonical Night system.
- **Scheduler / Night caller:** `events` system in `runTick`.
- **Persisted state and invariants:** Event records bounded by tick; `assertStateInvariants` holds.
- **Observation / alert:** Dated events, enabling tools and deadlines observable (F15-03 fixed).
- **Ledger / NAV / settlement:** Read-only.

Exact source symbols: src/farmbench/engine/observe-views.ts#buildObservationTail; src/farmbench/engine/events.ts; src/farmbench/engine/tick.ts#runTick; src/farmbench/engine/observe.ts#buildObservation.

## Positive path

Read a dated weather or market trigger while the response window is open and pivot before expiry.

## Negative / guard path

Read an expired event; assert it is not emitted as an actionable alert (F15-03).

## Findings raised in this stage

None (F15-03 fixed and re-verified). See `findings-and-fixes.md`.

## Evidence caveat

Source-only audit at commit `b22a8a34` (re-verified after `d65e9624`). No dispatcher, `bun test`, CLI or live provider run; runtime **not re-probed**. Persona: `--seed 1` (recorded, not executed); `standard` ruleset; `herd` detail; default opening; 365 days (1460 ticks).
