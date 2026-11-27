# 1. Tool exposure — get_observation is registered and routed

**Verdict: PASS (source-verified)**

## Evidence

- `src/farmbench/tools/registry/observe.ts:297-324` — `get_observation` at order 0, phase `*`.
- `src/farmbench/tools/registry-types.ts:127-129` — `get_` prefix makes it read-only.
- `src/farmbench/runner/dispatcher.ts:881-886` — `invokeToolInternal` resolves `mode` through `observationModeFromArgs` (`dispatcher-transcript.ts:49-55`).
- Live caller chain for delta: `get_observation` → `invokeToolInternal` → `observationWithSessionContext` → `observationDelta`.

## What works

- Tool is exposed in every phase, including Night, and is reachable through the public dispatcher.

## What is broken or missing for an AI agent

- Tool description does not advertise the `mode:"delta"` argument, so an agent must infer it.

## Fix

- Document `mode` in the `get_observation` description and tool schema.

