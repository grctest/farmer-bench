# Stage 1 - Orientation

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified**.

## Verdict

**Fully functional.** Field and zone history, current stands, soil reads and
planting prerequisites are visible before a plan or planting commits, and
pagination is cursor-based with a bounded page size.

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `get_field_status` (+`include_zones`) | order 1.5, `*`, readOnly | observability entry | none | - | reads field/zone history/stand | field rows, weedRisk alert | - | `src/farmbench/tools/registry/observability.ts:500-570` | source-verified |
| Exposed | `get_zone_detail` | order 1.6, `*`, readOnly | observability entry | none | - | reads zones | zone rows, 25/cell page | - | `observability.ts:1223-1240` | source-verified |
| Exposed | `get_crop_guide` | order 7.5 | observability entry | none | - | catalog | stage aliases | - | `observability.ts` (`getCropGuide`) | source-verified |
| Exposed | `get_observation` | order 0, `*` | observe | none | - | - | alerts, deadlines | - | `observe.ts:315` | source-verified |
| Reachable | planting prereqs | `plant_field` schema | - | - | - | seed inventory, field, phase | refusal codes | - | `tools/registry/field-work.ts:369`; `registry-work-order-planting.ts` | source-verified |
| Observable | pagination | cursor/limit 25 | - | - | - | - | `nextCursor` | - | `observability.ts:505-525` | source-verified |

## Trace

- `get_field_status` publishes per-zone soil/stand/prescription summaries,
  establishment factors, water budget, predicted moisture and weed risk;
  `include_zones` defaults to true (`input['include_zones'] !== false`) and
  only `false` suppresses zone rows (`observability.ts:505-561`). Results page
  at 25 with a cursor.
- `get_zone_detail` resolves one field/zone, and `get_crop_guide` publishes
  stage vocabulary; both are read-only and phase-`*`.
- `get_observation` carries the round-level alert/deadline wall, including
  rotation and weed-seedbank advisories.
- Planting prerequisites (seed inventory, field, phase, machine/operator)
  are enforced at booking with specific codes, so orientation cannot promise a
  planting the engine will refuse for a hidden reason.

## Friction

`include_zones: true` is redundant (zones are on by default), and a caller who
passes `include_zones: 0` or a string is silently treated as "not false" -
the value is not type-validated at the boundary. Low.
