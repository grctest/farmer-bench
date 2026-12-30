# Findings and fixes

Static findings for `prompts/consequences/equipment/11-irrigation-and-water-equipment.md`, re-derived on 2026-12-28 from current source. No tests, lint, typecheck, `lat check`, full checks, providers or fixed-seed dispatcher probes were run. All evidence below is **source-verified** unless explicitly marked `historical`.

## Resolved since prior audit

- **Prior F-01 — `STRUCTURES` symbol was present but not exported.** **Resolved/withdrawn as a non-defect (historical prior claim; current source-verified).** `src/farmbench/engine/scenario.ts#STRUCTURES` is intentionally module-private and is consumed by `src/farmbench/engine/scenario.ts#buildStartingState`, which constructs the opening `water_system` structure at condition 70 and resale 500,000c. There is no public contract requiring export of `STRUCTURES`. No prior behavioral finding remains open; the placeholder report’s other content had no findings.

## Critical

### F-01 — Zoned irrigation completion bypasses water settlement, rights, energy and capacity controls

- **Severity:** Critical
- **Evidence:** source-verified
- **Exact source / caller chain:** `src/farmbench/engine/scenario.ts#buildStartingState` unconditionally attaches `openingZones` via `attachRealismZonesToField`; `src/farmbench/tools/registry-work-orders.ts#createIrrigateWorkOrder` creates an order with `zones`; the scheduler detects `deGated && deZoned` at `src/farmbench/engine/scheduler/index.ts` and, when whole-field, calls `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` for each zone. `applyZoneDECommit` handles `case 'irrigate_run'` by adding `mm` to `zoneSoils[zone].waterMm` and `saturation`; the scheduler then skips `applyCropWorkOrderCompletion` because `deGated && deZoned` is true. `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion` is therefore never called on the normal zoned field.
- **Persisted before → after:** Before: `water.rights[].usedMl = 0`, no `water.irrigationEvents`, `zoneSoils` at opening water, no electricity posting. After a zoned pass: `zoneSoils[].waterMm += mm` and `saturation += mm/100`, with no `water` change and no event. Nor does `field.soil` or a field-capacity cap change; `assertSoils` only asserts `field.soil`, not `zoneSoils`.
- **Ledger / NAV:** No `utilities`/cash debit, no `energyKwh` event, no used-ML consumption; crop water can increase value with zero energy/right cost. Repeated same-day orders do not see prior pumped volume because `pumpedTodayLitres` reads the absent events.
- **Exact fix:** Route `irrigate_run` through the same authority as `applyIrrigateCompletion` instead of the one-line zone additive path. Either (a) make `applyZoneDECommit` delegate irrigation to a zone-aware `applyIrrigateCompletion` (selected `order.zones` only, with `order.acres` matching selected zones), or (b) keep per-zone soil application but call a shared `settleIrrigationPass` that enforces burst/pump gates, remaining permit, `wellCapacityMm`, variable-rate/upright factors, electricity and `irrigationEvents` once per order. Add `zoneSoils` soil-cap assertions in `src/farmbench/engine/state/invariants.ts#assertSoils`.
- **Positive regression:** On a two-zone standard field, `irrigate_field` on one zone with a valid right records one `IRR-<order>` event, increases exactly that zone's water, increments `usedMl`, posts exactly one `utilities`/cash entry, and respects daily well capacity. Repeat orders see the decremented capacity/remaining allocation.
- **Negative regression:** Same order with an inactive/expired right, burst stamp, or zero daily well capacity cannot write any `zoneSoils` water and cannot post/succeed; the state and ledger stay unchanged.

## High

### F-02 — `inspect_pivot` accepts and persists a free caller-supplied pivot uniformity

