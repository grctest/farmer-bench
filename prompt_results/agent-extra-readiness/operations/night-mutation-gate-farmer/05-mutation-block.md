# 5. Mutation block with a clear code

**Verdict: PASS (runtime-probed).**

## Contract / docs

`lat.md/simulation.md#Phase clock` — mutations during Night are rejected with `PHASE_NOT_ALLOWED` and a `lockedUntilPhase`-style reason.

## Evidence

- **source-verified** — `src/farmbench/runner/dispatcher.ts:1075-1086` returns `rejectedToolEnvelope(session,'PHASE_NOT_ALLOWED', {tool, phase, reason:'night is non-interactive; commit actions before end_phase'}, ...)`.
- **runtime-probed** — with `clock.phase='night'`, `invokeTool(session,'pause_work_order',{id:'WO-999'})` → code `PHASE_NOT_ALLOWED`, reason `night is non-interactive; commit actions before end_phase`.

## What works

Ordinary mutations are refused at the dispatcher with a stable, agent-visible code and reason before any handler runs.

## What is broken / missing

No mutation-block defect for plain calls. The dry-run variant is incorrectly blocked (stage 3).

## Fix

None for this stage.
