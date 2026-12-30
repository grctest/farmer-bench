# Night tick boundary

## Scope

Does the multi-phase Night settlement drive a hub check after its batched mutations?

## What works

- **Night-close is a full-hub boundary.** `src/farmbench/engine/facade.ts#endPhase` (lines 335-349) resolves `validate = options.validate ?? (run.validateAlways === true || run.state.clock.phase === 'night')`, pre-checks the hub on Night (line 337), then calls `runTick(..., { validate })`.
- **`runTick` always runs the cheap summary tier and runs the full hub when asked.** `src/farmbench/engine/tick.ts#runTick` calls `assertSummaryInvariants(current)` after the system loop (line 109) and `assertStateInvariants(current)` when `options.validate` is true (line 122). The summary tier covers `schemaVersion`, ledger-cash equality, safe-integer cash and non-negative safe-integer clock/debt/line counters.
- **The system set is sealed.** `assertSameSystemSet` and `validateSystemOrder` (`tick.ts`) reject missing, extra or out-of-order systems, so a Night pass cannot silently omit a delegated system (`lat.md/simulation.md#Tick ordering`).
- **Seed-1 probe (P3):** a clean `morning->afternoon->evening->night->morning` walk reached day 2 with a changed state hash at every transition; deep field-chemistry corruption thrown at Night (and at Morning) threw `"weed seedbank on F-001 is out of bounds"`.
- **Scheduler supplies a per-tick hub check.** The standard set always includes `scheduler` (`engine/systems.ts:209-231`); its commit path calls `assertStateInvariants(next)` at `engine/scheduler/index.ts:1601` before returning. P3b shows `runTick` with `validate:false` and the standard systems still throws on a deep violation.

## What is broken or missing for an AI agent

- **`runTick`'s own hub gate is night-only by default (F2).** The docs state this (`lat.md/simulation.md#Tick ordering`; `facade.ts:297`), but it means the hub is not literally part of every tick from the tick engine's perspective: `runTick(..., {validate:false})` with no systems passes a deep violation (P3b).
- **Post-scheduler systems are only summary-checked until Night.** In `standardSystemNames` the order is `climate, events?, scheduler, agronomy, livestock?, apiary?, aquaculture, machinery, labor, markets, supplyShocks?, competitors?, finance`. Mutations made by `agronomy`, `machinery`, `labor`, `markets`, `finance` etc. are not hub-validated until the end-of-tick summary or the Night close. A domain-system bug in those slots can propagate through a day.
- **`FARMBENCH_VALIDATE=always` is not wired to benchmark runs (F5).** `settings.ts:212` reads the env var and the Elysia game session manager passes it (`_elysia/app/src/sessions/manager.ts:1816,1989`), but `src/farmbench/cli/commands/run.ts`, `season/attempt.ts` and `runner/scripted.ts` do not pass `validateAlways`. An operator cannot opt a benchmark attempt into every-tick validation through the environment.
- **Tick failures are exceptions, not tool envelopes.** If a system throws a hub error during `end_phase`, the exception escapes `invokeTool` and is caught at the attempt layer (`season/attempt.ts:802-838`, rethrown as `AttemptHarnessFailure`). This is fail-fast and observable, but the agent does not receive a structured tool rejection for that phase.

## Fix

- Thread `validateAlways` from `loadSettings` into `createRun` in the CLI/season paths, or add a dedicated `FARMBENCH_VALIDATE=always` check in `facade.endPhase` so the knob works everywhere.
- Optionally call `assertStateInvariants` after each `TickSystem.run` when validation is requested (`tick.ts` loop), at least in debug/CI, to close the post-scheduler window.
- Keep the Night-close gate; add a comment/guard test asserting `endPhase`'s night cadence.

## Status

- Evidence: `source-verified`, `runtime-probed` (P3, P3b), `lat.md/simulation.md#Tick ordering`.
- Outcome: **pass at Night close and via scheduler; by-design partial between systems (F2, F5)**.
