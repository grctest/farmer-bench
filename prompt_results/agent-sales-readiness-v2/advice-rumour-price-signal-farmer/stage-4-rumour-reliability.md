# Stage 4 — Rumour reliability

WORKS as observation, BROKEN as sale input..

## What works

- `RUMOUR_RELIABILITY` publishes bands 0.35–0.75 across seven tags (`info-network.ts:166-183`); `seededBriefingRumours` draws on the `advice` stream keyed by year/day/tag and returns one item per tag (`info-network.ts:254-268`).
- `get_observation` attaches those rumours with the live seed (`tools/registry/observe.ts:305-323`).

## What is broken or missing for an AI agent

- `RumourItem.stateChange` is always `false` and `rumours` count on the info-network seam is bookkeeping only; no pricing or reservation path reads a rumour.
- Probe confidence varies with the draw (price 0.38, elevator_queue 0.03) rather than tracking the published 0.45 band closely, so the band is not a calibrated hit rate.

## How to fix

- Either document rumours as pure colour, or add a bounded rumour signal with a freshness window and a versioned reliability calibration.

## Evidence

- Source-verified: `info-network.ts:166-183,185-199,239-268`; `tools/registry/observe.ts:305-323`.
- Runtime-probed: seed 1 day 1 produced 7 rumours; price tag confidence 0.38, weather_claim 0.02, all `stateChange:false`.

Lens: Noisy advice and rumours with published accuracy, bias and lag should improve sale timing.

Persona: Seed-1 agent reading published advice accuracy/bias/lag and seeded briefing rumours, then timing a sale on the signal.
