# Stage 1 — Orientation

Purpose: check the agent sees the indices at all. **Verdict: working**

## Design intent

`lat.md/weather.md#Daily weather`:7; `lat.md/livestock-systems.md#Welfare and husbandry`:37.

## Source verification

- `observe-views.ts:1881-1900` computes `thi`/`windChillC` `[source-verified]`.
- `observe.ts:952-953` declares index fields `[source-verified]`.

## Runtime probe

- `heatStressIndex(32,50)=81`; `coldStressIndex(-14,6)=-23` `[runtime-probed]`.

## What works

Indices are live and seeded from daily weather.

## What is broken or missing for an AI agent

No dedicated read tool beyond observation (F4).

## How to fix

See F4.

## Evidence

`[source-verified]` + `[runtime-probed]`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Works** against current source: Daily weather, THI and wind-chill are computed and published to observation. Governing symbols re-verified in `src/`: `thiConceptionPenalty`, `WELFARE_MINIMUM_STANDARD`, `normalizeCalibratedSpeciesId`. Leading caveat: [Medium] danger booleans carry no enabling tool and delivery remains observation-only.
