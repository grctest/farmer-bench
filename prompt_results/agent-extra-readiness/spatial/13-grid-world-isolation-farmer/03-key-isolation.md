# Stage 3 — Key isolation

Question: do rasters key by `seed::fieldId` so equal seeds in different worlds cannot collide?

## What works

- **source-verified** `storeKey(seed, fieldId)` produces `${seed}::${fieldId}` and entries live in `world.store` (`resolveStore`), so the same key in two worlds is two independent entries (`grid-tick.ts:349-357,743-749`).
- **source-verified** a session's world is per session (stage 2), so two sessions with the same seed and field id cannot see each other through the store.
- **source-verified** the tests use `resetGridTickStore` for the default store and sessions drop their worlds, per the source comment (:359-368).

## Gaps

- Reads that omit the world use the shared default store; a tool or engine call without `world` in a multi-session process would read the wrong rasters.

## Fix

- Thread the world into every grid read (`gridEntryFor`, `gridLiveChecksum`, `lastGridTickStats`) at the session boundary.

## Evidence

source-verified.
