# Findings and fixes

Severity per shared contract. Every claim is **source-verified** unless marked.
Line numbers are current at audit time; symbols are the durable reference.

## Resolved since prior audit

Prior reports under `prompt_results/` are historical leads only.

- **Prior F1 (specialist parts-lead/calibration/fire-spill coverage note):**
  partially resolved. The fire and spill seams are implemented for every
  machine: `rollMachineFireIgnition` -> `applyMachineFireDamage` ->
  `settleMachineFireCleanup` (`machinery-system.ts`, `machinery.ts`,
  `emergency-response.ts`) and `recordMachineSpill` -> `containMachineSpill` ->
  `cleanMachineSpill` -> `settleMachineSpills` (`machinery.ts`,
  `machinery-system.ts`), both on the shared fleet path the specialists use.
  Calibration is reachable for `tyres` and `cultivator_depth`, not for digger
  depth (reported as missing rather than invented). The prompt's "35/42-day
  parts lead" is corrected: 35/42 days is the *acquisition* lead
  (`equipment.json:864,891`); repair parts delay is 0/5/2 days
  (`machinery.ts#repairPartsDelayDays`) and shop parts 1-5 days
  (`shop.ts#SHOP_PARTS`). Still open: no runtime probe.
- **Prior NEW-01 (flower harvest stamps cooler setpoints without reserving
  capacity or linking the lot):** **still open**, re-verified below as F3.
  `crop-completion.ts:1476-1483` still stamps `holdingTempC`/`holdingRhPct`
  from `flowerCoolingGate` only, `harvest.ts:811-960` still mints no
  `storageStructureId`, and `hold_flowers` (`storage.ts:1751+`) remains the only
  `flowerCoolerCapacityGate` caller.

## Critical

None found.

## High

None found.

## Medium

### F1 - Free caller-declared clamp protection bypasses paid protection and frost exposure

- **Evidence:** source-verified.
- **Location:** `store_root_crop` (`src/farmbench/tools/registry/storage.ts:2841-2858`,
  default `clampCondition = 'protected'`, `frostProtection: true` alias; write at
  `:3043`); `protectClampPaid` (`storage.ts:279-370`, 1,200c);
  `applyRootFrostExposure` skips `clampCondition === 'protected'`
  (`crop-quality.ts:498`); `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER`
  (`crop-quality.ts:266-273`).
- **Why it matters:** a caller gets the frost immunity and the 1.0x clamp
  multiplier by default, with no cost or physical basis, while the dedicated
  `protect_clamp` action charges 1,200 cents for the same flag. The condition is
  a caller label, not derived from the persisted cellar temperature/RH, so
  `warm`/`wet`/`frozen` are chosen too. This is a caller-controlled physical
  state that erases grade loss.
- **Exact fix:** derive `clampCondition` from the persisted `holdingTempC`/
  `holdingRhPct` (or from structure serviceability) in `store_root_crop`, default
  to the unprotected regime, and route any `protected` request through
  `protectClampPaid`'s paid seam (or charge the same cost in the store tool).
- **Positive regression:** store a lot with cellar 2 C / 95% RH -> condition
  derived `protected`, 1,200c posted once; a later frost night skips it.
- **Negative regression:** store with cellar 18 C / 70% RH and
  `clampCondition:'protected'` -> caller value is refused or ignored, derived
  `warm`, monthly loss multiplied 1.8x, and a frost night applies
  `ROOT_FROST_EXPOSURE`.

### F2 - `clampHoldDays` is persisted, validated and displayed but never consumed

- **Evidence:** source-verified.
- **Location:** written/validated in `store_root_crop`
  (`storage.ts:2918-2938`, `:3044`, `:3073`); read only by observation
  (`observe.ts:449-451`). `advanceStoredCropQuality` (`crop-quality.ts:1218+`)
  and `applyRootFrostExposure` never read it; `rootHoldingWindowStatus` uses the
  catalog window, not the clamp hold.
- **Why it matters:** the tool contract says `clampHoldDays` "sets the persisted
  clamp regime", but holding beyond it has no rot, grade or frost consequence.
  The advertised 10-30-day clamp window is a dead field.
- **Exact fix:** in `advanceStoredCropQuality`, multiply the monthly loss when
  `elapsedDays > clampHoldDays` (e.g. extra cellar multiplier), and raise the
  `rootHoldingAlerts` row from the clamp day; or remove the field and its doc
  claim.
