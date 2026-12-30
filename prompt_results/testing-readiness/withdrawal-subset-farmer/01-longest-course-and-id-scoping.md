# Longest course wins and `animalIds` scoping

Source of truth: `lat.md/livestock-systems.md#Disease and health` and
`lat.md/compliance-trade.md#Food safety`.

## Scope

1. `withdrawalTicksRemaining` and the sale gate must use the longest outstanding
   course for the matching species.
2. Passing a subset of `animalIds` must not narrow a whole-herd withdrawal to the
   listed animals.

## Source verification

- `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining` computes
  `max(0, startedTick + withdrawalTicks - currentTick)`.
- `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed` loops all
  matching treatment records and keeps the maximum remaining time; a whole-herd
  record (`animalIds` absent/empty) is never filtered by a caller subset.
- `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd` repeats the same
  longest-course rule for group records and only allows `animalIds` to scope a
  record that itself carries a matching `animalIds` list. A whole-herd record has
  no `animalIds`, so it still blocks the subset.
- `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd` rejects a subset
  containing any id not present in `herd.individuals`, and rejects inactive ids,
  before any cash or head can move.

## Runtime probe (seed 1)

| Scenario | Tool / call | Result |
|---|---|---|
| Two active courses (8 and 48 ticks) | `saleGateForHerd`, `checkLivestockSaleAllowed` | `WITHDRAWAL_BLOCKED`, 48 ticks (longest wins) |
| Whole-herd `treat` (48 ticks), then sell 5-id subset | `manage_livestock action=sell animalIds=[5 ids]` | `WITHDRAWAL_BLOCKED`, `withdrawalTicksRemaining: 48` |
| Whole-herd treatment state after failed sale | state inspection | head 60, cash delta 0, NAV 22,137,700 unchanged |
| Per-head `treat` on 10 of 60 ids, then sell 10 untreated ids | `manage_livestock action=sell animalIds=[untreated]` | `OK`; head 60→50; cash +1,160 c |
| Per-head `treat` on 10 ids, then sell one treated id | `manage_livestock action=sell animalIds=[treated]` | `WITHDRAWAL_BLOCKED`, 48 ticks |
| Per-head `treat` on 10 ids, then sell invented id | `manage_livestock action=sell animalIds=["H-001-INVENTED"]` | `ANIMAL_NOT_FOUND` |

The per-head row is the documented precision path: the untreated animals are not
under a recorded withdrawal, and the treatment record itself names only the
treated ids. This is not a whole-herd bypass. For a whole-herd course the subset
still blocks at 48 ticks.

## Observed defects

- `saleGateForHerd` constructs `blockingTreatmentId` as
  ``TRT-${r.groupId}-${r.startedTick}`` (`src/farmbench/engine/livestock-cohorts.ts:1885`)
  instead of using the persisted record id. With a suffixed id such as
  `TRT-H-001-0-mastitis:0:1:morning` (recorded by `treatLivestock` or the mastitis
  path), the gate reports `TRT-H-001-0`; `withdrawalCauseView` then returns
  `treatmentId: null, product: null`. The countdown is still correct.
- `saleGateForHerd` re-implements the course-duration loop instead of delegating
  to `checkLivestockSaleAllowed`, creating two definitions of the same rule.

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Outcome: **Pass** for longest-course selection and sub-set shielding; **minor
  observability defect** for suffixed treatment ids (see findings F2).

