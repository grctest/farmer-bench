# Stage 2 - Drought declaration

## What works (source-verified)

- `src/farmbench/engine/events.ts#droughtActiveForState` resolves drought from the active event OR the climate regime, and `isEventActive(state.events,'drought',ticks)` uses inclusive start / exclusive expiry.
- `createLivestockSystem` reads the shared predicate (`livestock.ts` line 377) and threads it into the grazing, forage and water paths (lines 428, 454, 531).
- The `severe_drought` calibrated extreme is catalogued (10-year return interval), and the drought catalog event is armable.
- Drought is also readable on the observation and the regime tools.

## Gaps for an agent

- Two drought notions persist in the codebase (event-only `isEventActive` in the agronomy rain suppression versus `droughtActiveForState` in livestock), so a regime drought without an event suppresses rain but does not always raise water demand everywhere (Medium - shared with the rainfall audit).
- The declaration's severity is not carried into livestock demand; any drought is the same 1.5x (Low).

## Verdict

**Functional** in the livestock system.