- **Positive regression:** store with `clampHoldDays: 10`, advance 11 days ->
  accelerated loss/alert with the clamp id.
- **Negative regression:** advance 9 days -> no clamp penalty.

### F3 - Flower harvest stamps cooler conditions without reserving cooler capacity or linking the lot (prior NEW-01)

- **Evidence:** source-verified.
- **Location:** `applyFlowerHarvestCompletion`
  (`src/farmbench/engine/crop-completion.ts:1365-1700`), `flowerCoolingGate` at
  `:1442` only, `heldStorageQuality` at `:1476-1483`; `harvestToInventory`
  (`harvest.ts:811-960`) has no `storageStructureId`; `flowerCoolerLoadBunches`
  counts only lots linked to the structure
  (`infrastructure-assets.ts:401-415`); `flowerLotHoldingFailed` returns false
  for unlinked lots (`:558-580`); `advanceStoredCropQuality` treats numeric
  `holdingTempC` as cooler mode (`crop-quality.ts:1253-1289`,
  `flower-quality.ts:153-212`).
- **Why it matters:** unlimited harvested lots get cooler-grade vase-life decay
  without consuming bunch capacity, and a later cooler failure cannot downgrade
  them. `hold_flowers` is the only capacity gate and the only cooler-id writer.
- **Exact fix:** at harvest, run `flowerCoolerCapacityGate(state, ceil(bunches))`
  and stamp `storageStructureId` when it accepts; when it refuses, queue the
  order with `COOLER_FULL` and leave the lot at ambient holding (do not stamp
  cooler setpoints).
- **Positive regression:** cooler with fewer free bunches than the lot ->
  order queues `COOLER_FULL`, lot has no cooler stamps.
- **Negative regression:** sufficient capacity -> lot linked once, cooler load
  rises by the lot's bunches, and a failed cooler condition forces `cull` at
  florist demand.

### F4 - Potato outlet grade refusal matrix is advisory only

- **Evidence:** source-verified.
- **Location:** `potatoOutletGradeDecision` and `POTATO_GRADE_OUTLET_ROWS`
  (`crop-quality.ts:2364-2381`); consumed only as `potatoGradeAdvisory` in
  specialty sale (`src/farmbench/tools/registry/markets-specialty.ts:1600-1615`)
  and as `advisoryOnly: true` in `cropQualitySaleOverlay`
  (`crop-quality.ts:2404+`).
- **Why it matters:** the processor row refuses `sample` potatoes, but
  settlement goes through `settledLotPriceCents`, which only applies a grade
  discount. A blighted/bruised sample lot is paid at the processor instead of
  refused, so the published refusal never reaches cash or inventory.
- **Exact fix:** in the potato specialty/processor settlement path, call
  `potatoOutletGradeDecision` before consuming the lot and return
  `CROP_QUALITY_REFUSED` (with `sell_direct`/disposal as enabling tools) when it
  says `refuse`, and apply the `discount` factor when it says `discount`.
- **Positive regression:** sample-grade potato at processor -> refused, lot
  intact, zero cash.
- **Negative regression:** US No. 1 at processor -> pays the engine quote
  unchanged.

## Low

### F5 - Non-scoped digger bruise seam has no live caller

- **Evidence:** source-verified.
- **Location:** `harvestQualityOverlay` reads `diggerTypeId`, `stoneStatePct`
  and `handHarvestHandling` (`crop-quality.ts:809-890`); `harvestToInventory`
  reads the same (`harvest.ts:114-120`). No caller passes them: harvest
  completion calls the overlay with only crop/stand/field/days/moisture fields
  (`crop-completion-harvest.ts:668-680`), and rock/zones paths do not pass a
  digger id.
- **Why it matters:** the "+8 for a non-scoped digger" and stone-state bruise
  branches are dead. The scope gate already refuses a wrong lifter for root
  crops, so this is belt-and-braces, but the audit contract counts it as
  unimplemented.
- **Exact fix:** thread `order.machineId`'s equipment id into the overlay as
  `diggerTypeId` (and `field.stoneLoad` as stone state), or delete the unused
  fields.
- **Positive regression:** harvest potato with a generic grain header override
  (if allowed) -> +8 bruise and a sample cap.
- **Negative regression:** potato harvester -> no extra bruise.

### F6 - `cut_flowers` work-order operation and `flower_cutter` specialty are unreachable