- **Severity:** High
- **Evidence:** source-verified
- **Exact source / caller chain:** `src/farmbench/tools/registry/field-work.ts#inspect_pivot` reads `uniformityPct`/`uniformity_pct`, computes `tracked`, and when `service` is false maps the field to `pivotUniformityPct: tracked`. `src/farmbench/engine/water-rights.ts#pivotUniformityFactor` and `applyIrrigateCompletion` then use that value for `deliveryFactor`. This contradicts `src/farmbench/engine/water-rights.ts#WATER_CALLER_INPUT_HANDLING` (`pivot_uniformity: 'refused'`) and `#resolveWaterCallerInput` (“caller reading … is refused”).
- **Persisted before → after:** Before: persisted `pivotUniformityPct = 60` (or absent); after `inspect_pivot({uniformityPct: 100})`: `field.pivotUniformityPct = 100`, no work order, no calibration, no fee, no service date.
- **Ledger / NAV:** Zero cash; `pivotUniformityFactor` becomes 1; unzoned irrigation delivery improves without `servicePivot` or `calibrate_equipment`.
- **Exact fix:** Make free `inspect_pivot` read-only. Remove the `pivotUniformityPct: tracked` field write, or accept a caller reading only as advisory and compare against persisted state. Require a paid `servicePivot`/`calibrate_equipment(kind='irrigation')` to change the persisted grade; reject or echo caller override keys through the same water-caller-input resolver used by irrigation.
- **Positive regression:** A clean, recently calibrated field reports the persisted uniformity; a caller reading cannot improve it without paying service/calibration.
- **Negative regression:** `inspect_pivot({uniformityPct: 100})` returns an advisory/source="caller" result or echoes ignored args and leaves `field.pivotUniformityPct` at the low persisted value.

### F-03 — Night pump/well failure is notice-only; active irrigation still completes

- **Severity:** High
- **Evidence:** source-verified
- **Exact source / caller chain:** `src/farmbench/engine/infrastructure-assets.ts#pumpDependentOrdersGate` is called at order creation by `src/farmbench/tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates` and from `#applyPumpDependentOrderExposure` (Night notice). It is **not** called by `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion`, nor does the scheduler pause an active irrigation order on failure.
- **Persisted before → after:** Before: active order on an operational pump/well; after Night failure: asset `failed=true`, one `PUMP_DEPENDENT_ORDER_BLOCKED` notice, order still active; completion still adds soil water, write an event/usedMl and post electricity.
- **Ledger / NAV:** Energy and water rights still settle although supply is failed; no explicit downtime cost/order pause.
- **Exact fix:** Re-run `pumpDependentOrdersGate`/`failedInfrastructureKinds` in `applyIrrigateCompletion` and in the scheduler’s active-order resume/dispatch gate; if blocked, fail/pause the order with a persisted reason and `enablingTool: 'repair_infrastructure_asset'`, without adding water/usedMl/energy.
- **Positive regression:** A pump failure before completion yields a paused/failed order, no soil-water change, no usedMl increment, no electricity post, and an actionable repair notice.
- **Negative regression:** After paid `repair_infrastructure_asset`, the unchanged order can be resumed once and settles exactly once.

### F-04 — Water-system/pump failure is not carried into herd water sufficiency, production or mortality

- **Severity:** High
- **Evidence:** source-verified
- **Exact source / caller chain:** `src/farmbench/engine/water-operations.ts#waterSystemStatus` computes `supplyL` (0 when failed) from structure condition, pump/well service and reserve. `src/farmbench/engine/livestock-tick.ts#herdHasTickReserves` consumes it to emit `STOCK_WATER_PUMP_FAILED`/`WATER_SYSTEM_FAILED` notices and care flag; however the production/mortality path at `src/farmbench/engine/livestock-tick.ts` uses `waterAvailabilityForHerd` / `drinkableWaterShare` (freeze, quality, sizing) and `herdSufficiency` computes `waterSufficiency` from raw `waterReserveL × waterAvailability`, never from `supplyL`.
- **Persisted before → after:** Before: full `waterReserveL`, working water system. After: failed pump/structure, `waterSystemStatus.supplyL = 0`; the herd still has `waterAvailability ≈ 1` and `waterSufficiency = 1`; only a notice may be emitted. A ledgerless opening herd receives no care health penalty.
- **Ledger / NAV:** No cash/NAV effect from failed supply beyond a notice; production/milk and mortality remain at the unfailed level until a direct freeze/quality event or another path reduces sufficiency.
- **Exact fix:** Thread `waterSystemStatus.supplyL` (or `failed`/service factors) into the water sufficiency calculation: effective usable water must be `min(waterReserveL, supplyL)` or a daily supply cap, and the fill/tick path must update reserve/failed supply consistently. Include a herd-level water shortage indicator in `herdSufficiency` and couple it to the milk/mortality calculation.
- **Positive regression:** A herd with a full reserve and a failed pump/structure has reduced `waterSufficiency`, lower product output, and higher shortfall mortality, plus a repair action.
- **Negative regression:** A repaired pump/structure with a valid reserve restores normal `waterSufficiency` on the next tick; no double charge.

