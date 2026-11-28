# 2. Read survival during Night

**Verdict: PASS (runtime-probed).**

## Contract / docs

`lat.md/simulation.md#Phase clock` — read-only reads remain callable during Night; `lat.md/runner-internals.md#Guards, limits, and validation` — terminated runs still allow `get_*` reads so audits keep working.

## Evidence

- **source-verified** — `src/farmbench/runner/dispatcher.ts:1019` computes `rejectionRead = isReadOnlyTool(tool)`; the gate at 1068-1074 excludes read-only tools from `PHASE_NOT_ALLOWED`.
- **runtime-probed** — with `clock.phase='night'`, `invokeTool(session,'get_observation',{})` → code `OK`.

## What works

Reads survive the gate unchanged, including during forced Night sessions.

## What is broken / missing

No read-survival defect.

## Fix

None for this stage.
