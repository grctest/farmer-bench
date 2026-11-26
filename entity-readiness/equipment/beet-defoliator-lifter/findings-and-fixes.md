# Findings and fixes — `beet_defoliator_lifter`

Evidence class for every finding below: **`source-verified`** (derived from current `src/`); **no runtime probe was executed**, so no finding claims a dispatcher success or failure. Ranking: **6 High, 4 Medium, 3 Low, 0 Critical**. No state corruption, harness crash, or money mint was source-verified.

Severity key: Critical = core-loop blocker / state corruption / harness crash / money mint; High = advertised capability dead, materially misleading, economically exploitable or major compliance gap; Medium = partial mechanic, hidden state or agent friction; Low = localized schema/document/helper drift.

---

## BDL-001 — High — Bound-machine crop scope is not enforced at harvest activation

**What:** For a `harvest` order with no `headerId`, `machineCapabilityVerdict` only asks whether *any* catalog machine covers the crop (`src/farmbench/engine/scheduler/machine-capability.ts:202-217`), and `resolveMachineBinding` checks crop scope only on an explicitly supplied header (`src/farmbench/tools/registry-work-order-activation.ts:803-850`). The `beet_defoliator_lifter`'s `[sugar_beet]` scope (`catalog/data/equipment.json:791`) is therefore stored but never consulted when the set is the bound machine or the attached implement. A potato harvest can bind the beet set because the potato lifter exists in the catalog; caller labels are not the issue — the check is simply fleet-wide.

**Fix:** In `engine/scheduler/machine-capability.ts#machineCapabilityVerdict`, when `order.operation === 'harvest' && order.effectData?.kind === 'harvest_crop'`, resolve the effective harvest implement (`headerId` ?? configured header ?? attachment equipmentId ?? `machine.equipmentId`) and require `headerCoversCrop(effectiveImplement.crop_scope, cropId)` **and** `harvest` in its capabilities; return `IMPLEMENT_INCOMPATIBLE` with `reason` and `enablingTool: configure_machine` when it fails. Apply the same check in `tools/registry-work-order-activation.ts#resolveMachineBinding` for the attachment path, so auto-dispatch and explicit activation agree.

- **Positive regression:** activate a sugar-beet harvest with the beet set bound → `OK`/`QUEUED`; potato harvest with the potato lifter bound → `OK`.
- **Negative regression:** potato/corn harvest with the beet set as the only effective implement → `IMPLEMENT_INCOMPATIBLE`, no work order mutated, observation names an enabling tool.

## BDL-002 — High — Co-op-contract-only marketing is a priced fallback, not a gate

**What:** `CONTRACT_GATED_CROPS` includes `sugar_beet` (`engine/timing-curves.ts:798-802`) but `contractSettlementMode` deliberately returns `spot_fallback` without a contract and `CONTRACT_FALLBACK_FACTOR = 0.8` (`:813-822`); harvest settlement applies that factor (`engine/crop-completion.ts:950-955`). The agent can lift and settle sugar beet with no co-op contract at 20% less value. The same missing-hard-gate class appears in acquisition: `buy_machine` rejects only cash/loan problems (`tools/registry/machinery.ts:418-429`), so an order placed too late for the lifting window is accepted and merely arrives next year.

**Fix:** Add an explicit settlement gate for `sugar_beet` in `engine/crop-completion.ts#applyHarvestCompletion` keyed off `hasOpenContractForCrop` (`:328`), returning a specific `NO_COOP_CONTRACT` with `enablingTool` for the contract tool, or — if the 0.8× fallback is a deliberate product choice — publish it as a named alert in `engine/observe-alerts.ts` and in the tool result so the "contract-only" claim is not silently false. For the lead-time case, add a day-vs-window check in `buy_machine.invoke` (and `lease_machine.invoke`) that rejects `OUTSIDE_LIFTING_WINDOW` with the catalog window and the computed `availableDay`.

- **Positive regression:** with an open co-op contract, sugar-beet lot settles at full factor; new set ordered on day 1 with 42-day lead inside the window → `OK`.
- **Negative regression:** no contract → explicit refusal/alert (or exactly 0.8× disclosed); day-300 order for the current lifting window → `OUTSIDE_LIFTING_WINDOW`, cash untouched.

## BDL-003 — High — The 10–30 day clamp and frost protection do not exist as live state