### F-05 — Shared drought outlet gate is advisory only and not enforced by buyers or alternate outlets

- **Severity:** High
- **Evidence:** source-verified
- **Exact source / caller chain:** `src/farmbench/engine/water-rights.ts#droughtOutletLotBlock` is implemented and called by `#resolveDroughtOutlets`; `resolveDroughtOutlets` is invoked only to build `droughtOutletAdvisory` in `src/farmbench/tools/registry/water.ts#get_water_status`, `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sell_spot`, and `src/farmbench/tools/registry/community.ts#donate`. Actual settlement in those handlers uses `lotConsumptionBlock`/`effectiveGradeForLot`/market prices and never calls `droughtOutletLotBlock` as a gate. There is no other caller.
- **Persisted before → after:** Before: drought event active, lot grade `US No. 1`. Advisory returns `condemned` at severity ≥ 1; after `sell_spot`/`donate`, the actual lot still leaves at ordinary grade/price (subject to the ordinary shared safety block), with no drought state change.
- **Ledger / NAV:** Full ordinary sale proceeds or donation standing rather than a drought dock/refusal; no drought refund/clawback state.
- **Exact fix:** Move the drought authority into `src/farmbench/tools/settlement-guard.ts#assertLotSettlement` (or the shared `sharedOutletLotBlock` call path) so every outlet invokes it before cash/standing and uses its `grade`/`payableMultiplier`; expose a hard code such as `DROUGHT_LOT_REFUSED` for condemned lots; retain advisory only for discovery.
- **Positive regression:** A drought-condemned lot is refused at spot, donation, neighbour trade, feed diversion, custom, insurance, salvage and collateral; a partially stressed lot is docked once at the same multiplier.
- **Negative regression:** A sound, non-drought lot still sells/donates normally; caller grade/price/buyer aliases are echoed and cannot clear the gate.

### F-06 — Burst-spill cleanup, reportability and containment have no live public caller

- **Severity:** High
- **Evidence:** source-verified
- **Exact source / caller chain:** `src/farmbench/engine/water-operations.ts#burstSpillOutcome`, `#clearBurstWithSpillContainment`, `#applyBurstSpillContainmentIfEnabled` and `#burstSpillContainmentView` exist; the only caller of `clearBurstWithSpillContainment` is `applyBurstSpillContainmentIfEnabled`, which has no caller in `src/`. `src/farmbench/tools/registry/infrastructure.ts#repair_burst_pipe` clears `burstUntilDay`/`burstCostPosted` directly and only recognizes the Night 65,000c bill. `waterSystemStatus` accepts an optional `fieldId` to expose `burstSpillContainment`, but the public `get_water_status`/`manage_water_ops status` paths never pass a field id.
- **Persisted before → after:** Before: active burst stamp/field; after `repair_burst_pipe`: stamp cleared, no `extendedSystems.waste.spills` record, no `burstSpillVolumeL`/`burstSpillReportable`/containment day, no `SPILL_REPORTABLE` notice, no 8,000c cleanup debit.
- **Ledger / NAV:** Only the 65,000c repair is charged (Night or tool), never the 8,000c superset spill cleanup; no waste penalty/containment path.
- **Exact fix:** Wire `clearBurstWithSpillContainment` into `repair_burst_pipe` (or call `applyBurstSpillContainmentIfEnabled` from a registered action) after the repair bill is recognized; pass field id to `waterSystemStatus` from `get_water_status`/`manage_water_ops` and emit the spill notice. Use a once-key keyed by field/year/day so repeated repair/replay is idempotent.
- **Positive regression:** Repairing a burst records a spill volume, reportability, containment day, 8,000c `repairs`/cash post and a notice once; the `burstSpillContainment` readout is populated.
- **Negative regression:** Replaying the repair or sending a second call does not post again and returns an idempotent cleared/already-contained result.

## Medium

### F-07 — Expired water right is reported as generic `NO_WATER_RIGHT` with no enabling tool at order time

