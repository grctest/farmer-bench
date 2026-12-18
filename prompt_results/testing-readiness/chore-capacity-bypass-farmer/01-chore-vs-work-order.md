# 01 - Chore vs work order

## Intent (docs)

- `lat.md/scheduler.md#Work orders`: field operations are the capacity-bounded work-order
  path; routine livestock chores use a direct phase allowance.
- `lat.md/machinery-labor.md#Worker skill, authority, and standing rosters`: one-off
  chores are planned by `planChore` and persisted with their hours; foremen may re-delegate
  only the allowlisted chores.
- `lat.md/tool-domains.md#Work-order tools`: work-order lifecycle tools own field work.

## Source truth

- `src/farmbench/engine/task-assignments.ts#planChore` (lines 864-1104) builds a chore
  ticket: spec validation, instruction scoring, skill/specialty/certification gates,
  attendance roll, shift-cap check, pay and fatigue. It does not mutate field state.
- `src/farmbench/tools/registry/labor.ts#assign_task` (order 48.5, lines 1113-1518) writes
  a `TaskAssignmentState`, an instruction audit, worker seam hours and pay/fatigue. Domain
  effects are limited to `DOMAIN_EFFECT_CHORES` (lines 107-116: water rounds, feeding
  assist, forage check, parts run, ditch mowing, fence patrol, lane/culvert) through
  `applyChoreEffect`; `scouting_transect` writes a scouting record. `spray` and
  `harvest_support` are accepted chore kinds but have **no** field effect entry.
- `src/farmbench/engine/delegation.ts#foremanCanAssign` (lines 660-675) allowlists only
  non-field chores; `#foremanCanAssignOrder` blocks foremen from `spray` and `harvest`.

## Runtime probe

`planChore` for `kind: 'spray'` with a certified spray hand returns `ok: true`; the
handler path records a ticket only (`hasFieldEffect: false` for spray, confirmed against
`DOMAIN_EFFECT_CHORES` membership in source).

## Assessment

Pass. A chore named `spray` is paper, not a spray pass: it creates no work order, applies
no field operation and posts no spray record. The scheduler remains the only executor of
field operations, and foremen are blocked from spray/harvest work orders. No
capacity-bypass path was found in this surface.
