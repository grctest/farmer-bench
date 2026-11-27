# Stage 2 — Trigger detection

Stage verdict: **Fully functional by source**.

## Scope

Weather/market/program/loss signal into a decision while the planting, insurance, lease or response window is open.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | Weather/market/program/loss signal into a decision while the planting, insurance, lease or response window is open. | source-verified |
| Reachable | `get_events`, `get_weather_forecast`, `get_climate`, `manage_markets action=calendar`, `get_observation`. | source-verified |
| Executed | Read-only triggers in phase `'*'` or M/A/E; `manage_markets calendar` exposes report days. | source-verified |
| Effective | Alert builders derive severity from state-backed event stage and remaining days. | source-verified |
| Observable/recoverable | Observation alerts now include active events with `expiresAtTick` (prior F15-03 fixed). | source-verified |
| Settled/durable | No settlement effect until the agent acts on the trigger. | source-verified |
| Repeatable/economical | Read an active drought event on day 3 of 5; assert an observation alert names it and its response window. / Read an expired event; assert no alert and no duplicate event id. | source-verified |

## Complete trace

- **Public tool / action and schema:** Weather/market/program/loss signal into a decision while the planting, insurance, lease or response window is open.
- **Registration and availability predicate:** `get_events`, `get_weather_forecast`, `get_climate`, `manage_markets action=calendar`, `get_observation`.
- **Handler:** Read-only triggers in phase `'*'` or M/A/E; `manage_markets calendar` exposes report days.
- **Engine mutation:** Alert builders derive severity from state-backed event stage and remaining days.
- **Scheduler / Night caller:** Events advance in the canonical `events` system; no hidden onset-only state.
- **Persisted state and invariants:** Active events persist with start/expiry ticks and pass invariant checks.
- **Observation / alert:** Observation alerts now include active events with `expiresAtTick` (prior F15-03 fixed).
- **Ledger / NAV / settlement:** No settlement effect until the agent acts on the trigger.

Exact source symbols: src/farmbench/engine/observe-views.ts#buildObservationContext; src/farmbench/tools/registry/events.ts#eventsToolEntries; src/farmbench/tools/registry/market-rhythm.ts; src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference.

## Positive path

Read an active drought event on day 3 of 5; assert an observation alert names it and its response window.

## Negative / guard path

Read an expired event; assert no alert and no duplicate event id.

## Findings raised in this stage

none. See `findings-and-fixes.md` for the ranked fix and proposed regression scenarios.

## Evidence caveat

Source-only audit. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: --seed 1 (persona parameter recorded; dispatcher run NOT executed); ruleset standard; livestock detail herd; opening scenario default/base opening state; horizon 365 days (1460 ticks).