- **Severity:** Medium
- **Evidence:** source-verified
- **Exact source / caller chain:** `src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility` calls `ensureFieldWater`; when it returns undefined for an expired right, the function returns `NO_WATER_RIGHT` without checking `expiresYearIndex`. `src/farmbench/tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates` returns that code directly with no `enablingTool`. `WATER_RIGHT_EXPIRED` is distinguished only in `#applyIrrigateCompletion` and the observation refinement (`observe-alerts.ts`).
- **Persisted before → after:** Before: held right expired; an `irrigate_field` call leaves state unchanged and returns `NO_WATER_RIGHT` (no direct purchase hint). The observation can say `WATER_RIGHT_EXPIRED`.
- **Ledger / NAV:** No cash; no NAV change; but the rejected action lacks a direct remediation label.
- **Exact fix:** In `checkIrrigationFeasibility`, detect a held right with `expiresYearIndex < yearIndex` before/after `ensureFieldWater` and return `WATER_RIGHT_EXPIRED_CODE` with `enablingTool: 'buy_water_right'`; mirror the same in `assertIrrigationOrderGates` for any refusal code that has a known remedy.
- **Positive regression:** An expired right returns `WATER_RIGHT_EXPIRED`, names `buy_water_right`, and purchasing a renewal permits the order.
- **Negative regression:** A no-right field still returns `NO_WATER_RIGHT`; no caller can clear expiry by label.

### F-08 — Water-system condition has a binary supply cliff and monthly wear cannot reach it in one year

- **Severity:** Medium
- **Evidence:** source-verified
- **Exact source / caller chain:** `src/farmbench/engine/water-operations.ts#waterSystemStatus` uses `structure.condition` only in `failed = condition <= 0 || serviceFactor <= 0`; `supplyL` does not multiply by condition. `src/farmbench/engine/finance/structure-wear-night.ts#structuresWearNight` subtracts 0.5 every 30 days. Starting condition 70 yields ~64 after one 365-day year with no storm.
- **Persisted before → after:** Before: condition 5 (damaged) → supplyL full; after: condition 0 → sudden 0. No intermediate capacity loss or recorded derate.
- **Ledger / NAV:** No cost until failure; structure NAV condition does reflect the write-down, but operational service does not.
- **Exact fix:** Apply a bounded condition factor to `supplyL` (or reuse `STRUCTURE_FAILED_CONDITION_PCT` as the service floor), emit a low-volume/condition alert at the threshold, and make maintenance/wear consequences visible before total failure.
- **Positive regression:** At condition 20/40/80 the water system reports progressively reduced usable supply and an actionable repair; at 0 it fails.
- **Negative regression:** A 100%-condition system remains full; repairs restore the factor without reducing history.

### F-09 — `manage_livestock waterAction=repair` bypasses `repair_structure` work-order gate and per-call cap

- **Severity:** Medium
- **Evidence:** source-verified
- **Exact source / caller chain:** `src/farmbench/tools/livestock/registry-livestock.ts#waterLivestock` `waterAction === 'repair'` computes `gain`/`basis`, charges a single ledger entry and maps the `water_system` structure to `condition: 100`. In contrast `src/farmbench/tools/registry/machinery-repair.ts#repair_structure` requires `constructReady`, a completed construct work order/machine and caps each call at `STRUCTURE_REPAIR_MAX_CONDITION_GAIN_PCT` (25).
- **Persisted before → after:** Before: water system condition 40. After one direct livestock repair: condition 100, cost for 60 points, no new construct work order/downtime; `repair_structure` would have required work order and multiple calls.
- **Ledger / NAV:** `repairs`/cash cost is consistent with basis, but the operational gate and condition-gain history are bypassed; structure NAV jumps to full condition immediately.
- **Exact fix:** Delegate the repair action to the same `repair_structure` authority/gate, or remove the direct path and return a `repair_structure` / `start_work_order` remedy; if an emergency path is intentional, clamp the gain and stamp a named bypass/work-order id.
- **Positive regression:** Direct water repair obeys the same loader/work-order requirement, max gain and cost as `repair_structure`.
- **Negative regression:** A caller cannot skip an active failed-pump or missing construct gate by choosing `manage_livestock waterAction=repair`.

### F-10 — No source/pivot-line contamination state reaches crops or herd water

