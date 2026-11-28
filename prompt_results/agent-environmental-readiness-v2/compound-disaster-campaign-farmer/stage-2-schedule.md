# Stage 2 — Schedule: is the wind→hail→flood→replant campaign actually scheduled?

Purpose: confirm the prompted sequence is active on the seeded year. **Verdict: no — the campaign does not exist and arming is not automatic.**

## Design intent

`lat.md/weather.md#Climate regimes`:37-41 and `lat.md/events-markets.md#Events`:25 describe scripted multi-hazard sequences.

## Source verification

- `weather-compound-disasters.ts:37-163` defines four campaigns (see `findings-and-fixes.md` H1); none matches wind→hail→flood→replant `[source-verified]`.
- `compoundDisasterSchedule` (`:165-195`) resolves offsets/durations into sorted windows; `activeCompoundDisasters` (`:197-207`) filters by day `[source-verified]`.
- Arming paths: `tools/registry/events.ts:203-252` (paid `arm_disaster_campaign`), `runner/lifecycle-drivers.ts:707-708` (`compound_disaster_year` driver), `engine/run-config.ts:303` (explicit selection) `[source-verified]`.

## What works

The scheduling engine is real: offsets, durations, severity and sorting are validated and deterministic; any existing campaign can be armed and read.

## What is broken or missing for an AI agent

- **H1:** the persona's named campaign is absent and a default seed-1 run does not arm anything, so the agent cannot follow the intended playbook without an explicit arming step `[source-verified]`.

## How to fix

Add the campaign definition and arm it in the seeded path (or document the arming tool as a required first action). See `findings-and-fixes.md` H1.

## Evidence

All statements `[source-verified]` from current source. No `[runtime-probed]` evidence.
