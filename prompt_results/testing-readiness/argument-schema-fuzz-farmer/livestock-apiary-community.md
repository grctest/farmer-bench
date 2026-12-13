# Livestock, apiary and community

Herd, colony and neighbour tools where an argument can move animals, money or standing. Result: **functional with type-coercion risk** (`FZ-02`); no crash path found in the sampled handlers.

Docs: [[tool-domains#Tool domains#Bee and apiary actions]], [[livestock-systems#Livestock systems]], [[livestock#Apiary]], [[information-programs#Information, programs, and insurance]], [[invariants#Invariants#Livestock and community]].

## Sampled tools

| Tool | Registry | Argument surface |
| --- | --- | --- |
| `manage_livestock` | `src/farmbench/tools/registry/animal-care.ts` | large action table; `V6_MANAGE_LIVESTOCK_ACTION_KEYS` merged into its fallback schema (`input-schema-fallbacks.ts:1180-1186,1413-1418`) |
| `manage_bees` | `tools/livestock/registry-livestock-bees.ts` + `registry-livestock-bees-actions.ts` | one registration, many actions (`water`, `feed`, `treat`, `requeue`, `split`, `reposition`, `grade`, `extraction`, `storage`, `forage`, `standing`, `plan_move`, `stand_upkeep`, `establish`); aliases `honey_grade`, `extraction_plan`, `buyer_standing`, `dry_storage`, `clean_storage`, `forage_report` |
| `manage_predation` | `registry/predation.ts` | action `install` conditionally requires `controlId/control_id` (`registry.ts:580-582`) |
| `schedule_health_programme`, `run_herd_diagnostic`, `get_herd_health_status` | `herd-health.ts` | herd id + programme/task fields |
| `donate` | community group | requires one of `neighbourId/neighbour_id/recipient` (`registry.ts:449`) |
| `share_equipment`, `file_complaint`, `respond_to_complaint` | community group | require neighbour/counterparty ids (`registry.ts:551-559`) |
| `get_reputation` | community group | requires `counterpartyId/counterparty_id/id` (`registry.ts:550`) |
| certification tools | `certification.ts` | `certification_id` alias mirrored to `certificationId` (`registry-types.ts:349`) |

## Outcomes by input class (source-determined)

- **Missing required alternative**: `donate`, `share_equipment`, `file_complaint`, `respond_to_complaint` and `get_reputation` reject at the boundary with `VALIDATION_ERROR` when no id spelling is present. `manage_predation {action:'install'}` rejects because `controlId/control_id` is required by the conditional clause.
- **Snake alias**: `colony_id`, `herd_id`, `animal_id`, `neighbour_id` are mirrored to camelCase before the handler (`registry-types.ts:274-351`).
- **Wrong type**: `stringArg`/`stringArgAny`/`numberArg` coerce (`FZ-02`); e.g. a numeric `colony_id` is ignored and the handler sees `''`.
- **Unknown action**: handlers return `VALIDATION_ERROR`/`UNKNOWN_ACTION` with the action echoed; `manage_bees` routes unknown aliases to its default action table.
- **Unknown id**: `UNKNOWN_HERD`/`UNKNOWN_NEIGHBOUR`/`UNKNOWN_CERTIFICATION`-style domain codes, not throws.
- **Oversized arrays**: `animalIds` and similar are handler-bounded (invariants also cap many collections), but generated array schemas have no `maxItems` (`FZ-08`).

## Notes

- `manage_bees` is the widest single registration. Its alias table means a typo'd action can land on a different operation than intended; the handler's action switch is the only authority, and the provider schema cannot express the per-action required sets (no `CONDITIONAL_REQUIRED_TOOL_ARGS` entry for it). A per-action conditional schema would fail closed earlier.
- Herd-health tools are also used by the advanced-reproduction surface (`transfer_embryo` reads `donorHerdId/donorId/donor_id` and `recipientHerdId/recipientId/recipient_id` via `stringArgAny`, `registry/advanced-reproduction.ts:57-67`), so the single snake→camel pass is sufficient.
- Direct-charge apiary chores record `choreCount`/`choreCapacityBound` against the 8-per-phase cap; capacity rejection is a domain code, not a crash.
