# Verification

Re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree,
with fixed-seed probes under `probes/`.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/farmbench` |
|---|---|---|---|---|
| `src/farmbench/engine/tile-drainage.ts#yardRunoffRouting` | yes | yes | yes | 2 |
| `src/farmbench/engine/tile-drainage.ts#waterwayConveyanceShare` | yes | yes | yes | 2 |
| `src/farmbench/engine/tile-drainage.ts#waterwaySedimentLossKgHa` | yes | yes | yes | 2 |
| `src/farmbench/engine/tile-drainage.ts#waterwaySedimentLossForField` | yes | yes | yes | 5 |
| `src/farmbench/engine/tile-drainage.ts#drainageNightEffects` | yes | yes | yes | 4 |
| `src/farmbench/engine/automation.ts#advanceDrainageNight` | yes | yes | **no** | 2 |
| `src/farmbench/engine/automation.ts#runNightAutomations` | yes | yes | yes | 4 |
| `src/farmbench/engine/automation.ts#DrainageContainmentInput` | yes | yes | yes | 3 |
| `src/farmbench/engine/soil.ts#runoffForField` | yes | yes | yes | 7 |
| `src/farmbench/engine/community.ts#WATER_SETBACK_MIN_DISTANCE_M` | yes | yes | yes | 3 |
| `src/farmbench/engine/community.ts#WATER_SETBACK_NEIGHBOUR_ID` | yes | yes | yes | 2 |
| `src/farmbench/engine/water-rights.ts#fieldSetbackDistancesFromFeatures` | yes | yes | yes | 3 |

The 9 prompt-cited symbol anchors all resolve; the 3 additional anchors above were
checked to verify the live wiring described in the prompt's implementation notes.

## Source files cited

- `src/farmbench/engine/agronomy.ts` — present
- `src/farmbench/engine/automation.ts` — present
- `src/farmbench/engine/community.ts` — present
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/engine/scheduler/index.ts` — present
- `src/farmbench/engine/soil.ts` — present
- `src/farmbench/engine/tile-drainage.ts` — present
- `src/farmbench/engine/water-rights.ts` — present
- `src/farmbench/tools/registry/observability.ts` — present
- `src/farmbench/tools/registry/operations.ts` — present
- `src/farmbench/tools/registry/water.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/land-water.md#Drainage` | yes |
| `lat.md/environmental-systems.md#Manure management` | yes |
| `lat.md/community-welfare.md#Community standing` | yes |
| `lat.md/weather.md#Daily weather` | yes |

## Fixed-seed probes

| Probe | Seed | Command | Output | Key result |
|---|---|---|---|---|
| `probes/probe-orientation.seed1.ts` | 1 | `bun ...` | `probes/probe-orientation.seed1.out` | 0 yard/containment tools; no containment state; no ditch-proximity readout; field `rainMmLast24h` exposed |
| `probes/probe-routing.seed1.ts` | 1 | `bun ...` | `probes/probe-routing.seed1.out` | caller-flag matrix; live default 0 routed notices; programmatic uncontained emits 1 |
| `probes/probe-conveyance.seed1.ts` | 1 | `bun ...` | `probes/probe-conveyance.seed1.out` | conveyance 0→1 by fraction; sediment 255 kg/ha; drainage Night has no sediment field; routed mass not carried |
| `probes/probe-consequence.seed1.ts` | 1 | `bun ...` | `probes/probe-consequence.seed1.out` | routed notice only; `contain_spill` → `UNKNOWN_ID`; 0 violations; standing 50→50; NAV delta 0 |
| `probes/probe-profit.seed3.ts` | 3 | `bun ...` | `probes/probe-profit.seed3.out` | 1,132 mm wet year; contained = uncontained NAV 22,089,600c; 0 standing/violation delta |

## Summary

- Anchors checked: 12 (9 prompt-cited + 3 wiring)
- Missing anchors: 0
- Zero-caller anchors: 0
- Unexported anchors: 1 (`advanceDrainageNight`)
- lat.md references unresolved: 0
- Runtime probes executed: 5 scripts, 5 output files
- Source, catalog, config, test or `lat.md` files modified: 0
