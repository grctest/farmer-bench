# Stage 6 — Fidelity split

**Lens audit stage** of the zone-observability-farmer operational loop. Verdict: PASS — empty in standard, populated in realism; standard observations unchanged..

## What works
- `engine/realism/zone-observation.ts` is surface-only: `buildZoneAlerts` iterates `zoneProgress`, field `zones`, herd `cohorts` and `individuals`, all absent from the standard opening.
- Runtime probe: standard `--seed 1` had `zoneAlerts = 0`, `zoneBriefingAlerts = 0`, and no zone-named keys in `Observation`.
- `lat.md/spatial-realism.md#Field zones` and `lat.md/engine-support.md#Zones and spatial readers` document zones as realism-only and additive.

## What is broken / missing for an AI agent
- No defect found at this stage against the current source.

## How to fix
- No change required; preserve the current behavior.

## Evidence
- source-verified: `engine/realism/zone-observation.ts` module contract (1–8) and `engine/zone-observability.ts` (1–7).
- runtime-probed: standard run zone slices empty; realism run with a stressed zone produced the alert.
- committed-artifact: `lat.md/spatial-realism.md#Field zones`.

## Stage verdict
PASS — empty in standard, populated in realism; standard observations unchanged.
