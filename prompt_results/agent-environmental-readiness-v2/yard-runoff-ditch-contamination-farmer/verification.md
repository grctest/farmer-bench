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

## Implementation verification (2026-12-30)

Targeted commands only, per operator speed directive (no full suite, no golden
regeneration, no repo-wide type/catalog checks):

| Command | Result |
|---|---|
| `bun test tests/unit/yard-runoff-ditch-contamination.test.ts` | 3 pass, 0 fail — orientation readout, wet uncontained routing + violation/complaint/NAV/sediment, dry no-route, contained no-route, `contain_spill` unrelated id `NOT_FOUND` |
| `bun test tests/unit/engine/manure-water-setbacks.test.ts -t "yard runoff"` | 1 pass, 0 fail |
| `bun test tests/unit/w3-land-water.test.ts -t "night effects"` | 1 pass, 0 fail |
| `bunx biome check` on all touched source/test files | clean for touched code (1 pre-existing `noShadow` warning in `automation.ts:949`) |

Observed live-path evidence from the targeted test:
- Seed 1 night 151: `YARD_RUNOFF_TO_DITCH` notice emitted with
  `enablingTool: 'set_yard_containment'`, one `yard_runoff` violation, a
  `COMPLAINT_RUNOFF` complaint record, `lastContaminationRisk > 0`,
  `lastSedimentLossKgHa > 0`, and NAV decreased.
- `set_yard_containment({ contained: true })` returned `OK`, charged the
  containment install cost, and a subsequent wet night emitted 0 yard-runoff
  notices and 0 violations.
- `contain_spill` with an unrelated id returns `NOT_FOUND` (`UNKNOWN_ID`),
  confirming the remapped enabling tool is required.

Not run (intentional): full test suite, golden/`golden:update`, repo-wide
types/catalog/api checks. Canonical golden changes from the new default
uncontained yard state are therefore not regenerated.
