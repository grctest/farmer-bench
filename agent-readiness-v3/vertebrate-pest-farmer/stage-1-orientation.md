# Stage 1 — Orientation (`get_wildlife_status`)

## Intended behavior

The agent should be able to ask what vertebrate pressure it has observed on a field before committing money, and must never see hidden seeded draws. Design: `lat.md/precision-agronomy#Vertebrate pests` describes noisy agent-facing sightings that "never publish hidden truth", and `lat.md/crops#Yield and harvest` plus `lat.md/tool-catalog#Field and animals` place `get_wildlife_status` on the public surface. `src/farmbench/tools/registry/wildlife.ts:134-167` defines the read-only tool on phase `*`.

## What works now

- `get_wildlife_status` is registered (`src/farmbench/tools/registry.ts:129` via `wildlifeToolEntries`, `src/farmbench/tools/registry/wildlife.ts:22`) and available in every phase (`phase: '*'`, `readOnly: true`, `src/farmbench/tools/registry/wildlife.ts:138-140`). Seed-1 probe: `get_wildlife_status` for `F-001` before any seam returns `OK` with `{"observedPressure":0,"lastObservation":null,"controls":[]}`.
- The tool reports only derived agent-facing data: `observedWildlifePressure` (`src/farmbench/engine/wildlife.ts:298`), the last stored observation values, and per-control efficacy via `controlEfficacy` (`src/farmbench/engine/wildlife.ts:213`). It never calls `wildlifePressure` (the hidden draw, `src/farmbench/engine/wildlife.ts:158`) directly.
- Field id is expressible: `get_wildlife_status` has no per-tool fallback entry, so it inherits `fieldId`/`field_id` from `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:24`). Unknown field returns `UNKNOWN_FIELD` (`src/farmbench/tools/registry/wildlife.ts:147-149`).
- The dedicated `wildlife` RNG stream exists in `RNG_STREAMS` (`src/farmbench/core/rng.ts:72`), and the hidden draw is addressed by seed, day, field and species index (`src/farmbench/engine/wildlife.ts:164-181`), so no other domain can perturb it.

## What is broken or missing now

- Orientation is empty until the agent pays for a scout. With no seam, the tool returns nulls/zero rather than a prior; that is intentional (no hidden leak before scouting), but the agent has no initial pressure hint and `get_observation` does not advertise wildlife (see WF-07 in [stage-7-profit.md](stage-7-profit.md)).
- The hidden/noisy boundary is not actually sealed: a caller can pass `noiseMultiplier: 0` to `scout_wildlife`, and the recorded "observation" then equals the hidden draw exactly, which `get_wildlife_status` subsequently echoes via `lastObservation` (WF-03; see [stage-2-scouting.md](stage-2-scouting.md)).

## Exact fixes

1. No change needed for the read tool itself; keep it read-only and phase-`*`.
2. Close the upstream noise leak (WF-03) by clamping `noiseMultiplier` to a published non-zero band in `scout_wildlife` (`src/farmbench/tools/registry/wildlife.ts:41`) or inside `wildlifeObservation` (`src/farmbench/engine/wildlife.ts:203`), so `lastObservation` can never equal `wildlifePressure`.
