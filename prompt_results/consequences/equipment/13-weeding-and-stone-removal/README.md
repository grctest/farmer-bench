# Consequence audit - weeding and stone removal

Source-first audit of skipped, delayed, mistimed or poorly executed stone
picking and mechanical/inter-row weeding.

## Scope

- `stone_picker` - `stone_pick`, 75 hp, 2.4 m, 3 ac/h, 1,500,000c / 787,500c
  used / 33,750c lease, 0-day lead. Not opening.
- `mechanical_weeder` - `weed`, 75 hp, 6.1 m, 900,000c / 472,500c / 20,250c.
  Not opening.
- `row_hoe` - `weed`, 75 hp, 6.1 m, 400,000c / 210,000c / 9,000c. Not opening.
- Coupling: `utility_tractor_75` (opening), field `F-001` stone load and weed
  seedbank, harvesters, buyers.

## Run identity

| Field | Value |
|---|---|
| Seed | `1`; repeats `2`, `3` specified, not executed |
| Ruleset | `standard` declared; resolves `realism_v1` |
| Opening scenario | canonical `standard` |
| Observability | `full` |
| Livestock detail | `herd` declared; `individual` resolved |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days; 730 for multi-season seedbank |

## Evidence classes

source-verified (all), committed-artifact (reference baseline), runtime-probed
(none), historical (none).

## Overall verdict

**Partially functional.**

- Technical support: strong. Stone load is a persisted 0..3 field property with bruise
  dockage/damage probability by crop sensitivity; weed seedbank persists 0..1 with
  stage, return and resistance; passes resolve timing and tool decisions; the
  pass adds compaction on wet/frozen ground and tramples young stands; fouling
  refuses until paid cleanout.
- The material gap is that these implements have no applicable calibration kind.

## Top findings

1. **Medium** - `machinery-logistics.ts#calibrationKindsForMachine` maps by
   catalog kind and has no entry for `stone_picker` or `weeder`, so neither
   depth/tine calibration exists as an action nor `cultivator_depth` overdue
   debits apply to them. The prompt's "calibrate depth/tine" upkeep is
   unreachable for all three scoped implements.
2. **Medium** - all three implements are non-opening; each needs a purchase plus
   a compatible 75 hp tractor before the weed/stone chain starts.
3. **Low** - `stone_pick` removes exactly one stone class per completed pass
   regardless of load magnitude, condition or width
   (`crop-operations.ts#applyFieldOperationCompletion`, stone branch).

## Coverage caveats

Runtime not re-probed. All three implements are acquisition-gated.
