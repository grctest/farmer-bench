# Stage 3 — Night tick boundary

## Question

Does the multi-phase Night settlement drive a hub check after its batched mutations, and is that check a boundary guarantee or an incidental system call?

## Intended contract (docs)

`lat.md/simulation.md#Tick ordering` (lines 13–17) says `runTick` advances the clock, runs each system in canonical order, then checks invariants, with `clock`, `scoring`, and `observation` reserved. `lat.md/architecture.md#Run lifecycle` (lines 15–19) says `endPhase` runs `runTick`. `lat.md/finance-night.md` (lines 1–35) describes Night as a fixed, hash-order sequence of finance subsystems. `lat.md/invariants.md` (line 5) says invariants run on "every validated tick".

## Observed result (fixed-seed 365-day probe)

The seed-1 persona session advanced 1458 tool transitions to reach ticks 0→1460 (`finalClock: {yearIndex:1, day:1, phase:'morning', ticks:1460}`, `guardError: null`):

| Transition that advanced the clock | Calls | Hub calls |
|---|---:|---:|
| `end_phase` from morning | 364 | 364 |
| `end_phase` from afternoon | 365 | 365 |
| `end_phase` from evening (includes evening→night→morning cascade) | 365 | 1828 |
| `end_day` (reflection close) | 364 | 0 |
| **Total** | **1458** | **2560** |

The 1828 evening calls (≈5/night) come from Night finance subsystems that each call `applyEffects`, plus the night boundary validation. The `validateAlways: true` contrast produced 27 hub calls over 8 ticks (≈3/tick) versus the default night-only boundary setting.

## Interpretation

`src/farmbench/engine/tick.ts#runTick:58-61,94-96` defaults `options.validate` to `true`, but `src/farmbench/engine/facade.ts#endPhase:266-288` overrides it:

```ts
const validate = options.validate ?? (run.validateAlways === true || run.state.clock.phase === 'night');
```

For morning, afternoon, and evening transitions, `runTick` is invoked with `validate: false` (line 286). The apparent "hub runs every tick" behavior is supplied by a **single tick system**: `src/farmbench/engine/scheduler/index.ts#runScheduler:682` calls `assertStateInvariants(next)` unconditionally at the end of every scheduler pass. That is why each morning/afternoon transition shows exactly one hub call. `src/farmbench/engine/effects.ts#applyEffects:113` adds further calls inside Night finance.

Consequences:

- Night settlement **is** gated: `endPhase` validates the pre-tick state (line 270) and `runTick` validates the post-tick state (line 95), and each finance `applyEffects` revalidates.
- Interactive ticks are gated only because the standard system set contains the scheduler. `dispatcher.ts#createSession:360` accepts caller-supplied `systems`; a custom set without the scheduler removes the only per-tick hub call on non-Night phases. `lat.md/simulation.md#Tick ordering` presents the check as a property of `runTick`, not of one system.
- `end_day` reflection-close cascades add zero hub calls at the dispatcher level (their `endPhase` calls happen inside `advanceSleepDays`, still night-conditional).

## What works

- The canonical system order is enforced (`tick.ts#validateSystemOrder:122-140`, `assertSameSystemSet:105-119`), so a silently incomplete physics set fails loudly.
- Night phase has dense, repeated hub coverage — 1828 calls over 365 nights — so batched settlement mutations are checked.

## Fix

1. Make validation a boundary property: in `endPhase`, default `validate` to `true` (or have `src/farmbench/runner/phase-advance.ts#advanceSessionPhase:105` pass `{validate:true}`), and keep the night pre-check as an additional guard. If O(state) cost is a concern, cache by state identity between the pre- and post-tick checks instead of skipping phases.
2. Keep `src/farmbench/engine/scheduler/index.ts#runScheduler:682` and `applyEffects:113` as defense-in-depth, but do not document them as the tick gate.
3. Add a probe that builds a minimal system set without the scheduler and asserts a deliberately invalid state is still rejected on a morning tick after the change.

## Evidence citations

`lat.md/simulation.md#Tick ordering:13-17`; `lat.md/invariants.md:5`; `lat.md/finance-night.md:1-35`; `src/farmbench/engine/tick.ts#runTick:58-61,72-98`; `src/farmbench/engine/facade.ts#endPhase:232-289`; `src/farmbench/engine/scheduler/index.ts#runScheduler:682`; `src/farmbench/engine/effects.ts:113`; `src/farmbench/runner/phase-advance.ts#advanceSessionPhase:98-105`; seed-1 probe fields `season.phaseTicks`, `season.phaseHubCalls`, `season.hubCallsTotal: 2560`, `validateAlwaysContrast.hubDelta: 27`.
