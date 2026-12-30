# Stage 8 — Interaction with fields, crops, machines and staff

**Stage verdict:** Partially functional (source-verified; not runtime-probed).

The enabling tools the agronomist reply points at are real, gated crop
actions: `scout_field`, `record_crop_plan` and `spray_field`. Only those actions
change crop state. Sprayer capacity, operator certifications, pollinator label
rules and tillage constraints remain enforced. Two caveats: `treat` /
`change_plan` cannot be emitted by a fresh conflicted reply (AGRO-04), and the
consult-driven spray hold is farm-wide, not field-scoped (AGRO-05).

## Evidence matrix

| Gate | Public tool/action and schema | Registration / availability | Handler / mutation | Persisted state / invariants | Observation / alert | Ledger / NAV | Exact source symbols | Evidence |
|---|---|---|---|---|---|---|---|---|
| `treat` → gated spray | `spray_field` (`fieldId`/`field_id`, `productId`/`product_id`, `rateLPerAcre`/`rateLPerAc`/`rate_l_ac`/`rate`, optional machine/operator/setup) | `field-work.ts` order 15, phase `M/A/E` | `sprayThresholdBlock` → `createSprayWorkOrder` → spray effect; gate reads persisted crop consult and scouting | `WorkOrderState`; `pesticidePhiUntilDay`/REI stamps | `BELOW_ACTION_THRESHOLD` with `enablingTool: manage_consultation action=resolve_second_opinion`; `ENABLING_TOOL_REQUIRED` (`SCOUT_REQUIRED`) | treatment cost posts separately at execution | `tools/registry/field-work.ts#spray_field`; `tools/registry/field-work-resistance.ts#sprayThresholdBlock`; `tools/registry-work-orders.ts#createSprayWorkOrder` | source-verified |
| `change_plan` → real plan update | `record_crop_plan` | `field-work.ts` order 24.7 | records/updates the crop plan on the farm plan seam | `farmPlan` persisted | advisory only; the agent calls the tool itself | plan update itself posts no fee | `tools/registry/field-work.ts#record_crop_plan` | source-verified |
| `investigate` → scouting | `scout_field` / `scout_field_visit` | `field-work.ts` order 17.5 / `info-economy.ts` order 81 | `scout_field` charges the walk/visit fee and appends a bounded scouting record; `scout_field_visit` does the paid visit | `field.scoutingHistory` (12 cap); scouting cost | `enablingTool: scout_field`; `SCOUTING_*` pricing | scouting fee/direct cost posted | `tools/registry/field-work.ts#scout_field`; `tools/registry/info-economy.ts#scout_field_visit`; `engine/scouting.ts` | source-verified |
| Only real actions change field state | n/a | n/a | `consultation.ts` writes only `extendedSystems.consultations` + ledger + reputation; a search for `fields`/`cropStand`/`inventory` writes in `consultation.ts` returns none (nutritionist apply is herd-only) | invariants separate consult from field state | advice alert is advisory (`replyState`, `suggestion`) | fee only | `engine/consultation.ts#advanceConsultationNight` | source-verified |
| Sprayer capacity / operator gates | `spray_field` | 15 | Machine/operator auto-bind when available, else `QUEUED`; `activate_work_order` activates; operator needs `sprayer_applicator` + `wps_handler` certifications and `spray_hand` specialty; unknown/undelivered machine rejected | work order status/bindings; `sprayerHygiene` seam | `QUEUED` result with activation path; `enablingTool: activate_work_order` | activation/application costs posted | `tools/registry/field-work.ts#spray_field`; `tools/registry-work-orders.ts#createSprayWorkOrder`; `tools/registry.ts#activate_work_order` | source-verified |
| Pollinator / label constraints | `spray_field` (strict mode) | 15 | Label mode prices pollinator/bee-hazard; `strict` (`strictLabelMode`) hard-blocks pollinator, max-rate, uncertified-RUP, high-wind, rainfast, inversion with `LABEL_VIOLATION` | label flags persisted | specific `LABEL_VIOLATION` reasons | chemical consumption gated | `tools/registry/field-work.ts#spray_field` | source-verified |
| No-till / tillage constraints | `create_operation_work_order` / `manage_work_order` (tillage) | scheduler/field-work | The agronomist advice never names a tillage tool; tillage constraints are enforced only on the tillage path, so the consult cannot bypass them | soil/field state | n/a | n/a | `tools/registry/scheduler.ts#manage_work_order`; `tools/registry-work-orders.ts#createOperationWorkOrder` | source-verified |
| Specialist separation | `manage_consultation` + `manage_livestock action=call_vet` + `applyNutritionistAdvice` | separate specialists | `SPECIALIST_TOPICS` scopes `crop` to agronomist, `health` to vet, `nutrition` to nutritionist; `applyNutritionistAdvice` rejects a crop record | topic/specialist persisted | `status` shows each specialist's topics | separate fees per specialist | `engine/consultation.ts#SPECIALIST_TOPICS`, `#applyNutritionistAdvice` | source-verified |

## Trace

1. **Enabling-tool map** in `consultEnablingTool` for a `crop` consult:
   `treat → spray_field`, `change_plan → record_crop_plan`,
   `investigate → scout_field`,
   `seek_second_opinion → manage_consultation action=resolve_second_opinion`,
   `no_action → none`. Every named name resolves in `listTools()`.
2. **Gate reads persisted truth.** `sprayThresholdBlock` filters
   `extendedSystems.consultations.requests` for a fresh agronomist `crop` reply.
   It does not inspect caller args.
3. **Sprayer and operator.** `createSprayWorkOrder` resolves owned machines,
   refuses unknown/undelivered units, binds a sprayer + operator when available,
   and otherwise leaves the order `QUEUED`; `activate_work_order` is the named
   activation path.
4. **Crop plan.** `record_crop_plan` is the only plan-writing tool the hint
   points to; the agronomist has no direct plan write.
5. **Separation.** The agronomist cannot answer `health` or `nutrition`
   (`SPECIALIST_TOPICS` rejects) and the vet/nutritionist cannot answer `crop`.
6. **No-till.** No agronomist suggestion targets tillage; the tillage
   restrictions are enforced on the tillage work-order path itself.

## Defects touching this stage

- **AGRO-04 (Low):** because `advanceConsultationNight` rewrites a conflicted
  confident `treat`/`change_plan` to `seek_second_opinion`, the `treat → spray_field`
  and `change_plan → record_crop_plan` branches (and the `conflictHold` spray
  branch) are unreachable for fresh agronomist replies. The `spray_field` hint is
  therefore only reachable from legacy/synthetic records or after clearing the
  second opinion.
- **AGRO-05 (Low):** `sprayThresholdBlock` selects the latest fresh crop consult
  regardless of which field it discussed, so a hold raised for field A blocks
  spraying field B. The brief is free text and carries no structured field id,
  so the gate cannot be scoped from current state.
