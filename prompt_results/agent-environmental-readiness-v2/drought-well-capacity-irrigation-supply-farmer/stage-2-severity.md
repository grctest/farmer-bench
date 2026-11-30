# Stage 2 — Severity

Purpose: check drought cannot be forged by an agent argument. **Verdict: working**

## Design intent

`lat.md/weather.md#Climate regimes`. [committed-artifact]

## Source verification

- `water-rights.ts:294-303` `isEventActive(state.events,'drought',clock.ticks)` + `eventSeverityMagnitude`.
- `catalog/water.ts:63-79` applies severity to source availability.

## Runtime probe

- No events -> severity 0; well availability 1 - severity*0.25. [runtime-probed]

## What works

There is no tool argument for severity; it is derived once from state and reused.

## What is broken or missing for an AI agent

No gap at this stage.

## How to fix

None.

## Evidence

[source-verified] + [runtime-probed].

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Functional: droughtSeverityForState derives from active event state, not a caller label.
