# Stage 2 — Heat index

Purpose: verify the heat danger band from tMax. **Verdict: working**

## Design intent

`lat.md/weather.md#Daily weather`:7.

## Source verification

- `livestock-depth.ts:267` `heatStressIndex`; `:275` `heatStressThresholdForHumidity`; `:280` `heatStressDanger` `[source-verified]`.

## Runtime probe

- `heatStressDanger(32,50)=true` `[runtime-probed]`.

## What works

Warning aligns with the live >=32 C health band.

## What is broken or missing for an AI agent

None; the two-definition payload issue is resolved.

## How to fix

None required.

## Evidence

`[source-verified]` + `[runtime-probed]`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Works** against current source: `heatStressIndex` and `heatStressDanger` are live and calibrated to the health band. Governing symbols re-verified in `src/`: `thiConceptionPenalty`, `WELFARE_MINIMUM_STANDARD`, `normalizeCalibratedSpeciesId`. Leading caveat: [Medium] danger booleans carry no enabling tool and delivery remains observation-only.
