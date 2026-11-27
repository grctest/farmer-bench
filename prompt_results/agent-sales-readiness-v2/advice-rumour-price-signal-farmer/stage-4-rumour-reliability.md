# Stage 4 — Rumour reliability

Seeded rumours must carry the published reliability bands and reach the agent on a live path. Current source satisfies both: `RUMOUR_RELIABILITY` is applied in the rumour builder and `seededBriefingRumours` is emitted by `get_observation`. The weakness is narrow tool-only exposure — the generic observation never includes rumours.

## What works

- `RUMOUR_RELIABILITY` publishes per-tag bands (price 0.45, local_yield 0.6, elevator_queue 0.7, contractor_availability 0.65, land_equipment_sale 0.75, programme_deadline 0.5, weather_claim 0.35) and `rumourReliability` looks them up (`src/farmbench/engine/info-network.ts:161-178`); the rumour builder scales the band into the reported item (`:172-178` region).
- `seededBriefingRumours` emits one item per `BRIEFING_RUMOUR_TAGS` using the `advice` RNG stream keyed by crop year, day and tag (`info-network.ts:236-263`), so draws are deterministic and seed-addressable. [[lat.md/simulation#Determinism]]
- `get_observation` calls it with the session seed and adds the result to the tool response (`src/farmbench/tools/registry/observe.ts:264-280`).
- Rumours are explicitly observations, never state changes (`info-network.ts:244-248`), consistent with the module's honesty contract.

## What is broken or missing for an AI agent

- `seededBriefingRumours` has exactly one production caller (`observe.ts:275`). `buildObservation` (`src/farmbench/engine/observe.ts:1179`), `cachedObservation` and `buildBriefing` never inject rumours, so exposure depends on the agent explicitly calling `get_observation` early enough and often enough.
- `get_observation` is filtered out during reflection, so a reflecting agent cannot re-read the briefing through the generic observation channel.
- Reliability bands are uncalibrated (Stage 2); the agent is asked to weight a `price` rumour at 0.45 with no evidence that its realized truth rate matches. [[lat.md/validity#Calibration and performance]}

## How to fix

Add an optional `rumours` field to `Observation`, populate it inside `buildObservation` with the same `seededBriefingRumours` call, and remove the tool-only injection to avoid duplication; calibrate per-tag truth rates on fixed seeds.

## Evidence

- `src/farmbench/engine/info-network.ts:161-178,236-263`; `src/farmbench/tools/registry/observe.ts:264-280`; `src/farmbench/engine/observe.ts:1179`.
- Retry-verified identifier scan: only one production caller of `seededBriefingRumours` in `src/`.
- Probe unavailable; source-verified.
