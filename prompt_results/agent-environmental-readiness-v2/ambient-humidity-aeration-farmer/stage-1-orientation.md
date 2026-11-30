# Stage 1 — Orientation

Question: does the agent see grain moisture, ambient temperature, relative humidity and aeration state?

## Design intent

`lat.md/crops.md` and `lat.md/weather.md` define harvest moisture and daily air conditions; `lat.md/season-workflows.md` defines the post-harvest aeration workflow.

## What works (source-verified)

- `manage_storage status` publishes lot moisture and grade; `relativeHumidityForDay` (`weather.ts:416`) derives RH from seeded daily weather; the evening prompt cheat-sheet now warns the agent to check air state before aerating (`providers/prompt.ts:456`, resolved prior item).

## What is broken / missing for an AI agent

- No orientation blocker remains. The engine/registry split matters: the status tool uses weather-truthful air, but a direct `aerateGrainLot` caller can declare its own (finding 1).

## How to fix

Keep the status view; add a source attestation to `AerateGrainInput` so the engine path is as truthful as the tool path.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Functional: moisture, ambient temp and RH are observable; status gap is the aeration-provenance note only.
