# Stage 3 — Tick driver

## Question

Does `runTick` execute systems in the canonical order on every phase, and who calls it?

## Intended contract (docs)

`lat.md/simulation.md#Tick ordering:17` says `runTick` advances the clock, runs each `TickSystem` in order, then checks invariants; `lat.md/architecture.md#Run lifecycle:17-19` says each agent phase ends in `endPhase`, which runs `runTick`. `lat.md/simulation.md#Phase clock:9-11` fixes four phases per day; night is non-interactive.

## What works

- `src/farmbench/engine/tick.ts#runTick:72-98` is a real choke point: it advances the clock (`:87-90`), iterates `systems` in array order (`:91-93`), and calls `assertStateInvariants` (`:94-96`). It calls `validateSystemOrder` on every invocation (`:82`), so no caller can reorder or duplicate systems.
- Live caller chain is complete: `src/farmbench/runner/dispatcher.ts#createSession:414-415` builds `session.systems = createStandardSystems(...)` and `session.expectedSystems = standardSystemNames(...)`; `src/farmbench/runner/phase-advance.ts:105` calls `endPhase(run, session.systems, session.expectedSystems)`; `src/farmbench/engine/facade.ts#endPhase:232-289` calls `runTick` at `:281-287` with `{ seed: run.seed }`; `src/farmbench/engine/facade.ts:256` uses the same `createStandardSystems` when no explicit systems are supplied.
- `--seed 1` smoke probe advanced four phases (`phasesAdvanced: 4`, `ticks: 4`), and a no-op year produced 1460 ticks (365 × 4). The driver is genuinely exercised on every phase, not stubbed.

## What is broken or missing for an AI agent

- Because the driver faithfully honors a wrong constant, "tick order is enforced" is **not** the same as "producer precedes consumer". Every one of the 1460 ticks runs scheduler before agronomy (see [stage 2](02-canonical-order.md) and [stage 6](06-same-tick-dependency.md)).
- `expected` systems are checked by `assertSameSystemSet` only for membership (`tick.ts:105-119`); the public `bun`/tool surface has no way to ask the tick driver which value it fed the scheduler, so a phase-lock or pause cannot be attributed to a specific trafficability vintage.
- Invariant validation is opt-in per call (`tick.ts#RunTickOptions.validate:58-61`, `facade.ts:266-268` validates on Night or when `validateAlways`); a fresh-state ordering bug is not caught by invariants because both stale and fresh `trafficable` are valid booleans.

## Fix

1. Apply the stage-2 order change; `runTick` and `validateSystemOrder` need no loop change — the constant and assembler are the single source of truth.
2. Add a `sameTickDependency` field to `TickSystemContext` (or a tick-level probe hook) recording each named producer's committed values so an agent-facing notice can cite the exact value the consumer read.
3. Add a unit test that drives `runTick` with two systems and asserts the producer's write is visible to the consumer in the same call; keep the existing `assertSameSystemSet`/`validateSystemOrder` guards.

## Evidence citations

`src/farmbench/engine/tick.ts#runTick:72-98`, `#RunTickOptions:58-61`, `#assertSameSystemSet:105-119`; `src/farmbench/runner/dispatcher.ts:414-415`; `src/farmbench/runner/phase-advance.ts:105`; `src/farmbench/engine/facade.ts#endPhase:232-289`; probes `probe-seam.ts.out.order`, `smoke --seed 1`, `run --seed 1`.
