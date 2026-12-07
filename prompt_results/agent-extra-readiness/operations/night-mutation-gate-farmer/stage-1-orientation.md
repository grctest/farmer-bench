# Stage 1: Orientation

Does the agent see that the current phase is Night before choosing an action?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `phase` in observation |
| Reachable | Yes | `get_observation` |
| Executed | Yes | `buildObservation` |
| Effective | Yes | Reads `state.clock.phase` |
| Observable | Yes | Agent sees it |
| Settled | n/a | Read-only |
| Repeatable | Yes | Pure |

## Trace

- Source: `buildObservation` exposes `phase: clock.phase` and `tick` (`src/farmbench/engine/observe.ts:3206-3211`).
- Round metadata: `withObservationRounds` stamps `rounds.phase` (`src/farmbench/tools/tool-codes.ts:122-143`).
- Engine mutation: none.
- Source symbol: `buildObservation` (`observe.ts:2931`).
- Evidence class: source-verified.

## Verdict

Partial. The agent can see `phase: 'night'`, but the `availableTools` list returned alongside it
still includes mutating tools declared `phase: '*'` (see [stage-5](stage-5-mutation-block.md) and
F02-2), so "Night" is visible while the action menu is misleading. Phase visibility itself
works.
