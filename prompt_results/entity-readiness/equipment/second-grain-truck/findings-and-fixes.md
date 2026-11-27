# Findings and fixes — second grain truck

Ranking: **Critical** = core-loop blocker / state corruption / harness crash / money mint. **High** = advertised capability dead, materially misleading, economically exploitable or major compliance gap. **Medium** = partial mechanic, hidden state or material agent friction. **Low** = localized schema/document/helper drift.

All findings are **source-verified** against the current tree; no dispatcher probe was run, so none claims runtime success.

---

## F-SGT-01 — Critical — Completed haul orders are settled twice

**Finding.** A completed `haul_grain` work order reaches two independent completion call sites in the scheduler's finished-progress loop:

- `engine/scheduler/index.ts:1616-1629` calls `applyFieldOperationCompletion` for every completed order that is not a zoned-committable op. `haul` is not in `ZONE_COMMITTABLE_OPS` (`engine/scheduler/zone-commit.ts:25-35`), so this path runs for haul.
- `engine/scheduler/index.ts:1660-1690` calls `applyCropWorkOrderCompletion` for every completed order with `effectData` when not `(deGated && deZoned)`. `isZoneDEOp('haul')` is false (`engine/crop-zone-commit.ts:40-51`), so this path also runs.
- Both call `applyHaulWorkOrder` (`engine/crop-completion.ts:1452-1454`; `engine/crop-operations.ts:1007-1009`), which removes bushels from the source lot, mints a received lot with the deterministic id `L-${order.id}-ELEV`, posts a 3¢/bu handling fee and increments elevator tickets (`engine/crop-haul.ts:24-110`, `:65`, `:102-104`).

Consequences: if the source lot still has bushels after the first call, the second call mints a **second received lot with the same id** → `assertUniqueIds` fails on inventory lots (`engine/state/invariants.ts:806-809`) at the next tick (harness fault); if the source lot is exhausted, the second call throws `TypeError` and is converted by `failCropSettlement` (`scheduler/index.ts:1682-1689`) into a false failed order. Either way the bushel/elevator ticket accounting is wrong. This is the single most damaging defect for a strategy that creates two haul orders per tick with the second truck.

**Fix.** Make `applyHaulWorkOrder` idempotent per order id: at `engine/crop-haul.ts:30`, return `state` unchanged when `state.inventory.some(lot => lot.id === \`L-${order.id}-ELEV\`)` or when `order` carries a persisted `settled` marker. Cleaner: remove the `haul_grain` branch from `engine/crop-operations.ts#applyFieldOperationCompletion` (`:1007-1009`) and route all haul completions exclusively through `engine/crop-completion.ts#applyCropWorkOrderCompletion`, then guard both paths with the idempotency check. Add a `haul` completion test asserting exactly one received lot and one handling-fee posting per order.

**Positive regression.** One completed haul order of 1,000 bu from a 2,000 bu lot produces exactly one `L-<order>-ELEV` lot of 1,000 bu, one 3,000¢ `storage` debit and one elevator ticket; invariants pass on the next tick.

**Negative regression.** Two completed haul orders bound to two trucks, each referencing the same 2,000 bu lot for 1,000 bu, produce two distinct received lots, two handling postings and no duplicate-id invariant failure; or, if one order is rejected, no lot is created for it.

---

## F-SGT-02 — High — 0.35 L/km distance fuel is dead; trucks burn a 10 L/h fallback

**Finding.** `catalog/data/equipment.json:286` publishes `fuel_l_per_km: 0.35` for both trucks, and `lat.md/machinery-labor.md:17` advertises distance-based fuel. No TypeScript code reads `fuel_l_per_km`: the only occurrence is its schema declaration at `catalog/equipment.ts:104`. The machinery system's catalog view (`engine/machinery-system.ts:53-62`) does not even include the field. `fuelRateLPerHour` (`:378-398`) returns `catalog.fuel_l_per_hour` (null for trucks) and therefore falls back to `FALLBACK_BURN_L_PER_H.truck = 10` (`:83-90`). `machineFuelBurnL` (`engine/machinery.ts:971-995`) multiplies **hours** by that rate. Freight is separately priced at `PROVISIONAL_FREIGHT_CENTS_PER_KM = 185` (`engine/elevator.ts:45`, `:71`), so the tank draw and the freight cash line use unrelated models. The advertised 300 L tank / 0.35 L/km ≈ 857 km radius has no engine basis.

**Fix.** Add `fuel_l_per_km` to `MachineryEquipmentView.machines` (`machinery-system.ts:53-62`); in `fuelRateLPerHour`/`workOrderFuelBurnL`, for operations `haul`/`transport_machine` use `catalog.fuel_l_per_km × haulDistanceKmForDest(order.effectData.dest)` (`engine/task-assignments.ts:250-252`) plus `terrainFuelUplift`, instead of hours × 10; keep hours-based burn for field work. Update the catalog schema consumers and `lat.md/machinery-labor.md` to match.

