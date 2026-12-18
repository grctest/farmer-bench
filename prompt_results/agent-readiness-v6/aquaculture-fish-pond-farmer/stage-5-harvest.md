# Stage 5 - Harvest

**Run identity:** seed `1` · realism_v1 · standard opening · 365 days · source-only.
**Stage verdict:** **Not functional.** The harvest work order cannot be activated through the public tools, so the pond harvest and the fish lot are unreachable.

## Persona path (what actually happens)

1. `harvest_fish_pond({pondId})` with no work order. The handler books `WO-FISH-<pond>-<year>-<day>` (operation `harvest`, effect `{kind:'harvest_crop', cropId:'fish'}`, whole pond acres) and returns `QUEUED` with `enablingTool: activate_work_order`.
2. `activate_work_order({workOrderId, machineId:'combine_class7', operatorId:'W-owner'})`.
   - With no header bound, `machineCapabilityVerdict` hits the crop-scope check (`machine-capability.ts:522-560`): `cropId` is `fish`, the bound combine's `crop_scope` is `[]`, `headerCoversCrop([], 'fish')` is false → `CROP_SCOPE_MISMATCH`.
   - With a grain/corn header bound, the harvest block's header-compatibility check (`:901-932`) refuses `IMPLEMENT_INCOMPATIBLE` because neither header scope includes `fish`; without a header, `:974-992` refuses with `no capable harvest implement for this crop`.
   - No machine in `catalog/data/equipment.json` has `fish` in its crop scope; the only harvest-capable units are combines (empty scope, kind `combine`), headers (grain/corn/forage/flower/potato/beet scopes), and mowers/specialist lifters.
3. Even if the order were active, the scheduler progresses and completes it: on completion `applyFieldOperationCompletion` is a no-op for `harvest`, and the `isFishHarvest` branch deliberately skips crop settlement (`scheduler/index.ts:2671-2706`). The order is consumed with no fish harvested and no lot created.
4. `harvest_fish_pond({pondId, workOrderId})` requires `order.status === 'active'` (`animal-enterprises.ts:1317-1327`). After scheduler completion it returns `WORK_ORDER_NOT_ACTIVE` (unregistered → `HARNESS_ERROR`).
5. The committed tests get past this by flipping `status` to `'active'` directly (`crop-animal-expansion.test.ts:100-109,718`; `animals-fish-pond.test.ts:86-93,401,417`), which no public tool can do for this order.

## Evidence matrix

| Gate | Public tool / action (exact schema keys) | Registration and availability | Handler → engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `create_fish_harvest_work_order` - schema keys `action, bookCents, machine_id, operator, operatorSkill, operator_id, order_id, payForSandbags, pondId, verb, dry_run` | one entry, order 149.5, `livestock`, `M/A/E` | `createFishHarvestWorkOrder` | none | appends a proposed `WorkOrderState`; id unique against `state.workOrders` | result `QUEUED`, `workOrderStatus:'proposed'`, `enablingTool:'activate_work_order'` | none | `crop-animal-expansion.ts:512-547`; `animal-enterprises.ts:767-808` | source-verified |
| Exposed | `harvest_fish_pond` - schema keys include `pondId`, `work_order_id` (not `workOrderId`), `order_id`, `dry_run` | one entry, order 151, `livestock`, `M/A/E` | wrapper books an order when `workOrderId` is absent, else `harvestFishPond` | none directly | sees `workOrders` | `QUEUED` or `OK` with `quantityLb`, `workOrderId`, `enablingTool:'sell_fish'` | lot is an inventory asset, no ledger entry | `crop-animal-expansion.ts:581-656` | source-verified |
| **Not reachable** | `activate_work_order` for a fish harvest order | scheduler entry, `M/A/E` | `activateOperationWorkOrder` → `resolveMachineBinding` → `machineCapabilityVerdict` | scheduler dispatch re-checks the same verdict (`scheduler/index.ts:1044,1221,1749`) | order stays `proposed` or `queued`; pond stays stocked; no lot | refusal names `configure_machine`/`buy_machine` | no mutation | `registry/scheduler.ts:388-451`; `registry-work-order-activation.ts:132,921-940`; `machine-capability.ts:520-560,830-993` | source-verified |
| Executed (engine only) | `harvestFishPond` with a forced-active order | handler | requires stocked pond, season, active matching harvest order, `growthDays > 0`; computes lb = round(survivors × 1.5 × min(1, growth/120)), grade from health (immature cap B/C); appends `FISH-...` lot; marks order complete | none | clears most pond fields but **keeps `stockedYearIndex`/`stockedDay` and `residueLb`** | status then reports fingerlings 0 with old `daysGrowing` | inventory lot; revenue only at sale | `animal-enterprises.ts:1287-1449` | source-verified |
| Completion gap | scheduler completion | tick | `applyFieldOperationCompletion` returns state for `harvest` (`crop-operations.ts:1656-1665`); `isFishHarvest` skips `applyCropWorkOrderCompletion` | `scheduler/index.ts:2583-2706` | order becomes `complete`; pond untouched | none | fuel/wear spent | `scheduler/index.ts:2671-2706` | source-verified |
| Observable | harvest readiness | status/observation | `harvestReady` at 120 growth days | Night | n/a | `POND_HARVEST_READY` notice and alert (`observe-alerts.ts:1958-1968`) | none | `animal-enterprises.ts:402-403,1072-1073` | source-verified |
| Codes | harvest refusals | dispatcher | `WORK_ORDER_REQUIRED`, `WORK_ORDER_NOT_ACTIVE`, `NO_SURVIVORS` are not registered in `tool-codes.ts` | n/a | n/a | become `HARNESS_ERROR` | n/a | `tool-codes.ts:135,718`; `dispatcher.ts:1575-1587` | source-verified |

## Why the pond-specific order cannot be rescued

- `start_work_order` harvest refuses a standless field with `NO_CROP` (`registry-work-order-harvest.ts:264-267`), and planting on a pond field is refused (`registry-work-order-planting.ts:689-697`), so no generic harvest order can be created on the pond field.
- `delegate_work_order` can only move a `proposed` order to `queued`; the activation gate still applies.
- `harvest_fish_pond` only accepts `active`; it does not accept `reserved`, `queued` or `paused`.
- No catalog machine covers `fish`, and no `configure_machine` attachment adds a crop scope not already in the catalog.

## Findings in this stage

- **AQ6-01 (Critical)** - the harvest work order cannot be activated, so harvest and sale are unreachable.
- **AQ6-02 (High)** - the scheduler completes a fish harvest order without harvesting the pond.
- **AQ6-05 (High)** - `WORK_ORDER_REQUIRED`, `WORK_ORDER_NOT_ACTIVE` and `NO_SURVIVORS` are unregistered.
- **AQ6-08 (Medium)** - harvest leaves the stocking stamps behind.
- **AQ6-10 (Medium)** - harvest clears the pond `conditionPct` mirror while the structure stays worn.

## What is not proved

No seed was dispatched; the activation refusal is source-derived from the shared verdict, not observed on the wire. The committed tests that force an active order prove the engine settlement path only.