- **Severity:** Medium
- **Evidence:** source-verified
- **Exact source / caller chain:** `src/farmbench/engine/water-rights.ts#WATER_CALLER_INPUT_HANDLING` and `#resolveIrrigationCallerInputs` reject caller-supplied grade/price/moisture/right overrides, but `WaterAllocationState`/`WellCapacityState`/`FieldState` contain no water-contamination or pivot-line fouling field consumed by `applyIrrigateCompletion`. The only livestock `waterQuality` origin is `waterQualityFromTest` in `src/farmbench/tools/livestock/registry-livestock.ts` (`nitratePpm`/`salinityPpt`), which feeds `waterAvailabilityForHerd` for that herd only; no crop link exists.
- **Persisted before → after:** There is no persisted contaminant state to change from a source or pivot line, so a dirty source cannot be created, persisted, or refused/propagated to crop lots. The existing caller-key refusal works for labels but not for physical source contamination.
- **Ledger / NAV:** No contamination liability, crop refusal, cleaning cost, or NAV effect through an irrigation-source path.
- **Exact fix:** Add a bounded persisted water-quality/contamination seam on the field/source (or catalog source-derived contamination event), have `applyIrrigateCompletion` carry it to soil/crop/livestock quality, and apply the shared outlet safety/refusal gate plus a paid cleaning/treatment path. Keep caller labels non-authoritative.
- **Positive regression:** A contaminated well/pivot line run creates a persisted field/soil/crop flag, forces the shared consumption refusal/dock and paid cleanout; livestock water quality also reflects it.
- **Negative regression:** A clean source passes; a caller-supplied "clean" flag/grade cannot clear a persisted contamination state.

### F-11 — Stock-water records and `stockWaterClearDay` are not year-scoped

- **Severity:** Medium
- **Evidence:** source-verified
- **Exact source / caller chain:** `src/farmbench/engine/water-operations.ts#StockWaterRecord` has `day` but no `yearIndex`; `#checkStockWater` writes `herd.stockWaterClearDay = clock.day`; `#stockWaterHeated` treats `stockWaterClearDay === day` as heated; `#waterOpsAlerts` takes the latest `troughChecks` per herd without a year filter; `src/farmbench/engine/livestock-husbandry.ts#stockWaterOutage` filters `entry.day <= day` only.
- **Persisted before → after:** A frozen record from year 0 day 200 remains the latest across year boundary; on year 1 day ≥200 it can block `water` fill as if frozen, and a year-0 clear day matching a year-1 day can make the trough appear heated.
- **Ledger / NAV:** No cash directly, but stale outage can block the only fill path and reduce herd health/production without a current-day source event.
- **Exact fix:** Add `yearIndex` to `StockWaterRecord` and `stockWaterClearYearIndex` (or absolute ordinal) to the herd; compare absolute day/year in `stockWaterHeated`, `stockWaterOutage` and `waterOpsAlerts`; expire prior-year records from active alerts while retaining history.
- **Positive regression:** After rollover, a prior-year frozen check is shown as historical and cannot block a current-year healthy fill; a new current-year frozen check still blocks and is actionable.
- **Negative regression:** A new-year check for the same calendar day does not inherit an old thaw/heater state.

### F-12 — Over-irrigation is clamped instead of producing waterlogging/erosion/runoff consequences

- **Severity:** Medium
- **Evidence:** source-verified
- **Exact source / caller chain:** `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion` sets `targetWater = min(fieldCapacityMm, waterMm + effectiveMm)` and computes `wastedWaterMm`; `src/farmbench/engine/soil.ts#updateSoilWithFlux` also clamps at field capacity. `src/farmbench/engine/water-rights.ts#fieldWaterSetbackCheck` only lowers `deliveryFactor` to 0.7 and records warnings; it does not call `stampDrainageRunoff`.
- **Persisted before → after:** Before: soil at field capacity - 1mm; applying 50mm still ends at field capacity; only `wastedWaterMm` and `IRRIGATION_OVERAPPLICATION` are written. There is no soil `waterMm > fieldCapacityMm`, no standing water, no `DRAINAGE_RUNOFF_PERSISTED` record from irrigation.
- **Ledger / NAV:** Electricity is charged for the full pumped volume; no erosion/runoff liability or crop waterlogging damage.
- **Exact fix:** Model excess applied water beyond field capacity as a bounded ponding/saturation/routing state (or explicitly document a hard clamp as the chosen model), route surplus through setback/runoff and `waterloggingStressFactor`, and charge any cleanup/containment/pollution liability through one persisted record.
- **Positive regression:** A deliberately excessive irrigation creates bounded saturation/runoff stamps, reduced crop quality and a recovery/cleanup cost.
- **Negative regression:** Applying within the remaining capacity creates no runoff or waterlogging; a caller cannot override the moisture/saturation record.