**Positive regression.** A second truck hauling 1,000 bu to the elevator (18 km, 2 loads) debits 12.6 L from its own tank and `get_machinery_status` shows the reduced `fuelTankL`.

**Negative regression.** A truck that accumulates 10 work hours but travels 0 km does not debit 100 L; its tank draw equals the distance-driven amount only.

---

## F-SGT-03 — High — All buyers share one 5,000 bu/day receiving key

**Finding.** `tools/registry/logistics.ts:112-124` maps `spot_elevator`, `coop_contract`, `processor`, `feed_mill`, `food_hub` and `direct_csa` to the single physical key `'elevator'`. `ELEVATOR_DAILY_BU_CAP = 5,000` (`:86`) is checked per day in both `scheduleHaulBooking` (`:444`) and `schedule_delivery` (`:888`); `unifiedReceivingQueue` (`:376-401`) also folds in `competitorQueueBuForDay` (`:139-147`). `settle_elevator` refuses over-capacity deliveries with `DELIVERY_DEFERRED` (`:1067`). Therefore adding a second truck cannot open a new receiving stream: the extra capacity merely re-orders the same queue, and bushels beyond the cap are deferred. The economic parallelisation claim fails at the receiving bottleneck.

**Fix.** Give each buyer its own receiving key and per-day capacity derived from `context.catalog.grainHandling` receiving profiles (or a published per-buyer table), change `canonicalDeliveryDest` to preserve distinct buyers where capacity is distinct, and have `unifiedReceivingQueue` use that key; expose per-destination remaining capacity in `get_elevator_matrix` so the agent can route the second truck to a free receiver.

**Positive regression.** With the elevator's 5,000 bu booked and processor receiving empty, `haul_load dest=processor` with the second truck's `machine_id` settles and cash posts.

**Negative regression.** With all destination keys full, the second truck's load returns `DELIVERY_DEFERRED` with `deferredBu` and `nextAvailableDay`, and no grain or cash moves.

---

## F-SGT-04 — High — Haul binding never checks the truck, payload, GVW or spring axle limit

**Finding.** `engine/scheduler/machine-capability.ts:107-118` builds `fleetCaps` from **all** catalog machines; a haul order passes whenever any fleet machine advertises `haul`. The per-machine capability check at `:122-140` applies only to `spray` and `harvest`. `logistics.ts:760-765` defaults the bound machine to the first serviceable machine regardless of kind. `truckCapacityBu()` (`engine/elevator.ts:50-56`) is reported as data in `haul_load` (`:832`) but never compared to the bound machine. `grossVehicleWeightLb = 80,000`, `springFrostRestrictionsActive(month)` and `axleLimitLb(month) = 15,000` (`engine/calibrated-livestock.ts:445`, `:448`, `:476-489`, re-exported by `engine/machinery.ts:3-9`) have **no callers** anywhere in `src/`. `checkMachineConfigure` (`machinery.ts:463-524`) checks attachment power/capability only. A combine or tractor can therefore take a haul order, and a Feb overload is never rejected.

**Fix.** In `machineCapabilityVerdict` (`scheduler/machine-capability.ts:68`), for `haul`/`unload_grain`/`transport_machine` require the **bound machine's own** `equipmentId` catalog entry to include the operation. Add a `haulLoadGate` in `engine/crop-haul.ts` (called from `haul_load` before work-order creation and from activation) that: resolves the catalog entry by `machine.equipmentId`, converts `payload_tons` to bushels via `truckCapacityBu`, rejects `bushels > payload` with `PAYLOAD_EXCEEDED`, checks `grossVehicleWeightLb` (80,000) with `GVW_BREACH`, and calls `axleLimitLb(month)` in Feb–Apr with `SPRING_FROST_AXLE_LIMIT`. Stamp the result on the order's `effectData` so settlement consumes persisted truth.

**Positive regression.** The second truck binds to a 25-short-ton load and passes; `unload_grain` binds only to a truck-declared unit.

**Negative regression.** A tractor without `haul` is rejected with `NO_CAPABLE_EQUIPMENT`; a February load with axle >15,000 lb is rejected with `SPRING_FROST_AXLE_LIMIT` and no grain/hours/cash mutation.

---

## F-SGT-05 — High — CDL exemption gate is caller-controlled and skips the owner

**Finding.** `tools/registry-work-order-activation.ts:274-285` accepts `distanceKm`/`distance_km` from the caller and prefers it over the state-derived `haulDistanceKmForDest(order.effectData.dest)` (`:283-285`). A 300 km haul can be activated with `distanceKm: 18` to pass the 150-mile exemption (`engine/task-assignments.ts:174`, `:274-305`). The scheduler's auto-dispatch gate (`engine/scheduler/index.ts:293-304`) applies `cdlGateForHaul` only to hired workers: the owner returns at `:246-256` before any certification/distance check. So the compliance constraint is both forgeable and selectively unenforced.