- **Evidence:** source-verified.
- **Location:** `WORK_ORDER_OPERATIONS` includes `cut_flowers`
  (`src/farmbench/engine/scheduler/work-orders.ts:70-100`) and
  `SPECIALTY_FOR_OPERATION.cut_flowers = 'flower_cutter'`
  (`scheduler/index.ts:250-271`), but no tool creates a `cut_flowers` order
  (grep over `src/farmbench/tools` finds none); flower harvest is booked as
  `harvest`, whose specialty is `machine_operator`.
- **Why it matters:** the flower-cutting specialty never gates flower work, so
  the published specialty and its skill floor are dead for the flower cutter.
- **Exact fix:** either have flower harvest create a `cut_flowers` order (or map
  `harvest` of flower crops to `flower_cutter` in
  `operatorQualifiedForOperation`), or delete the unused operation/specialty
  mapping.
- **Positive regression:** flower harvest with a `flower_cutter`-specialized hand
  dispatches; an unspecialized hand is refused.
- **Negative regression:** non-flower harvest is unaffected.

### F7 - Sugar-beet lifter-breakage branch is unreachable and no defoliation pass exists

- **Evidence:** source-verified.
- **Location:** `lifterBreakagePct` in `crop-completion-harvest.ts:1129-1136`
  applies 6% only when `harvestMachine.equipmentId` lacks `beet`/`lifter`; but
  root harvest requires the bound scoped lifter or an explicit header
  (`machine-capability.ts` root branch), and no sugar-beet-scoped header exists.
  There is no defoliation operation in `WORK_ORDER_OPERATIONS`.
- **Why it matters:** topping/defoliation timing is not a separate consequence -
  it only enters through `daysDelayed` - and the priced wrong-implement branch
  cannot occur.
- **Exact fix:** add an explicit defoliation work-order kind settling a topping
  quality factor, or wire the breakage branch to an acknowledged wrong-scope
  override.
- **Positive regression:** lift sugar beet late without defoliation -> measurable
  sugar/tare penalty.
- **Negative regression:** on-time defoliation + lift -> no penalty.

### F8 - Root holding alert fires only after the window is exceeded

- **Evidence:** source-verified.
- **Location:** `rootHoldingWindowStatus` sets `exceeded` when
  `elapsedDays > windowDays` (`crop-quality.ts:382-413`);
  `rootHoldingAlerts` emits only on `exceeded` (`:416-463`).
- **Why it matters:** the gate requires an alert "before loss"; loss starts as
  soon as the window is exhausted (rot clock is proportional to
  elapsed/window), so the first alert is at or after the first loss day.
- **Exact fix:** emit a medium/high anticipatory alert at e.g. 80% of the window
  with the remaining days and `enablingTool`.
- **Positive regression:** day 9 of an 11-day potato window -> anticipatory
  alert.
- **Negative regression:** fresh lot -> no alert.

### F9 - Curing days are persisted but no cure stage is enforced

- **Evidence:** source-verified.
- **Location:** `potatoCureOutcome.curingDays` (`crop-quality.ts:136-200`) is
  stored on the lot (`:917-930`) and only used as the default `clampHoldDays`
  (`storage.ts:2918-2926`); no tool or gate requires curing before cold storage
  or sale.
- **Why it matters:** a just-lifted wet lot can be sold or cooled immediately at
  full harvest grade; the wound-cure stage has no consequence, although its
  storability number already did.
- **Exact fix:** stamp a `cureUntilDay` on the lot and apply a bounded penalty
  (bruise/rot) when stored cold or sold before curing completes, with a cure
  action.
- **Positive regression:** store before cure -> rot uplift; after cure -> none.
- **Negative regression:** immediate sale at full grade is unchanged for a lot
  that already cured.

## Enhancement summary

| ID | Severity | Disposition |
|---|---|---|
| F1 | Medium | new - caller clamp protection bypass |
| F2 | Medium | new - dead clamp-hold window |
| F3 | Medium | prior NEW-01, still open |
| F4 | Medium | new - advisory-only outlet refusal |
| F5 | Low | new - dead digger bruise seam |
| F6 | Low | new - unreachable flower operation/specialty |
| F7 | Low | new - unreachable lifter breakage / no defoliation pass |
| F8 | Low | new - late holding alert |
| F9 | Low | new - cure stage not enforced |
