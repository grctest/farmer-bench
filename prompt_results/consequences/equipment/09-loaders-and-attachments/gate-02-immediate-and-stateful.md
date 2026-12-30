# Gate 2 — Immediate and stateful

## Outcome

**Partially functional (source-verified).**

Wear, fuel draw, engine hours, breakdown downtime, cold exposure, fire, spill,
service reset, purchase, resale and infrastructure failure each mutate persisted state
on the first live occurrence. The wrong-attachment / overload / tip-hazard triggers do
**not** produce a first persisted mutation on a public construct order because they are
never evaluated there.

## First persisted changes (source-verified)

| Trigger | First persisted mutation | Symbol | Evidence |
|---|---|---|---|
| Work order progress | `applyMachineWear` lowers `machine.condition` (bounded ≤5 pts/pass), increments `engineHours`, recomputes `resaleValueCents` | `machinery.ts#applyMachineWear`, `#withRecomputedResale` | source-verified |
| Fuel draw | `fuelBurnAgainstReserve` writes `machine.fuelTankL` (never below `FUEL_TANK_RESERVE_L=5`); `dry` pauses order | `machinery.ts#fuelBurnAgainstReserve`, `machinery-system.ts` | source-verified |
| Breakdown | `outOfService: true`, `readyTick`, `repairTimeDays`, `partsStatus`, `workshopJobId`, `recordMachineSpill`, order pause | `machinery-system.ts` breakdown block; `machinery.ts#recordMachineSpill` | source-verified |
| Fire | `condition -25` (medium), `outOfService`, 5-day `readyTick`, `lastFireEventId` | `machinery.ts#applyMachineFireDamage` | source-verified |
| Spill | `machine.spill = {kind, litres, contained:false, cleaned:false, onsetTick}` | `machinery.ts#recordMachineSpill` | source-verified |
| Overloaded construct | **no persisted change**; `actualLoadT` is dropped by `start_work_order` and `subTask` is absent, so the gate never fires (F-01) | `registry-work-orders.ts#createOperationWorkOrder` | source-verified |
| Wrong attachment | `configure_machine` refusal is transient (no state mutation); a `start_work_order` construct order with a "construct"-capable but wrong attachment succeeds (no required id set by default) | `machinery-configure.ts#configureMachineToolEntry`, `machine-capability.ts` | source-verified |
| Operator safety | `loaderOperatorSafetyGate` is a read-only verdict; no injury/fatigue/liability write exists | `labor.ts#loaderOperatorSafetyGate`, `compliance.ts#recordLoaderViolation` (zero callers) | source-verified |
| Infrastructure failure | `asset.failed = true`, `failedYearIndex/Day`, `conditionPct -= 15` | `infrastructure-assets.ts#advanceInfrastructureNight`, `#inspectInfrastructureAsset` | source-verified |
| Structure construct | `structure.condition += 10` (year cap), `lastConstructWorkOrderId`, `lastConstructMachineId`, `resaleValueCents` uplift | `infrastructure-assets.ts#applyStructureConstruction` | source-verified |
| Infrastructure construct | **no condition change at work-order completion**; `applyFieldOperationCompletion` ignores `construct_infrastructure` (F-05) | `crop-operations.ts#applyFieldOperationCompletion` | source-verified |

## Per-asset immediate decisions

- **`skid_loader`**: wear and fuel persist on each worked tick; grounding occurs at
  `condition < 40` (`GROUNDED_CONDITION`) and pauses the order on the next tick via
  `machinery-system.ts`'s grounded set. Fire/spill/breakdown write persisted `outOfService`
  and spill/ready stamps.
- **`skid_loader_bucket`**: wears and accumulates `engineHours` on worked construct
  orders via `workingMachineId`; no separate fuel burn at Night (bound machine is the
  power unit) even though the purchase stamped a tank (F-04).
- **`skid_loader_blade` / `skid_loader_forks`**: same as bucket; structural breaks only
  exist for tillage implements (`tillageImplementBreakageHazard`), not loader attachments
  (documented gap).
- **Constructed infrastructure**: `applyStructureWeatherDamage` reduces
  `conditionPct`/`stormDamagePct` immediately per storm event; `advanceInfrastructureNight`
  fails the asset immediately; `applyFloodAssetExposure` reduces condition per flood
  event.

## Gate verdict

- Immediate, stateful mutation for wear/fuel/breakdown/fire/spill/service/sale/infra:
  **yes** (source-verified).
- Immediate, stateful mutation for wrong-attachment/overload/safety on a live construct
  order: **no** (F-01/F-02/F-03).
- Evidence class: **source-verified**; runtime not re-probed.

