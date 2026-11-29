# Stage 3 — Flight gating

Purpose: check min/max/optimal bands plus rain and wind suppression. **Verdict: mostly works**

## Design intent

`lat.md/weather.md#Work windows`:49.

## Source verification

- `apiary-quality.ts:24-37` bands; `:358-408` `forageIndex` `[source-verified]`.
- `bees.ts:613-637` `forageWeatherFactor` `[source-verified]`.

## Runtime probe

- `forageIndex`: optimal=1, driving rain=0, cold 5 C=0.14 `[runtime-probed]`.
- `forageWeatherFactor`: optimal=0.813, heavy rain=0.203, cold/windy=0.133 `[runtime-probed]`.

## What works

Bad weather suppresses nectar; days are genuinely distinguished.

## What is broken or missing for an AI agent

Floors are non-zero rather than a total outage (F3).

## How to fix

See F3 (wording only).

## Evidence

`[source-verified]` + `[runtime-probed]`.
