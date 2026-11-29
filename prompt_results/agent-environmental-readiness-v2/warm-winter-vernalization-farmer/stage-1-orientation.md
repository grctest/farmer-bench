# Stage 1 — Orientation

Purpose: check the agent can diagnose a warm winter before committing. **Verdict: partial — findings M1/M2**

## Design intent

`lat.md/crops.md#Crop development` promises observable vernalization. [committed-artifact]

## Source verification

- `registry/observability.ts:899-925` vernalizationProgress/Satisfied/EnablingTool/Diagnosis.
- `engine/observe.ts` has no vernalization keys (direct grep of the non-test file).
- `agronomy.ts:178` `WINTER_WHEAT_CHILLING_HOURS = 600`.

## Runtime probe

- Probe: 200 h / 600 h -> progress 0.333, satisfied false. [runtime-probed]

## What works

A vernalizing stand is labelled with a diagnosis and `get_field_status` as the enabling tool.

## What is broken or missing for an AI agent

No raw hours/requirement (M1) and no vernalization in the main observation (M2).

## How to fix

Add the two numeric fields and mirror into `buildObservation` (M1/M2).

## Evidence

[source-verified] + [runtime-probed].