**What:** `rootHoldingDays` derives a 10–30 day `curingDays` from the catalog (`engine/crop-quality.ts:177-186,251-275`) and `store_root_crop` echoes it once (`tools/registry/storage.ts:1486-1491`), but there is no clamp/hold state seam: `advanceStoredCropQuality(lots, clock)` accepts only lots and a clock and ages quality by `storability` and elapsed days (`engine/crop-quality.ts:465-511`); no weather, structure temperature or `frostProtected` flag is read. `buildObservation` has no clamp-day readout.

**Fix:** Add a persisted `frostProtected?: boolean` and `clampHoldDays` to `InventoryLotState.storageQuality` (or the root-storage structure), expose them through `store_root_crop` arguments and `get_storage_status`, and change `engine/agronomy.ts:1363-1366` to call `advanceStoredCropQuality(state.inventory, clock, { temperatureC, frostProtected })`. In `crop-quality.ts`, apply a bounded nightly frost haircut when `temperatureC < 0 && !frostProtected`, and reject/alert clamp holds outside 10–30 days. Add the flag to `engine/state/invariants-extra.ts`.

- **Positive regression:** protected clamp over three freeze nights keeps grade/sugar value; unprotected lot loses a bounded share and regrades via `regradedRootGrade`.
- **Negative regression:** non-root lots and above-freezing nights are byte-identical; hold <10 or >30 days returns a specific validation code.

## BDL-004 — High — Catalog 2.5 ac/h / 3 m capacity never reaches work-order progress

**What:** `acres_per_hour` is read only by advisory catalog economics (`catalog/economics.ts:148-163`). Work-order `areaRateAcH` comes from `createOperationWorkOrder`'s hardcoded `implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8` (`tools/registry-work-orders.ts:316-320`) via `engine/physics.ts:75-78`; `machineWorkRateFactor` only scales condition (`engine/scheduler/index.ts:598-602`). The advertised specialist rate is therefore not achievable by a normal tool call, and the tractor/lifter attachment does not change the plan.

**Fix:** In `tools/registry-work-orders.ts#createOperationWorkOrder`, resolve `implementWidthM`/`speedKmh` from the bound machine's catalog equipment and attached implement (3 m for this set) and derive `areaRateAcH` from catalog `acres_per_hour` when present, falling back to physics only when the field is silent; stamp the resolved rate on the order so scheduler and observation agree. Reject caller-supplied `implementWidthM`/`speedKmh` that contradict the bound implement (echo in `ignoredArgs`).

- **Positive regression:** a sugar-beet harvest with the 3 m lifter plans ≈2.5 ac/h and completes a 10 ac field in ≈4 field-hours at condition 100.
- **Negative regression:** a non-harvest implement or missing catalog entry falls back to legacy physics unchanged; caller override cannot inflate the rate.

## BDL-005 — High — The set itself never enters the wear / fuel / cold regime

**What:** The catalog gives the lifter `fuel_capacity_l: null` and `fuel_l_per_hour: null` (`catalog/data/equipment.json:783,797`). `fuelCapacityFor` returns null (`engine/machinery-system.ts:407-413`), so `machine.fuelTankL` stays undefined; burn, dry-tank pause, `coldStartFailureRisk` and `applyMachineColdExposure` all require a defined tank (`:192-203,253-258,276-288,182-185,1087`). Wear/hazard/condition are applied only to `order.machineId` (`:159-260`), and whether that is the tractor or the lifter depends on sorted machine ids (`tools/registry-work-order-zones.ts:286-326`). Consequence: lifting does not wear the lifter, does not threaten breakdown, and does not expose it to cold-start or overnight cold-soak.

**Fix:** On activation, stamp the effective harvest implement id on the work order (e.g. `effectData.implementMachineId`); in `createMachinerySystem.run`, apply wear/hours/hazard/fuel to both the power unit and the stamped implement (implement wear scaled by its own `machineWorkRateFactor`/condition), and let `applyMachineColdExposure` process implements that are not laid up even without a tank using the tractor's fuel state as the winter-diesel proxy. Alternatively give specialist harvesters an explicit implement fuel/wear profile in the catalog and route them through the existing regime.

