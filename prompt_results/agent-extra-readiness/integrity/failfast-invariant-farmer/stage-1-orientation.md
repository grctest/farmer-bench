# Stage 1 — Orientation

Do observation tools surface state and enabling tools before any mutation is
attempted?

## Evidence matrix

| Check | Result | Evidence |
| --- | --- | --- |
| Observation tool registered | Yes | `src/farmbench/engine/observe.ts#buildObservation`, `#cachedObservation` |
| State view is broad | Yes | `buildObservation` composes field, herd, apiary, storage, crew, work-order, alert, notice and v6 readiness views |
| Enabling tools attached to alerts | Yes | `validateRegisteredToolReference` gates `enablingTool` fields (e.g. `observe.ts:410-412,468-470,496-513`) |
| Cheap invariant tier visible to agent | N/A | Orientation is read-only; no mutation boundary |

## Per-stage trace

- **Tool/schema:** `get_observation` (registry) returns the `Observation` built by
  `buildObservation`; cached by state identity and option key
  (`cachedObservation`, `OBSERVATION_CACHE`).
- **Registration/availability:** always available; no state prerequisite.
- **Handler:** read-only; dispatcher's invariant check is skipped only when the
  tool is read-only *and* state is unchanged (`dispatcher.ts:1518`).
- **Engine mutation:** none.
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** reads state, never writes.
- **Observation/alert:** this is the observation surface itself.
- **Ledger/NAV:** reads NAV inputs through `terminalNavCents`/`scoring` helpers,
  does not post.
- **Source symbol:** `src/farmbench/engine/observe.ts#buildObservation`,
  `#v6ObservationViews`, `#cachedObservation`.
- **Evidence class:** source-verified.

## What works

The agent is shown state and the enabling tool for each alert before acting.
Advisory projections are labelled (`AdvisoryProjectionLabel`,
`observe.ts:790-794`) so they cannot be mistaken for settlement input.

## What is broken or missing

Nothing material for this lens. Orientation does not depend on the invariant hub.

## How to fix

No fix required.
