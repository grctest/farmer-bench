# Stage 6 - Lifecycle timing: right, too early, too late

## Verdict

**Not functional.** Every named step is a real handler, but the chain cannot complete through public tools: the harvest work order is created `proposed` and **no catalog machine can activate it**, because the harvest header crop-scope gate rejects the pseudo-crop `fish` and no fish-scoped harvest implement exists (FP-20). The engine-level harvest handler works only if a test forges `status: 'active'` (which the committed test helper does).

## Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `build_fish_pond`, `stock_fish_pond`, `create_fish_harvest_work_order`, `harvest_fish_pond`, `sell_fish`, `manage_fish_pond` each registered once | source-verified | pass |
| Reachable | `create_fish_harvest_work_order` works; `activate_work_order` on it fails `IMPLEMENT_INCOMPATIBLE` (see below) | source-verified | **fail** |
| Executed | `harvestFishPond` refuses without an `active` order (`WORK_ORDER_REQUIRED` / `WORK_ORDER_NOT_ACTIVE`) | source-verified | **fail** |
| Effective | Given an active order: early harvest reduces weight (`growthDays/120`) and downgrades grade (<60d -> C, <120d -> at best B); late harvest accrues 0.005/night mortality past maturity | source-verified | pass (unreachable) |
| Observable | `POND_HARVEST_READY`, maturity stamps, `lateHarvestMortalityEstimatePct`, `daysRemaining` | source-verified | pass |
| Settled / durable | Harvest mints an integer `fish` lot and completes the order | source-verified | pass (unreachable) |

## Trace of the intended chain

| Step | Tool / handler | Engine effect | Notes |
|---|---|---|---|
| 1 | `build_fish_pond` / `buildFishPond` | pond + structure + capital posting | needs an owned whole field; opening field is leased |
| 2 | `stock_fish_pond` / `stockFishPond` | fingerlings, 300c each, season-gated | cap 500/acre |
| 3 | `advanceAquacultureNight` (Night system) | growthDays +1 (or +0.5 under-fed) while health >= 50; mortality; water; disease | 120 Nights to maturity |
| 4 | `create_fish_harvest_work_order` / `createFishHarvestWorkOrder` | appends a `harvest` order, `effectData {kind:'harvest_crop', cropId:'fish'}`, status `proposed`, `areaRateAcH = pond.acres` | no stock/maturity/season check |
| 5 | `activate_work_order` / `activateOperationWorkOrder` | must reserve a machine + operator and pass `machineCapabilityVerdict` | **fails for fish** |
| 6 | `harvest_fish_pond` / `harvestFishPond` | requires active order, growth > 0, mints lot | unreachable |
| 7 | `sell_fish` / `sellFish` | prices lot grade at 500c/lb x multiplier | works on any fish lot |
| 8 | `manage_fish_pond action=care` | +10 health, ration, 500c | works |

## Why activation fails (FP-20)

1. `createFishHarvestWorkOrder` sets no machine/header and `status: 'proposed'` (`animal-enterprises.ts:767-808`; `scheduler/work-orders.ts:585-671`).
2. `activate_work_order` needs `machineId` and `operatorId` (`tools/registry/scheduler.ts:388-451`) and calls `activateOperationWorkOrder`.
3. `activateOperationWorkOrder` runs `machineCapabilityVerdict` with the catalog (`registry-work-order-activation.ts:921-940`).
4. For `operation: 'harvest'` with `effectData.kind: 'harvest_crop'`, the verdict resolves the header (`machine-capability.ts:830-993`):
   - With the opening `grain_header_20ft` (crop scope soybean/winter_wheat/oats/barley/canola/dry_bean) or `corn_header_8row`, `headerCompatibilityForCrop` returns incompatible for `fish` unless `headerMismatch` is acknowledged - and the fish order never sets it (`application-constraints.ts:1444-1463`).
   - With no header, `catalogScopedImplement` is false because `harvestImplementCoversCrop` requires a header/specialist/mower whose `crop_scope` includes `fish` (`machine-capability.ts:90-102, 961-992`). The shipped headers cover only catalog crops (`src/farmbench/catalog/data/equipment.json`).
   - Explicitly binding a header is refused earlier in `resolveMachineBinding` (`registry-work-order-activation.ts:1419-1434`).
5. The scheduler auto-dispatch uses the same verdict (`scheduler/index.ts:1044, 1221, 1749`), so delegating or queueing does not help.
6. The generic `harvest_field` path cannot be used on the pond field: it refuses `NO_CROP` without a crop stand (`registry-work-order-harvest.ts:264-266`), and planting on a pond field is refused (`registry-work-order-planting.ts:689-700`).

The only successful harvest in the repo is the test helper that writes `status: 'active'` directly (`tests/unit/entity-readiness/animals-fish-pond.test.ts:86-93`), bypassing the public activation tool.

## Early, right and late harvest (engine behaviour, conditional on an active order)

- `growthDays <= 0` -> `NOT_READY`.
- `quantityLb = round(surviving * 1.5 * min(1, growthDays/120))` (`animal-enterprises.ts:1333-1337`).
- Grade: `fishGrade(healthPct)` then downgraded to C below day 60 and to at best B below day 120 (`1339-1349`).
- Late: growth caps at 120 but mortality continues each Night; `daysPastMaturity` and `lateHarvestMortalityEstimatePct = 100*(1-0.995^days)` are published (`376-423`). Feed/care cash spent after maturity is not recovered.
- Season: harvest is refused outside 60..330 except carry-over before day 60 (stage 4).

## Findings

- **FP-20 (Critical)** - the fish harvest work order cannot be activated by any shipped machine. Fix: make pond harvest a non-crop-header operation (for example set `domain: 'livestock'` and exempt `harvest_crop` with a non-catalog crop id from the header scope gates in `machine-capability.ts:830-993`), or give the fish order a dedicated activation path that binds crew/operator rather than a combine header. Regression: positive - a dispatcher-level test creates, activates and harvests a pond without ever writing `status: 'active'` by hand; negative - a non-fish harvest still requires the matching header.
- **FP-21 (Critical)** - `WORK_ORDER_REQUIRED`, `WORK_ORDER_NOT_ACTIVE` and `NO_SURVIVORS` are unregistered; the natural "harvest without an active order" path returns `HARNESS_ERROR` and fails the day.
- **FP-30 (Medium)** - stale stocking stamps after harvest.
- **Note (Low)** - `createFishHarvestWorkOrder` does not check the pond is stocked, the growth is positive or the season is open; only the later harvest handler does. The order is harmless but the chain advertises no prerequisites.

## Proposed regressions

- Positive: build on an owned field, stock, run 120 Nights, create the order, activate through `activate_work_order`, harvest, sell - one end-to-end dispatcher test.
- Negative: harvest with a `proposed` order returns a registered domain refusal (not `HARNESS_ERROR`) and mints nothing; harvest at day 1 yields a C-grade lot at 1/120 weight.