- **Positive regression:** a muddy sugar-beet lift lowers the lifter's condition and resale value, raises its `breakdownHazard`, and a freeze night with summer diesel reduces its condition unless laid up.
- **Negative regression:** an idle, laid-up or undelivered set accumulates no hours/wear/cold loss; tractor-only tasks leave lifter condition unchanged.

## BDL-006 — High — Laid-up set is still hitchable; no un-lay-up transition

**What:** `lay_up_machine` charges 8,500¢ and sets `laidUp`, `layUpRequested`, `layUpYearIndex` (`tools/registry/machinery-logistics.ts:704-810`). `laidUp` is read by observation and the night cold-soak pass only (`observe-alerts.ts:931-938`, `observe-views.ts:1211`, `machinery-system.ts:1088`); `machineCapabilityVerdict`, activation and `capacityResourcesForState` never check it. No tool clears `laidUp`, so "cannot be hitched without an activation path" and "un-lay-up is a real non-destructive transition" are both false.

**Fix:** Add a `MACHINE_LAID_UP` verdict in `engine/scheduler/machine-capability.ts#machineCapabilityVerdict` and the early guards in `tools/registry-work-order-activation.ts#activateOperationWorkOrder`, with `enablingTool: unlay_machine`; add an `unlay_machine` tool that clears `laidUp`/`layUpRequested` for the next crop year (idempotent, no cash movement) and is provider-visible.

- **Positive regression:** laid-up set activated → `MACHINE_LAID_UP` with enabling tool; after `unlay_machine`, activation succeeds.
- **Negative regression:** a machine laid up in a prior year, or never laid up, activates exactly as today; repeated `unlay_machine` is a no-op `OK`.

## BDL-007 — Medium — Sugar, tare, clamp days and frost risk are not observable after harvest

**What:** `sugarBeetQuality` persists sugar/tare fractions and `curingDays` on the lot (`engine/crop-quality.ts:411-437`), but `engine/observe.ts#buildObservation` / `engine/observe-views.ts` expose only field frost/trafficability, and no read tool surfaces `storageQuality`; the only echo is inside the `store_root_crop` result (`tools/registry/storage.ts:1486-1491`).

**Fix:** Add a bounded `rootLotQuality` view to `engine/observe-views.ts` (id, cropId, sugarPct, tarePct, grade, clampDays = currentOrdinal − storedOrdinal, frostProtected, storageLossPct) and include it in `buildObservation` and `get_storage_status`; add an alert when `clampDays > 30`.

- **Positive regression:** after storing a sugar-beet lot, observation reports the exact persisted sugar/tare/clamp-day values and the next enabling tool (`deliver_to_coop`).
- **Negative regression:** grain lots and lots without `storageQuality` are unchanged and add no fields.

## BDL-008 — Medium — 500 km service interval is realism-only

**What:** `MACHINE_SERVICE_DISTANCE_KM = 500` exists (`engine/machinery.ts:338`) but `applyMachineOdometer` is gated to `realism_v1` (`engine/machinery-system.ts:973-988`), and `machineServiceOverdue` is hours-only (`:406-408`). Under the persona's `standard` ruleset the 500 km element never triggers service.

**Fix:** Either track distance for tractors/specialist sets in `standard` via the same `recordMachineDistanceKm` seam (remove the ruleset gate where the catalog supplies a width/speed plan) or make `machineServiceOverdue`/`maintenanceDue` explicitly hours-only in `standard` and document the km element as `realism_v1`-only in `lat.md/machinery-labor.md`.

- **Positive regression:** 500 km of field travel marks service due in `standard` and `maintenanceDue` lists it.
- **Negative regression:** `standard` runs without distance data remain hours-only and hash-stable for non-machinery seams.

## BDL-009 — Medium — Which machine owns lift wear is order-dependent hidden state

**What:** `bindRunnableCropWorkOrder` iterates sorted machine ids (`tools/registry-work-order-zones.ts:286-326`) and `machineCapabilityVerdict` lets any owned harvest-capable machine satisfy a tractor binding (`machine-capability.ts:122-140`). Buying the tractor first assigns wear/hours to the tractor; buying the lifter first assigns them to the lifter. The agent cannot see or choose the effective implement.

**Fix:** Make auto-binding operation-aware: prefer an owned machine whose catalog entry has the operation capability (harvest → the beet set), bind the tractor as its attachment, and stamp the chosen `implementMachineId` on the order; expose the choice in the activation result and observation.

