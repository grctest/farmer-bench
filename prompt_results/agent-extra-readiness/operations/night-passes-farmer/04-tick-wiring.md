# Stage 4 — Tick wiring

## Question

Does `runTick` invoke the night runner at the correct phase boundary, in the canonical system set?

## Intended contract (docs)

`lat.md/simulation.md#Tick ordering` (lines 13–17): `CANONICAL_SYSTEM_ORDER` fixes the order, `runTick` advances the clock, runs every `TickSystem` in order, then checks invariants; callers assemble systems via `createStandardSystems` and assert completeness with `standardSystemNames`. `lat.md/simulation.md#Phase clock` (lines 7–11): Night is non-interactive with zero rounds; the dispatcher rejects mutations at Night but keeps reads, previews and phase advance callable. `lat.md/architecture.md#Run lifecycle` (line 19): `endPhase` runs `runTick` and caches a snapshot.

## What works

- `src/farmbench/engine/tick.ts#runTick:72-98` advances the clock first (`:87-90`), runs systems in validated order (`:91-93`), then calls `assertStateInvariants` (`:94-96`). `validateSystemOrder`/`assertSameSystemSet` (`:105-141`) reject divergence. `--seed 1` P3 probe confirms the exact `CANONICAL_SYSTEM_ORDER`: `clock, climate, events, scheduler(3), agronomy, livestock, apiary, aquaculture, machinery, labor, markets, supplyShocks, competitors, finance(13), scoring, observation`.
- `runNightAutomations` is wired at the correct phase boundary through the scheduler system: `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem.run:989-996` calls it only when `completedClock.phase === 'night'`, passing `context.seed`. The `--seed 1` P3 phase trace shows no `AUTOMATION_EXECUTED` notices on the morning→afternoon, afternoon→evening, or evening→night ticks, and exactly the rule set on the night→morning tick.
- The system set is complete on every production path: `src/farmbench/engine/systems.ts#standardSystemNames:124-142` and `#createStandardSystems:145-161` always include `scheduler`; `src/farmbench/engine/facade.ts:255-288` and `src/farmbench/runner/dispatcher.ts:414` both assemble through it. Night ticks validate unconditionally (`facade.ts:266-268`).
- The Evening→Night→Morning cascade preserves the boundary: `src/farmbench/runner/phase-advance.ts#advanceInteractivePhase:210-246` commits a night tick via `advanceSessionPhase` and then flows to morning. `--seed 1` P3 probe: 3 × `end_phase` produced a night notice and `finalClock {day:2,phase:"morning",ticks:4}`; `advance_one_day` × 365 produced `ticks:1460` with no failures.

## What is broken or missing for an AI agent

- **`runTick` never names the night runner.** The only phase predicate lives in a downstream system (`scheduler/index.ts:990`), and `runNightAutomations` itself has none (see [03-night-runner.md](03-night-runner.md)). The wiring is correct today but is implicit rather than enforced by the tick choke point the docs call canonical.
- **Night passes are spread across systems, so "order" is not one list.** Infrastructure, succession and power advance inside `runNightAutomations` (`automation.ts:66-69`, `:281`); work-order carry-over and `runScheduler` run later in the same scheduler system (`:1014-1146`); `runNightDomainPasses` runs in the labor system (`labor-system.ts:537,598,943`); 23+ finance settlement passes run in the finance system (`finance-system.ts:98-123`). An agent cannot retrieve a single ordered nightly schedule — the only observable ordering is the notice stream.

## Fix

1. Make the phase contract explicit at the boundary: pass a `phase` into `runNightAutomations` and have it refuse non-night clocks, with `runTick` (or `createSchedulerSystem`) asserting the same predicate.
2. Publish an ordered night-pass manifest (a constant listing rule runner → carry-over → domain passes → finance settlement) in the observation or a read-only tool, so "what fires when" is discoverable rather than source archaeology.

## Evidence citations

`--seed 1` P3 `tickTrace.canonicalSystemOrder`, `tickTrace.schedulerIndex`, `tickTrace.financeIndex`, `tickTrace.phases`, `yearEvidence.finalClock`; `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER:18`, `#runTick:72`; `src/farmbench/engine/scheduler/index.ts:989-996`; `src/farmbench/engine/systems.ts#standardSystemNames:124`; `src/farmbench/engine/facade.ts:255-288`; `src/farmbench/runner/phase-advance.ts#advanceInteractivePhase:210`.
