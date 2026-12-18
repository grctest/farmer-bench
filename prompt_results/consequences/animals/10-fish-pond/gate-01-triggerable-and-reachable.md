# Gate 1 - Triggerable and reachable

Public pond verbs must reach every feeding, water, overstocking, timing, oxygen
and mortality case through real tool and Night paths. Helpers alone do not
count.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | `build_fish_pond` (order 149), `create_fish_harvest_work_order` (149.5), `stock_fish_pond` (150), `harvest_fish_pond` (151), `sell_fish` (152, markets domain), `get_fish_pond_status` (152.5, phase `*`), `manage_fish_pond` (152.6, actions `care` default / `aerate` / `treat` / `repair`), `advance_aquaculture_night` (152.7, phase `*`, `readOnly: true`) - `src/farmbench/tools/registry/crop-animal-expansion.ts:471-842`. Argument keys come from handler reads via `input-schema-fallbacks.ts#fallbackArgKeysFor`: `fieldId/field_id`, `acres`, `pondId`, `fingerlings`, `quantityLb`, `workOrderId/work_order_id`, `action`, `ration`, `points`. |
| Registration and availability predicate | Registered by `cropAnimalExpansionToolEntries` into `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:199`). None has an `available` predicate or `prerequisite`; none is in `LIVESTOCK_ONLY_TOOLS` (`registry.ts:1041-1051`), so all are available in their phase with no farm-state gate. |
| Handler | `build_fish_pond` -> `buildFishPond`; `stock_fish_pond` -> `stockFishPond`; `harvest_fish_pond` -> optional `createFishHarvestWorkOrder` then `harvestFishPond`; `sell_fish` -> `fishLienSaleGuard` + `sellFish`; `manage_fish_pond` -> `careForFishPond` / `aerateFishPond` / `treatFishPond` / `repairFishPond`; `get_fish_pond_status` -> `fishPondStatus` + `fishProvisionalPrice`; `advance_aquaculture_night` -> read-only projection. |
| Engine mutation | `buildFishPond` appends `FishPondState` + `structures[]` entry and posts capital; `stockFishPond` writes fingerlings/stamps; `careForFishPond`, `aerateFishPond`, `treatFishPond`, `repairFishPond` write pond fields and ledger; `harvestFishPond` writes a `fish` inventory lot and clears the pond; `sellFish` consumes lots and posts cash. |
| Scheduler/Night caller | `src/farmbench/engine/systems.ts:116-126` `createAquacultureSystem` -> `advanceAquacultureNight(state, completedClock, systemSeed)`; unconditionally part of `standardSystemNames` (`systems.ts:141`) and `createStandardSystems`. The harvest order would run through `src/farmbench/engine/scheduler/index.ts#runScheduler`, which explicitly skips crop settlement for `harvest_crop`/`cropId: 'fish'` (lines 2671-2706). |
| Persisted state | `extendedSystems.aquaculture.ponds[]` (`FishPondState`: id, fieldId, acres, installed stamps, fingerlings, stocked stamps, growthDays, matured stamps, healthPct, survivalPct, last-care, water stamps, ration, residueLb, oxygenPct, diseasePressurePct, conditionPct, last-aerate/treat stamps, worst-night stamps); `structures[]` (`POND-...` entry); `inventory[]` (`fish` lb lot); `ledger.postings`; `notices[]`. |
| Observation/alert | `get_fish_pond_status` returns `ponds` + `economics`; `PondObservation` is projected from the same status (`observe-views.ts:5380-5410`); `POND_*` notices carry `enablingTool` through `observe-alerts.ts:4484-4492`; alerts for grade/harvest/health/oxygen/disease at `observe-alerts.ts:1935-2015`; lot refusal alerts at `2598-2620`. |
| Recovery action | `manage_fish_pond` care/aerate/treat/repair; season wait; ration correction; no rebuild/removal tool. |
| Buyer/disposal gate | `sell_fish` is the sole fish outlet; `fishLienSaleGuard` runs in both tool (`crop-animal-expansion.ts:672-682`) and engine (`animal-enterprises.ts:1559`). No fish buyer channel exists; `buyerChannelGate` is honey-only. |
| Ledger/NAV settlement | Build: equipment debit/cash credit; stock: livestock debit/cash credit; care: feed; aerate: fuel; treat: veterinary; repair: repairs; Night mortality: losses/cash; sale: cash/livestock_sales. NAV: pond structure in `structures`, condition write-down through `environmentalQualityBreakdown`, fish lot in `inventory`, forced haircuts `structures 0.5`, `inventory 0.85`. |
| Exact source symbols | `buildFishPond`, `stockFishPond`, `careForFishPond`, `aerateFishPond`, `treatFishPond`, `repairFishPond`, `createFishHarvestWorkOrder`, `harvestFishPond`, `sellFish`, `advanceAquacultureNight`, `pondActionInSeason` (`animal-enterprises.ts`); `machineCapabilityVerdict` (`scheduler/machine-capability.ts`); `activateOperationWorkOrder` (`registry-work-order-activation.ts`); `activeOrder` test helper (`tests/unit/engine/crop-animal-expansion.test.ts:100-109`). |
| Evidence class | source-verified; committed-artifact for the test helper and equipment catalog. |