- **Positive regression:** harvest always binds the beet set with a 300 hp tractor attachment regardless of purchase order; the result names both ids.
- **Negative regression:** spray/plant continue to bind sprayer/planter by capability, not by id order.

## BDL-010 — Medium — No defoliator-height / lifter-depth / cleaner-setting seam

**What:** `CALIBRATION_KINDS` correctly avoids inventing a beet-specific kind (`engine/calibration.ts:35-40`), and `applyCalibrationConsequences` has sprayer/planter/tyre branches only (`engine/machinery-system.ts:620-716`); the combine kind affects fuel by +5% when overdue (`:465-490`). There is no persisted tolerance setting for defoliator height, lifter depth or cleaner, so a bad setting cannot be disclosed or penalised.

**Fix:** Decide explicitly: if the capability is to be advertised, add a `specialist_harvest` calibration kind with persisted tolerances (`defoliatorHeightCm`, `lifterDepthCm`, `cleanerSetting`) and a bounded sugar/tare consequence in `harvestQualityOverlay` plus an `applyCalibrationConsequences` branch; otherwise keep the honest absence and add a short note in `lat.md/machinery-labor.md`/`crop-operations.md` that no such setting is simulated.

- **Positive regression:** an out-of-tolerance lifter depth lowers sugar grade and posts a named notice before settlement; recalibration restores the neutral factor.
- **Negative regression:** a calibrated or unset lifter leaves sugar/tare byte-identical; planter/sprayer/tyre branches unchanged.

## BDL-011 — Low — Leased set prices a repair at the 1¢ floor

**What:** `lease_machine` creates the machine with `resaleValueCents: 0` and `fullConditionValueCents: 0` (`tools/registry/machinery.ts:793-794`); `dealerRepairQuoteCents` → `repairQuoteCents(0, gain, express)` → `max(1, …)` (`engine/machinery.ts:590-596,605-615`), so any condition gain on a leased set costs 1–2¢.

**Fix:** Price leased machine repairs from the catalog `purchase_price_cents` basis stamped as `fullConditionValueCents` at lease time, or reject `repair_machine` for `leased === true` assets with a specific `LEASED_ASSET` code.

- **Positive regression:** leased set repair quotes from the catalog basis and posts matching cash; owned set quotes unchanged.
- **Negative regression:** a machine with a zero value basis and no catalog row fails closed with `VALIDATION_ERROR`, never a 1¢ charge.

## BDL-012 — Low — Stale "intentional-unwired" annotation on live calibration helpers

**What:** `engine/calibration.ts:1-2` declares all calibration helpers unwired, but `calibrationFuelUpliftPct` is consumed by `engine/machinery-system.ts#regimeFuelUplift:473-478`. The same class of drift puts the 5 L reserve in `fuelBurnAgainstReserve` while prompt/doc text attributes it to `machineFuelBurnL` (`engine/machinery.ts:912-932` vs `:971-995`).

**Fix:** Narrow the comment to the genuinely unwired helpers and update the `lat.md/machinery-labor.md` sentence that names `machineFuelBurnL` for reserve enforcement to name `fuelBurnAgainstReserve`/`FUEL_TANK_RESERVE_L`.

- **Positive regression:** documentation check finds no `@intentional-unwired` marker on a symbol with a live caller.
- **Negative regression:** genuinely unwired helpers remain marked; no behavior change.

## BDL-013 — Low — Used acquisition bypasses the 42-day lead

**What:** `buy_machine` sets `leadTimeDays = used ? 0 : equipmentLeadTimeDays(equipment)` (`tools/registry/machinery.ts:333,355`). The used condition (58, 2,000 h, 4,462,500¢) is otherwise correct (`engine/machinery.ts#USED_MACHINE_CONDITION:335`), but the used path delivers instantly, which the prompt's buy-or-lease lead expectation does not anticipate.

**Fix:** If same-tick used delivery is intended (it is documented in the handler comment at `:331-332`), publish it in the tool description and `lat.md/machinery-labor.md`; otherwise apply a shorter catalog-backed used lead instead of zero.

- **Positive regression:** `used:true` order shows `leadTimeDays` and `delivered` consistent with the documented policy; new order still shows 42.
- **Negative regression:** new/lease acquisitions remain 42 days; no cash or id changes.
