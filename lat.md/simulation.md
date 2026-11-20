# Simulation core

The engine advances farm state through ordered, seeded, invariant-checked phase ticks.

Every caller shares one canonical system order, one seeded RNG design, and one invariant gate. This is what makes no-op, provider, and shock runs comparable. See [[architecture#Run lifecycle]] for where ticks fit.

## Phase clock

Four phases per day drive interaction budgets and the nightly settlement close.

[[src/farmbench/engine/clock.ts#PHASE_WINDOWS]] defines morning, afternoon, and evening as interactive with per-phase round limits, while night is non-interactive with zero rounds. The [[src/farmbench/engine/clock.ts#Phase]] type threads through the dispatcher, observation builder, and provider loop so phase-gated tools and prompts stay consistent. [[src/farmbench/runner/dispatcher.ts#invokeToolCore]] enforces this at the tool boundary too: a resumed or forced night session rejects mutations with `PHASE_NOT_ALLOWED` while read-only reads, `dry_run` previews (which run on cloned state), and phase-advance tools remain callable.

## Tick ordering

One choke point runs every phase tick in canonical order and rejects divergent system sets.

[[src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER]] fixes the order from clock through climate, scheduler, agronomy, livestock, markets, finance, and the reporting passes. [[src/farmbench/engine/tick.ts#runTick]] advances the clock, runs each [[src/farmbench/engine/tick.ts#TickSystem]] in order, then checks invariants. Callers assemble systems via [[src/farmbench/engine/systems.ts#createStandardSystems]] and assert completeness with [[src/farmbench/engine/systems.ts#standardSystemNames]]. The `clock`, `scoring` and `observation` slots are reserved: the clock is advanced by `runTick` and the latter two are reporting passes with no tick-system factory.

## Determinism

Seed-addressed draws isolate stochastic domains so replays are bit-identical.

[[src/farmbench/core/rng.ts#RNG_STREAMS]] gives each domain (weather, markets, pests, yield noise, and dozens more) its own stream. Draws are addressed by seed, stream, day, phase, and index, so changing one domain never perturbs another. Canonical JSON and hashing in [[src/farmbench/core/canonical.ts#canonicalHash]] keep state identity, prompt fingerprints, and catalog hashes stable across locales and processes.

## Farm state and invariants

One aggregate state model carries every domain, guarded by a single fail-fast gate.

[[src/farmbench/engine/state/types.ts#FarmState]] is the compatibility hub: always-present core plus optional extended seams that are canonically omitted when absent, keeping standard hashes stable. [[src/farmbench/engine/state/invariants.ts#assertStateInvariants]] runs on every tick and snapshot read, with per-domain checks split into focused modules so each failure attributes to exactly one subsystem.

## Absolute day and horizons

Run-day and absolute-day coordinates connect the calendar to horizons and deadlines.

[[src/farmbench/core/calendar.ts#absoluteRunDay]] converts year and day into one monotonic index, and [[src/farmbench/engine/clock.ts#clockAtTick]] reconstructs a clock from a tick. These two functions let any persisted tick be dated without scanning snapshots, which is what horizons and deadlines rely on.

## Sleep and multi-day advance

Sleep is the only tool path that can cross multiple days, and it is bounded and clamped.

[[src/farmbench/runner/phase-controller.ts#parseSleepRequest]] parses the request, and [[src/farmbench/runner/phase-controller.ts#MAX_END_DAY_TRANSITIONS]] bounds end-day cascades. Sleep advances phase by phase through the normal cascade, so every simulated phase still commits a snapshot and transcript.
