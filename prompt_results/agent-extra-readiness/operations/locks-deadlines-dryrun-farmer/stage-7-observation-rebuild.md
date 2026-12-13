# Stage 7 - Observation rebuild

`src/farmbench/engine/observe.ts#buildObservation` (`observe.ts:3336`) is a pure projection of `FarmState` plus options; it recomputes deadlines (`publishedDeadlines`, `observe.ts:3608-3692`) and work orders on every call. Round and lock state are added outside it by `withObservationRounds` (`dispatcher.ts:1559`).

## What works

- Because the dispatcher rebuilds the observation per `get_observation` call from the current state, deadline and lock views cannot go stale after a call.
- The observation cache is identity-keyed by state object and keyed by options incl. rounds and transcript (`src/farmbench/engine/observe.ts#observationCacheKey`, `observe.ts:730`), so a new state gets a fresh view; `cachedObservation` (`:744`) never mixes two states.
- Named deadline enabling tools are re-validated against the live registry on each build (`observe-alerts.ts:512-560`; `enabling-tool-integrity.ts:158`).

## What is missing

- `phaseLocks` is not part of `buildObservation`; only `get_observation` gets it through the dispatcher wrapper. A tool result that changes lock state (a third failure) is visible in the next `get_observation` rounds payload, not in the failing call's own `data` beyond `lockedUntilPhase`/`clearingPhase`. This is acceptable but worth documenting for the agent.
- No stage-specific defect found in the rebuild path.
