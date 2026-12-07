# Stage 1: Orientation

Do observations expose the current tick, phase, and crop-year progress before the agent
advances time?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `Observation` return object carries the fields |
| Reachable | Yes | `get_observation` handler path |
| Executed | Yes | `buildObservation` runs on every observation |
| Effective | Yes | Values come from `state.clock`, not a re-derivation |
| Observable | Yes | Agent sees them directly |
| Settled | Yes | Read-only; no settlement |
| Repeatable | Yes | Pure projection of state |

## Trace

- Tool/schema: `get_observation` returns the `Observation` record.
- Handler: `src/farmbench/engine/observe.ts#buildObservation` at
  `src/farmbench/engine/observe.ts:2931`.
- State source: `const { clock } = state;` (`observe.ts:2935`).
- Exposed fields: `yearIndex`, `day`, `phase`, `tick: clock.ticks`, `date:
  resolveDate(clock.yearIndex, clock.day, clock.phase)` (`observe.ts:3206-3211`).
- Engine mutation: none (read-only projection).
- Scheduler/Night caller: n/a.
- Persisted state/invariants: reads `clock.ticks`; invariant gate reconstructs phase/day from
  `ticks` (`lat.md/simulation.md`, "Farm state and invariants").
- Source symbol: `buildObservation` (`observe.ts:2931`), return at `observe.ts:3206`.
- Evidence class: source-verified.

## Verdict

Functional. The agent can see tick, phase, day/year and the resolved date before acting. No
crop-year progress percentage is exposed, but `yearIndex/day/tick` is sufficient to derive it.