### F-13 — `waterService` observation ignores failed pump/well assets and can advertise `ok` while order gate refuses

- **Severity:** Medium (observability integrity)
- **Evidence:** source-verified
- **Exact source / caller chain:** `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection` builds `waterService` from `checkIrrigationFeasibility` (right/well/soil) but never calls `failedInfrastructureKinds` or `pumpDependentOrdersGate`. The actual `irrigate_field` handler does call `failedInfrastructureKinds` and can return `IRRIGATION_ASSET_FAILED`.
- **Persisted before → after:** Before: pump `failed=true`; after: observation reports `waterService.status = 'ok'` (or an unrelated feasibility block), while the order gate refuses with `IRRIGATION_ASSET_FAILED`.
- **Ledger / NAV:** None directly; the actionable tool readout misleads/omits the asset id and repair path.
- **Exact fix:** In `fieldDecisionProjection` and `get_water_status`, call `pumpDependentOrdersGate`/`failedInfrastructureKinds` first and publish the failed asset ids and `repair_infrastructure_asset` as the next rejection, matching order-gate precedence.
- **Positive regression:** A failed pump shows `status: blocked`, `nextRejectionCode: IRRIGATION_ASSET_FAILED`, failed asset ids and `repair_infrastructure_asset`, matching `irrigate_field`.
- **Negative regression:** Once repaired, the observation returns to the normal water/right status without a phantom block.

## Low

### F-14 — Water-system structure cannot be rebuilt after sale; no repeat-year restoration path

- **Severity:** Low (repeatability)
- **Evidence:** source-verified
- **Exact source / caller chain:** `src/farmbench/tools/registry/structures.ts#build_structure` accepts only `barn`, `machine_shed`, `grain_bin_hopper`, `flower_cooler`; `sell_structure` permits `water_system` when no live herd is present; once removed, `waterLivestock` returns `PREREQUISITE` for a missing structure.
- **Persisted before → after:** Before: opening `water_system`; after sale with no herd, the structure id is removed and remains absent; a future herd cannot fill or use stock water.
- **Ledger / NAV:** Sale proceeds remove the structure’s NAV; no rebuild capital path exists to restore future stock-water capacity.
- **Exact fix:** Add a priced `water_system` build spec and `build_structure` option (or block the sale with an explicit irreversible warning until a replacement is built). Preserve history and id uniqueness.
- **Positive regression:** A farm can sell and later rebuild a water system at a condition-100 structure with recorded cost; NAV/cash reconcile.
- **Negative regression:** A sold water system cannot be resurrected for free through a stale herd fill; missing structure still returns the prerequisite/repair path.

## Cross-finding regression matrix (proposed, not executed)

| Finding | Positive pair | Negative pair |
|---|---|---|
| F-01 | Zoned irrigation posts right/energy and updates only selected zone | Zoned irrigation with failed/expired gate writes nothing |
| F-02 | Calibration/service raises persisted uniformity for a fee | Caller `uniformityPct` cannot raise persisted uniformity |
| F-03 | Post-dispatch pump failure pauses active order; no water/energy | Repair then resume completes once |
| F-04 | Failed supply lowers herd waterSufficiency/milk; repair restores | Full reserve plus healthy pump unchanged |
| F-05 | Drought-condemned lot refused at all outlets; caller labels do not help | Sound lot sells/donates |
| F-06 | Burst repair records spill + cleanup once and is idempotent | Replay/second repair does not double charge |
| F-07 | Expired right returns expiry + buy tool | No right remains distinct `NO_WATER_RIGHT` |
| F-08 | Condition 20 vs 100 yields proportional supply/alert | Full condition unchanged |
| F-09 | Water repair obeys construct gate/cap | No bypass via livestock water action |
| F-10 | Contaminated source persists refusal and cleanup | Clean source unaffected |
| F-11 | Prior-year frozen check expires after rollover | Current-year frozen check still blocks |
| F-12 | Excess pass creates bounded runoff/waterlogging | Within-capacity pass creates no runoff |
| F-13 | Observation matches failed pump gate and names repair | Repaired asset clears block |
| F-14 | Sold water system can be rebuilt at cost or sale is refused | Missing structure cannot be filled free |