## Reachability of each required case

| Case | Reachable through public tools? | Evidence |
|---|---|---|
| Build, pond limit, owned field, duplicate pond | Yes (requires an owned field; the opening farm is all leased, so `buy_land` must come first) | `buildFishPond`, `FIELD_NOT_OWNED` `animal-enterprises.ts:1116-1122`, `FIELD_ALREADY_PONDED` 1131-1133, `POND_LIMIT_REACHED` 1108-1110 |
| Stock, overstock, out-of-season, already stocked, funds | Yes | `stockFishPond` 1212-1241 |
| Care with ration `plan`/`under`/`over` | Yes, if a hired worker exists | `careForFishPond` 1472-1481; `workerAvailable` reads `state.labour.workers` only |
| Aerate, treat, repair | Yes, if a hired worker exists (repair also needs cash) | `aerateFishPond` 571-580, `treatFishPond` 633-642, `repairFishPond` 685-764 |
| Oxygen crash, disease breach, water shortage, mortality | Yes at Night | `advanceAquacultureNight` 849-1095 |
| Harvest and sale of a fish lot | **No** | see proof below |

## Harvest reachability proof (Critical)

1. `createFishHarvestWorkOrder` creates the order with the `createWorkOrder`
   defaults, i.e. status `proposed` (`animal-enterprises.ts:767-808`;
   `scheduler/work-orders.ts#createWorkOrder`).
2. `harvestFishPond` requires `order.status === 'active'`
   (`animal-enterprises.ts:1309-1327`). A proposed or completed order is
   refused with `WORK_ORDER_NOT_ACTIVE`.
3. The only public activation path is `activate_work_order`
   (`registry/scheduler.ts:388-451`) -> `activateOperationWorkOrder`
   (`registry-work-order-activation.ts:132`) -> `machineCapabilityVerdict`
   (call at `registry-work-order-activation.ts:921-939`).
4. For `operation: 'harvest'` + `effectData.kind: 'harvest_crop'`, the verdict
   block (`scheduler/machine-capability.ts:830-993`) requires an effective
   harvest implement whose `crop_scope` covers the crop:
   `harvestImplementCoversCrop` (lines 90-102) calls
   `headerCoversCrop(entry.crop_scope ?? [], cropId)` and
   `headerCoversCrop` is exactly `cropScope.includes(cropId)`
   (`engine/machinery.ts:984-989`).
5. `cropId` is `fish`. No machine in
   `src/farmbench/catalog/data/equipment.json` has `fish` in its crop scope
   (grep count 0), so `catalogScopedImplement` is false and the block at
   `machine-capability.ts:974-992` returns
   `IMPLEMENT_INCOMPATIBLE` with reason
   `no capable harvest implement for this crop`. Binding a real header fails
   earlier at `headerCompatibilityForCrop` (lines 901-933).
6. No alternate public path sets `active`: `start_work_order` cannot create a
   fish harvest order because harvest requires the crop-specific tool's
   `effectData` (`tools/registry-work-orders.ts:1117-1126`);
   `delegate_work_order` only moves `proposed` to `queued`
   (`engine/delegation.ts:842-880`); scheduler dispatch re-checks the same
   verdict (`scheduler/index.ts:1044, 1221, 1749`).
7. Committed-artifact corroboration: the dispatcher fish harvest test books
   the order (`QUEUED`) and then forcibly rewrites `status: 'active'` with the
   local `activeOrder` helper instead of activating it
   (`tests/unit/engine/crop-animal-expansion.test.ts:100-109, 713-724`);
   FP-06 uses the same kind of local `activate` helper
   (`tests/unit/entity-readiness/animals-fish-pond.test.ts:401, 417`).

## Gate verdict

**Partially functional.** Every verb is registered and the Night path is
live, but the harvest - and therefore the only fish sale - is unreachable
through the public dispatcher. This is FB-FISH-01 (Critical).
