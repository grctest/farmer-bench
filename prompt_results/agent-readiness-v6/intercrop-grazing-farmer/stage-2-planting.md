# Stage 2: Planting — intercrop-grazing-farmer

## Stage verdict

Fully functional (source-verified).

## Scope

`plant_intercrop` (`M/A/E`) with `fieldId`/`field_id` and closed `companionId`/`companion_id` (`clover`, `vetch`, `cereal_rye`); one active companion per field, engine-priced seed, initial forage, rejection when a prior companion is active.

## Evidence matrix

| Gate | Current source | Evidence |
|---|---|---|
| Exposed | Single `plant_intercrop` entry, order 151, phase `M/A/E`, domain `field_work` | source-verified |
| Reachable | No hidden prerequisite; active `field_work` domain | source-verified |
| Executed | Direct mutation via `plantIntercrop`, not a work order | source-verified |
| Effective | Seeds cost from `INTERCROP_PROFILES[companionId]`, one active companion guard, initial `forageKgHa` | source-verified |
| Observable | Companion appears in `get_intercrop_status` and observation projection | source-verified |
| Settled | Seed cost posts through the handler's cash/ledger path | source-verified |
| Repeatable | Second companion on same field refused until prior terminated | source-verified |

## Positive path

An agent plants clover on a bare field: seed cost is engine-priced, initial forage is set, and the field reports one active companion.

## Negative / guard path

Unknown field/companion returns a specific code with unchanged state; a still-active prior companion is refused. No caller-supplied credit or forage value is accepted (values are state/profile-derived).

## Exact source citations

- src/farmbench/tools/registry/intercropping.ts#intercroppingToolEntries (order 151)
- src/farmbench/engine/intercropping.ts#plantIntercrop#INTERCROP_PROFILES

## Evidence labels

**source-verified** throughout; no **runtime-probed** claim.
