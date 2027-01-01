# Stage 09 — Scripted farm path

## What the docs promise

`runScriptedFarmYears` / `runScriptedFarmYear` apply the dry-and-deliver precondition and enforce the same guards as the dispatcher (`invokeDirectTool` parity). `ScriptedRunOptions` carries difficulty, ruleset, spatial, livestock-detail, `transformState` and observability overrides.

## What the code does

- `src/farmbench/runner/scripted.ts#runScriptedFarmYears` rejects non-positive/non-integer year counts, defaults to the `dispatcher` execution path, creates a session via `createRun`, and runs `runScriptedFarmYearDays`.
- `src/farmbench/runner/scripted.ts#runScriptedFarmYear` delegates to `runScriptedFarmYears(seed, 1)`.
- `src/farmbench/runner/scripted-day-loop.ts:535-608` dries wet harvest lots with `manage_storage` `dry_batch` before `sell_spot` with `scheduleHaul: true`.
- `src/farmbench/runner/scripted.ts#invokeDirectTool` calls `invokeToolCore(session, name, args, undefined, true)` — the same core used by `invokeTool` — then projects observations. Direct mode omits envelopes/transcripts/call IDs but keeps the guard order, schema validation and error classification.
- `src/farmbench/runner/scripted.ts#createScriptedFarmSession` builds the session with `createSession` and applies `transformState`, observability and perturbation overrides.

## Verdict

**Broken on a fixed-seed run.** The dry-and-deliver precondition and direct/dispatcher guard parity are present in code, but a fixed-seed `survivalist` execution (`seed='1'`, 365 days, default dispatcher path) terminated with:

```
error: scripted planting failed: FROST_RISK
    at runScriptedDay (src/farmbench/runner/scripted-day-loop.ts:443:21)
```

The planting error handler at `scripted-day-loop.ts:438-443` tolerates `COLD_SEEDBED_ZERO_YIELD`, `SMOKE_RESTRICTED` and `LIGHTNING_WINDOW` but not `FROST_RISK`, so a frost refusal aborts the whole year. The reference artifact (`docs/reference/scripted-year-baseline.json`) reports completed seed-1/2/3 runs for the all-fields scripted path, so either the survivalist selection differs or the planting guard is incomplete.

## Fix

Tolerate `FROST_RISK` as a skipped planting day in `src/farmbench/runner/scripted-day-loop.ts:438-443` (matching the harvest path) or skip the planting attempt when the weather window is closed. Then add a fixed-seed smoke test for `runScriptedFarmYear('1')` and `runLifecycleDriver('survivalist','1',365)` so this failure is caught before a multi-minute run. Also add a direct-vs-dispatcher guard parity test.
