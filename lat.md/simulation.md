# Simulation core

The engine advances farm state through ordered, seeded, invariant-checked phase ticks.

Every caller shares one canonical system order, one seeded RNG design, and one invariant gate. This is what makes no-op, provider, and shock runs comparable. See [[architecture#Run lifecycle]] for where ticks fit.

Read [[simulation#Phase clock]] for the four-phase round budget, [[simulation#Tick ordering]] for the single ordered-tick choke point, and [[simulation#Determinism]] for the seed-addressed draw design. [[simulation#Farm state and invariants]] covers the fail-fast state gate, while [[simulation#Absolute day and horizons]] and [[simulation#Sleep and multi-day advance]] cover cross-year time arithmetic and the only tool path that crosses multiple days.

## Phase clock

Four phases per day drive interaction budgets and the nightly settlement close.

[[src/farmbench/engine/clock.ts#PHASE_WINDOWS]] defines morning, afternoon, and evening as interactive with per-phase round limits, while night is non-interactive with zero rounds. The [[src/farmbench/engine/clock.ts#Phase]] type threads through the dispatcher, observation builder, and provider loop so phase-gated tools and prompts stay consistent. [[src/farmbench/runner/dispatcher.ts#invokeToolCore]] enforces this at the tool boundary too: a resumed or forced night session rejects mutations with `PHASE_NOT_ALLOWED` while read-only reads, `dry_run` previews (which run on cloned state), and phase-advance tools remain callable.

The published budgets are concrete: morning 06:00–12:00 gets 10 rounds, afternoon 12:00–17:00 gets 10, evening 17:00–21:00 gets 10, and night 21:00–06:00 gets zero. [[src/farmbench/engine/clock.ts#MAX_REFLECTION_ROUNDS]] reserves 10 more rounds, so [[src/farmbench/engine/clock.ts#MAX_ROUNDS_PER_DAY]] totals 40. `invokeToolCore` also caps use: once `roundsUsed` reaches the phase limit, only `end_phase`/`end_day` are callable and everything else returns `ROUND_BUDGET_EXHAUSTED`. The clock owns phase advancement via `advancePhase`, which rolls day 365 into the next `yearIndex`; see [[runner-internals#Runner internals#Phase control and reflection]].

## Tick ordering

One choke point runs every phase tick in canonical order and rejects divergent system sets.

[[src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER]] fixes the order from clock through climate, scheduler, agronomy, livestock, markets, finance, and the reporting passes. [[src/farmbench/engine/tick.ts#runTick]] advances the clock, runs each [[src/farmbench/engine/tick.ts#TickSystem]] in order, then checks invariants. Callers assemble systems via [[src/farmbench/engine/systems.ts#createStandardSystems]] and assert completeness with [[src/farmbench/engine/systems.ts#standardSystemNames]]. The `clock`, `scoring` and `observation` slots are reserved: the clock is advanced by `runTick` and the latter two are reporting passes with no tick-system factory.

The order has sixteen named slots, and a private `validateSystemOrder` rejects unknown, duplicate, or out-of-order systems before any runs. `runTick` advances the clock *first* then passes the pre-advance clock in the context as `completedClock`, so systems price the phase that just closed. When a caller supplies `expected`, [[src/farmbench/engine/tick.ts#assertSameSystemSet]] demands an exact name match — no subsets and no extras — which is what keeps no-op, provider, and shock runs physically comparable; a silent divergence is a comparability break, so it throws. [[src/farmbench/engine/tick.ts#runTick]] checks invariants by default, but [[src/farmbench/engine/facade.ts#endPhase]] resolves the season cadence to night-only (or whenever `validateAlways` is set) and forwards `validate: false` on the other phases, so the default season scans every subsystem once per day rather than on all 1,460 ticks. Callers can opt into every-tick checking with `validate: true`. See [[design-decisions#Design decisions#Comparability contracts]].

## Determinism

Seed-addressed draws isolate stochastic domains so replays are bit-identical.

[[src/farmbench/core/rng.ts#RNG_STREAMS]] gives each domain (weather, markets, pests, yield noise, and dozens more) its own stream. Draws are addressed by seed, stream, day, phase, and index, so changing one domain never perturbs another. Canonical JSON and hashing in [[src/farmbench/core/canonical.ts#canonicalHash]] keep state identity, prompt fingerprints, and catalog hashes stable across locales and processes.

[[src/farmbench/core/rng.ts#uniform]] is stateless: it frames the domain string `farmbench-rng-v2-blake2b-64`, seed and stream as a cached prefix, hashes it with the day/phase/index suffix via blake2b, and maps the high 53 bits to the unit interval — no mutable generator state can leak between draws. [[src/farmbench/core/rng.ts#rngPhaseCoordinate]] lets callers fold entity identity (year, phase, type, id) into the phase coordinate. The prefix cache is capped at 1024 entries with oldest-first eviction purely as a speed optimisation; it never changes a digest. `canonicalHash` prefixes SHA-256 with `farmbench-canonical-json-v1` and orders keys by UTF-16 code units through [[src/farmbench/core/canonical.ts#compareCodeUnits]], never locale-sensitive `localeCompare`, so identical state hashes identically across machines — see [[design-decisions#Design decisions#Hash order]].

## Farm state and invariants

One aggregate state model carries every domain, guarded by a single fail-fast gate.

[[src/farmbench/engine/state/types.ts#FarmState]] is the compatibility hub: always-present core plus optional extended seams that are canonically omitted when absent, keeping standard hashes stable. [[src/farmbench/engine/state/invariants.ts#assertStateInvariants]] is reached from [[src/farmbench/engine/facade.ts#endPhase]] on the night close (or whenever `validateAlways` is set) and on snapshot reads, with per-domain checks split into focused modules so each failure attributes to exactly one subsystem.

`FarmState` is literally `FarmCore & Partial<ExtendedFarmSystems>`: the core carries the always-present truth (clock, fields, ledger, finance) while a new domain should extend the optional seams rather than widen the core. The invariant gate reconstructs the canonical phase/day from `clock.ticks` and rejects contradictory tick/day/phase triples. The invariant hub is a single fail-fast gate that first requires `schemaVersion === 1`, then calls dozens of focused checks in a fixed sequence — clock, unique ids, non-negative values, finance, land, work orders, soils, livestock, community, certifications, advanced systems, and more. Running it at night close and on snapshot reads turns a would-be late crash into an early, single-subsystem attribution; callers can request the same gate on other phases with `validate: true`. The per-domain contracts are catalogued in [[invariants#Invariants]] and the immutability rule in [[design-decisions#Design decisions#Immutable state]].

## Absolute day and horizons

Run-day and absolute-day coordinates connect the calendar to horizons and deadlines.

[[src/farmbench/core/calendar.ts#absoluteRunDay]] converts year and day into one monotonic index, and [[src/farmbench/engine/clock.ts#clockAtTick]] reconstructs a clock from a tick. These two functions let any persisted tick be dated without scanning snapshots, which is what horizons and deadlines rely on.

The conversion is zero-based (`yearIndex * DAYS_PER_CROP_YEAR + day - 1`) while the engine clock is one-based, so cross-year comparisons share one authority instead of re-deriving arithmetic. The frozen calendar has [[src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR]] = 365 days, [[src/farmbench/core/calendar.ts#PHASES_PER_DAY]] = 4 phases, and therefore [[src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR]] = 1460 ticks per crop year — the horizon and golden no-op run are pinned to those values. `clockAtTick` rejects non-safe-integer or negative ticks, then recovers year, day, and phase by division and modulo. Planting/penalty tables published against Jan-day ordinals must convert through `janDayOfYearFromRunDay` rather than pass crop-year run days through; see [[scheduler#Work-order planning helpers#Planting windows and deadlines]].

## Sleep and multi-day advance

Sleep is the only tool path that can cross multiple days, and it is bounded and clamped.

[[src/farmbench/runner/phase-controller.ts#parseSleepRequest]] parses the request, and [[src/farmbench/runner/phase-controller.ts#MAX_END_DAY_TRANSITIONS]] bounds end-day cascades. Sleep advances phase by phase through the normal cascade, so every simulated phase still commits a snapshot and transcript.

The parser is deliberately strict: `wake_in_days` (or `wakeInDays`) must be a safe integer greater than 1 and at most 30, otherwise it returns null and the call degrades to a single-phase advance; `interrupt` is `critical` unless explicitly `none`. `MAX_END_DAY_TRANSITIONS` is `PHASES.length + 1` = 5 — a correct cascade needs at most four transitions, so exceeding that means a stuck clock (for example bankruptcy freezing the phase), not a slow day, and both end-day loops share the bound. [[src/farmbench/runner/phase-controller.ts#SleepWakeReason]] admits `completed`, `critical_alert` with ids from `criticalAlertIds`, or `bankrupt`; reflection windows are suppressed during sleep and counted in the sleep record, since nightly activity would otherwise make multi-day sleep unusable on any active farm. See [[runner-internals#Runner internals#Phase control and reflection]].
