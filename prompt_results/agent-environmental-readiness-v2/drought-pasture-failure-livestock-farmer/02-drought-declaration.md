# Stage 2 — Drought declaration

`createLivestockSystem`, the `isEventActive` drought flag and event wiring.

## What works

- `createLivestockSystem` ([[src/farmbench/engine/livestock.ts#createLivestockSystem]]) is the tick system; at run time it reads `droughtActiveForState(state, completedClock)` ([[src/farmbench/engine/events.ts#droughtActiveForState]]), which is true for a declared `drought` event **or** a `drought` climate regime.
- The `drought` event is a real catalog event ([[src/farmbench/catalog/data/events/events.json]]) with a non-zero annual probability, so it is reachable in a 365-day run.
- The flag is threaded into pasture intake (`droughtForageFactor`) and ration (`drought` passed to `herdSufficiency`).

## What is broken or missing

- `createLivestockSystem` takes no drought input; the flag is resolved per tick. That is fine for the tick but means the system-creation contract does not expose drought, so callers cannot pin or preview it.
- The event and the regime are conflated: `droughtActiveForState` returns true for either, but consumers that need a severity (aid, well capacity, apiary) only read the event. The declaration is therefore not one authority.

## How to fix

Expose a single resolved `DroughtStatus { active, severity, source: 'event'|'regime' }` from `events.ts` and thread it through the tick, aid and readouts. See F-H1 and F-H2.
