# Stage 1 — Orientation

Purpose: check the agent can see the climate state before committing. **Verdict: mostly working, observability gaps L4/L5**

## Design intent

`lat.md/crops.md#Greenhouse climate and IPM` and `lat.md/tool-catalog.md#Crop and animal expansion` promise a readable climate seam. [committed-artifact]

## Source verification

- `tools/registry/greenhouse.ts:186-233` status returns mode, setpointC, humidityPct, targetHumidityPct, degreeHours, stickyCount, beneficialReleases, fault and nextTool.
- `greenhouse.ts:206-213` publishes only `greenhouseDiseaseFactorForDay`.
- `greenhouse-climate.ts:34` `GREENHOUSE_FAULT_CHANCE_PER_NIGHT` is not in the status payload.

## What works

All core fields and `nextTool` are present; full fault/pest/humidity alerts are available in observation via `observe-views.ts:2684`.

## What is broken or missing for an AI agent

Status omits `greenhouseSettlementDiseaseFactor`, fault odds and the `build_structure` prerequisite; alert objects lose their message/severity. Findings L4/L5.

## How to fix

Add settlement factor, fault risk and prerequisite fields; return full alert objects (L4/L5).

## Evidence

[source-verified] + [committed-artifact].

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Functional: mode/humidity/fault/energy rate are exposed, but status factors and fault risk are incomplete (Low). Open lens-level caveats: Low Status understates settlement disease risk and drops alert detail; Low Structure prerequisite and fault risk opaque to the agent (see findings-and-fixes.md).
