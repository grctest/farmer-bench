# Stage 2 — Canonical order

Persona step: verify the documented producer-before-consumer guarantee against the list the engine actually iterates.

## Source-verified contract

`src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` (lines 26–43) is:

`clock, climate, events, scheduler, agronomy, livestock, apiary, aquaculture, machinery, labor, markets, supplyShocks, competitors, finance, scoring, observation`

`src/farmbench/engine/systems.ts#createStandardSystems` pushes `createSchedulerSystem` at lines 173–184 and `createAgronomySystem` at lines 185–191 — same relative order. `standardSystemNames` (144–162) lists `scheduler` before `agronomy` too. `clock` is advanced directly by `runTick`; `scoring` and `observation` are reporting slots with no factory.

`lat.md/simulation.md#Tick ordering` calls this "one choke point runs every phase tick in canonical order" and `lat.md/architecture.md#Rulesets and comparability` says the fixed system order is what keeps runs comparable. Neither doc claims agronomy precedes scheduler; the *prompt's narrow lens* (producer-before-consumer) is what the source contradicts.

## Runtime probe (fixed seed 1)

Printing `CANONICAL_SYSTEM_ORDER` from the imported module yielded exactly the sequence above, with `scheduler` at index 3 and `agronomy` at index 4. Source-verified and probe-agreeing.

## What works / what is broken

- **Works**: the order is singular, fixed, and shared by all callers; `validateSystemOrder` (tick.ts:130–149) rejects unknown, duplicate and out-of-order systems, so no caller can locally swap the two slots.
- **Broken**: agronomy (producer of `trafficable`) is scheduled *after* scheduler (consumer). The guarantee under audit is false by construction, not by accident of state.
- **Fix (lowest risk, preserves golden hashes)**: keep `CANONICAL_SYSTEM_ORDER` unchanged and make the consumer derive trafficability from current state rather than the stale field flag — call `isTrafficable(field.soil)`/tile logic inside `runScheduler` (`src/farmbench/engine/scheduler/index.ts#runScheduler`) through a shared helper exported by `src/farmbench/engine/agronomy.ts`. **Alternative (semantically direct but hash-breaking)**: move `agronomy` before `scheduler` in both `CANONICAL_SYSTEM_ORDER` and `createStandardSystems`, then regenerate `docs/reference/scripted-year-baseline.json` with `bun run reference:year` and update the comparability docs.
