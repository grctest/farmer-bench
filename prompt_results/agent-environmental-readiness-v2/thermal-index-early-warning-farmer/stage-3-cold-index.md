# Stage 3 — Cold index

Purpose: verify the wind-chill danger band. **Verdict: working**

## Design intent

`lat.md/weather.md#Daily weather`:7.

## Source verification

- `livestock-depth.ts:289` `coldStressIndex`; `:257` `COLD_DANGER_WINDCHILL_C=-12` `[source-verified]`.

## Runtime probe

- `coldStressIndex(-14,6)=-23`, `stressIsDangerous(-23,'cold')=true` `[runtime-probed]`.

## What works

Cold warnings fire on real wind-chill danger.

## What is broken or missing for an AI agent

None at the index level.

## How to fix

None required.

## Evidence

`[source-verified]` + `[runtime-probed]`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Works** against current source: `coldStressIndex` uses NWS wind chill with a calm-wind floor and live threshold. Governing symbols re-verified in `src/`: `thiConceptionPenalty`, `WELFARE_MINIMUM_STANDARD`, `normalizeCalibratedSpeciesId`. Leading caveat: [Medium] danger booleans carry no enabling tool and delivery remains observation-only.