**Fix.** In `registry-work-order-activation.ts:274-285`, ignore caller `distanceKm` for the regulatory gate and always derive it from `order.effectData.dest` (fall back to `'elevator'`); keep any caller value only as an echoed `ignoredArgs` field. Apply the same `cdlGateForHaul` to `W-owner` in both `registry-work-order-activation.ts` and `scheduler/index.ts#operatorQualifiedForOperation` (or publish and enforce an explicit owner-distance rule).

**Positive regression.** A 300 km processor haul by a hand without a CDL returns `REGULATORY_BLOCK` with `distanceKm: 300` and `exemptMiles: 150`.

**Negative regression.** Supplying `distanceKm: 18` for the same 300 km order still returns `REGULATORY_BLOCK`; a short 18 km elevator run still passes for the owner.

---

## F-SGT-06 — Medium — 500 km service clock and odometer are unwired

**Finding.** `MACHINE_SERVICE_DISTANCE_KM = 500` (`engine/machinery.ts:338`) has no caller; `machineServiceOverdue` (`:406-408`) and `machineOdometerKm` (`:1361-1368`) have no callers either. `recordMachineDistanceKm` is called only from `applyMachineOdometer` (`engine/machinery-system.ts:973-988`), which returns immediately outside `realism_v1`; and even in `realism_v1` the accumulated `odometerKm` is never read to gate service. `get_machinery_status` reports hours-until-service but not the odometer. The "service every 100 engine-hours or 500 km" contract is therefore half-implemented.

**Fix.** Wire `machineOdometerKm` into `engine/machinery-system.ts#runScheduledMaintenance` (`:1139-1235`) and `engine/observe-alerts.ts` (`:717-726`): due when `hoursUntilService <= 0 || odometerKm - lastServiceOdometerKm >= 500`; stamp `lastServiceOdometerKm` at maintenance; expose `odometerKm` in `get_machinery_status`. Either record the odometer for all rulesets or make the realism-only gating explicit in the tool output.

**Positive regression.** A truck at 501 km since last service shows a due-service alert and `schedule_maintenance` resets both clocks.

**Negative regression.** A truck at 499 km with 50 service hours remaining is not due.

---

## F-SGT-07 — Medium — `sell_spot.truckId` is a scheduling flag, not a truck binding

**Finding.** `tools/registry/markets-tool-sell-spot.ts:222-241` treats a non-empty `truckId`/`truck_id` only as proof that the agent "wants scheduling" and calls `scheduleHaulBooking`; `scheduleHaulBooking` (`logistics.ts:418-474`) creates a haul work order without binding that truck, and `haul_load` defaults to the first serviceable machine (`logistics.ts:760-765`). So an agent cannot direct the second truck through the advertised `sell_spot` path; it must switch tools to `haul_load` with `machine_id`.

**Fix.** Pass `truckId` through `scheduleHaulBooking` into `createOperationWorkOrder`/`activateOperationWorkOrder` as `machineId`, validating that the resolved `MachineState.equipmentId` has `haul` capability (F-SGT-04); echo the bound `machineId` in the result.

**Positive regression.** `sell_spot` with `scheduleHaul: true, truckId: M-2` creates a haul order bound to the second truck's id.

**Negative regression.** An unknown or non-haul `truckId` returns `UNKNOWN_MACHINE`/`NO_CAPABLE_EQUIPMENT` and creates no order.

---

## F-SGT-08 — Low — Factory-option arguments missing from buy/lease provider schemas

**Finding.** `buy_machine`/`lease_machine` handlers read `options`/`optionIds`/`option_ids` (`tools/registry/machinery.ts:141`, `:344`, `:713`) and validate them through `parseAcquisitionOptions` (`:136-166`), but `input-schema-fallbacks.json#tools.buy_machine` and `#tools.lease_machine` do not list those keys, and `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:422-571`) does not include them. The provider-facing closed schema (`tools/registry.ts:243-255`) therefore rejects the arguments the handler supports, while dispatch validation (`runner/tool-validation.ts`, `VALIDATION_ARG_KEYS` from `ALL_TOOL_ARG_KEYS`) accepts them — a schema-parity drift.

**Fix.** Add `options`, `optionIds` and `option_ids` to `COMMON_TOOL_ARG_KEYS` in `input-schema-fallbacks.ts:422-571` (or to the per-tool entries for buy/lease), regenerate the schema manifest, and keep `lat.md/tool-domains.md#Schema fallbacks` in sync.

**Positive regression.** A provider tool call to `buy_machine` with `{ equipmentId: 'grain_truck_second', options: ['guidance_rtk_kit'] }` validates and returns `optionsApplied`.

**Negative regression.** An unknown option id still returns `VALIDATION_ERROR` with `field: 'options'` before any cash or machine mutation.
