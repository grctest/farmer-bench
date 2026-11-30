# Stage 4 — Event registration (panel-damage farmer)

Verdict: **Partial** — storm/flood damage is canonical; fire damage is not (`F-03`).

## What works

- **[S]** `events.ts:818-825` registers `STORM_DAMAGE_EVENT_IDS` (storm, derecho, hail, blizzard, winter_storm, wind) through `applyStructureWeatherDamage`, stamping `cause`, `stormDamagePct` and resale basis canonically (`infrastructure-assets.ts:1042-1055`).
- **[S]** Flood exposure (`infrastructure-assets.ts:1436-1463`) also uses `applyStructureConditionWrite`, so structure damage is observable and NAV-relevant.

## What is broken / missing for an AI agent

- **[S]** `F-03`: the fire branch accumulates damage at `events.ts:660-669` (25 per fire) and writes a raw spread at `:711-715`, skipping `applyStructureConditionWrite`. `scoring.ts#structureWriteDownCents:285-298` then has no stamped full-condition basis for burnt structures.
- **[S]** `F-04`: fire severity is a fixed literal rather than an `INCIDENT_PLAYBOOKS`/`CALIBRATED_EXTREMES` band.

## Fix

Replace the fire spread with `applyStructureConditionWrite` and add an invariant requiring a stamped resale basis whenever `condition < 100`.

## Evidence

[S] `src/farmbench/engine/events.ts:660-669,711-715,818-825`, `src/farmbench/engine/infrastructure-assets.ts:1042-1055,1436-1463`, `src/farmbench/engine/machinery.ts:433-445`, `src/farmbench/engine/scoring.ts:285-298`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Partial (`F-03`)** against current source: stage 'Event registration'. Governing symbols re-verified in `src/`: `COLD_STORE_FLOOD_DAMAGE_FACTOR`, `COLD_STORE_FLOOD_PROTECTION_FACTOR`, `fieldInfrastructureServiceFactor`. Leading caveat: [High] the hail swath reaches crops but not panels, and fire damage still bypasses the canonical resale write.
