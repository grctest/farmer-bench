# Stage 2 — Wet-window decision

Purpose: check driving wet ground is a decision with a cost. **Verdict: working**

## Design intent

`lat.md/weather.md#Daily weather` and `lat.md/crops.md#Soil`. [committed-artifact]

## Source verification

- `work-windows.ts:123-200` `assessWorkWindow(state, trafficable)` closes harvest/outdoor and names `install_tile`.
- `registry/field-work.ts:157-160` uses `trafficOverride || field.trafficable` and calls `workWindowGate`.
- `agronomy.ts:943` recomputes `trafficable` from soil/tile state at Night.

## What works

A wet field refuses a heavy pass by default; forcing it is inspectable and costs extra mud wear/fuel.

## What is broken or missing for an AI agent

Forced wet passes still use the dry-branch uplift (M1).

## How to fix

Feed live WFPS to the writer (M1).

## Evidence

[source-verified].

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Functional: workWindowOperationForOrder (:229) gates heavy passes.
