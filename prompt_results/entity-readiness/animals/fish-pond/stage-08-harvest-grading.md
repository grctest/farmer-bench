# Stage 08 — Harvest execution and product grading

## Verdict

**Functional at source (with the F-01 work-order timing caveat).**
`createFishHarvestWorkOrder` builds a real harvest order, `harvestFishPond`
requires an active order for the same pond field, writes an integer-lb `fish`
lot with a persisted grade and clears the pond; the grade thresholds and
multipliers are computed from persisted pond health. It does not mint fish on a
rejected/incomplete order.

## Evidence matrix

| Stage requirement | Public tool / action & schema | Registration & availability | Handler | Mutation | Scheduler / Night | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact symbol |
|---|---|---|---|---|---|---|---|---|---|
| Harvest work order | `create_fish_harvest_work_order` `pondId` | order 149.5, livestock, M/A/E | `createFishHarvestWorkOrder` | Appends `harvest` order, `fieldId=pond.fieldId`, `effectData {kind:'harvest_crop', cropId:'fish'}`, `plan` | Scheduler can progress it | `workOrders`; order status proposed | returns `QUEUED`, `workOrderId`, `activate_work_order` | — | `src/farmbench/engine/animal-enterprises.ts#createFishHarvestWorkOrder`, `createWorkOrder` |
| Work order prerequisite | `harvest_fish_pond` `pondId`, `work_order_id` | order 151, livestock, M/A/E | `harvestFishPond` | Rejects missing (`WORK_ORDER_REQUIRED`), non-active, wrong operation, wrong field (`WORK_ORDER_NOT_ACTIVE`) | Scheduler may mark it complete (F-01) | order marked `complete` on success | returns `OK` + `quantityLb` + `sell_fish` | no ledger posting | `harvestFishPond` |
| Inventory integration | — | — | `harvestFishPond` | Appends `InventoryLotState { productId:'fish', unit:'lb', quantity: integer, valueCents, grade, sourcePondId }`; clears pond grow-out fields | — | inventory lot; `sourcePondId` write-only; invariants check quantities | `fishOutletRefusalAlerts`; observation | NAV inventory value | `harvestFishPond`, `InventoryLotState` |
| Health is persisted truth | — | — | `fishGrade(pond.healthPct)` | No caller health/grade arg | — | `healthPct` persisted from Night | `PondObservation.grade` | lot value = lb × 500 × multiplier | `fishGrade`, `FISH_GRADE_HEALTH_THRESHOLDS` |
| Grade thresholds | — | — | `A` if health ≥85, `B` if ≥70, else `C`; immature cap (`<60` growth days → C, `<120` → B) | — | — | grade persisted on lot | status/alert shows `A/B/C` and multiplier | multiplier 1.1/1.0/0.85 | `fishGrade`, `FISH_GRADE_MULTIPLIER` |
| Weight | — | — | `round(surviving × 1.5 × min(1, growthDays/120))`; integer lb | — | — | `quantity` integer | `estimatedHarvestLb` uses the same formula | value = `quantity × 500 × multiplier` | `harvestFishPond`, `FISH_LB_PER_FINGERLING`, `FISH_GROWTH_DAYS` |
| Rollback on rejection | — | — | Any failed check returns `{ok:false}` with the original state; no lot/inventory/ledger change | — | — | — | — | — | `harvestFishPond` |
| Work order activation | `activate_work_order` `workOrderId`/`machineId`/`operatorId` | scheduler, M/A/E | `activateOperationWorkOrder` | Capability verdict; `fish` is in `SPECIALTY_HAND_HARVEST_CROPS` (maps to a harvest-capable catalog header; the starting fleet owns a combine and headers) | Scheduler | order status active | — | fuel/wear | `src/farmbench/tools/registry-work-order-activation.ts`, `src/farmbench/engine/scheduler/machine-capability.ts` |

## Trace

1. `createFishHarvestWorkOrder` creates a proposed `harvest` work order with a
   stable id (`WO-FISH-<pond>-<year>-<day>`) and returns it with
   `workOrderStatus: 'proposed'`, enabling `activate_work_order`.
2. Activation requires a machine/operator; the capability gate checks the
   combine/header path. `SPECIALTY_HAND_HARVEST_CROPS` explicitly includes
   `fish`, so a fish harvest needs an owned harvest-capable implement but no
   scoped fish header.
3. `harvestFishPond` checks the pond, season, order presence/operation/field/
   status, growth > 0 and non-zero quantity. It computes surviving count,
   `growthFactor`, integer pounds, grade (health and growth-day cap), and value.
4. It appends the fish lot, marks the order complete and clears the pond's
   grow-out fields; residue is stored.
5. The grade is persisted exactly once on the lot; the pond's health/grade can
   change later without altering that lot (inventory grade is authoritative).
6. Rejected orders return the original state. `WORK_ORDER_NOT_ACTIVE` can occur
   when the scheduler has already completed the order (F-01).

## Gaps / notes

- **F-01 (High)** — the active-order requirement conflicts with scheduler
  progression; a completed fish order cannot complete the harvest.
- **F-14** — residue is written but not consumed; `sourcePondId` is written but
  never read.
- `createFishHarvestWorkOrder` has no stocked/ready/season guard, so an agent
  can create an order for an immature/unstocked pond; the actual harvest still
  refuses with the specific code.
- Grade C is **not** refused at harvest (only at consumption if the label is
  unsound); grade is persisted as A/B/C.
- `fishGrade` uses `healthPct ?? 100`; an unstocked pond therefore reads grade
  A in observation, which is cosmetic noise (no lot exists).
