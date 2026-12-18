# Findings and fixes - grain trucks and hauling

Run identity: seed 1, standard (`realism_v1`), full observability, baseline,
standard difficulty, pragmatist, 365 days. No runtime probe. Every finding below
is **source-verified** against current `src/farmbench/**` unless marked otherwise.

## Resolved since prior audit

The prior report in this folder (historical, committed-artifact) carried two
findings. Neither is resolved by current source:

- **F-05-01 - Payload and axle limits always convert bushels at 56 lb - STILL OPEN.**
  `src/farmbench/engine/crop-haul.ts#haulLoadGate` still uses
  `DEFAULT_BUSHEL_WEIGHT_LB` for both `payloadBu` and `loadLb`, and the same 56 lb
  constant still feeds `src/farmbench/engine/scheduler/index.ts#haulComplianceVerdict`
  and the activation axle gate in `src/farmbench/tools/registry-work-order-activation.ts`.
  No new gate closes it.
- **F-05-02 - "GVW" compares the grain load, not gross vehicle weight - STILL OPEN.**
  `haulLoadGate` still compares `bushels * 56` with the 80,000 lb limit and models
  no truck/trailer tare; under the 25-short-ton payload gate the grain alone can
  never reach 80,000 lb.

The prior report's all-gates "PASS" verdicts are historical claims, not current
truth: this pass found unreachable spill/trailer seams and distance/booking/freight
defects that those verdicts did not record.

## Critical

None. No path found that mints cash or NAV without a real asset/lot movement, or
that corrupts the ledger.

## High

### F-05-03 - High - Haul work orders are planned from field geometry, so truck fuel, odometer, duration and wear ignore the haul route and the bushels

- File/symbol: `src/farmbench/tools/registry-work-orders.ts#planOperationCapacity`
  (lines 573-717) -> `src/farmbench/tools/registry-work-order-zones.ts#planForZoneRequest`
  (240-266) -> `src/farmbench/engine/physics.ts#planOperation` (33-101);
  `src/farmbench/engine/scheduler/work-orders.ts#createWorkOrder` (653-654
  `totalDistanceKm: input.plan.distanceKm`); consumed by
  `src/farmbench/engine/machinery-system.ts#roadHaulBurnL` (792-827),
  `#chargedRoadKm` (829-838) and `#applyMachineOdometer` (2361-2386).
- Caller chain: `haul_load` -> `createOperationWorkOrder('haul', ..., {kind:'haul_grain'})`
  -> `planOperationCapacity` -> `planForZoneRequest` -> `planOperation(field,
  {implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8})` -> work order
  `totalDistanceKm`/`areaRateAcH`/time. Dispatch advances progress; the Night
  machinery pass burns `chargedRoadKm * catalog.fuel_l_per_km * truckLoads` and
  adds `lastProgressHours * 10 km/h` to the odometer.
- Persisted before/after: before, no order. After, the order carries a plan
  derived from the source field's acres/width/length (opening field 40 ac,
  200 m x 809 m: 34 passes, ~28.2 km, ~5.6 h), not the 18 km elevator leg or the
  loaded bushels. A 10-acre field plans ~7.5 km, a 100-acre field ~69 km, and a
  caller-supplied `acres` (accepted by `acresForZoneCreate`) scales the haul plan
  directly even though the haul effect is bushel-quantified.
- Ledger/NAV effect: fuel cost per 892-bu load is ~9.9 L (opening field), ~2.6 L
  (10 ac) or ~24 L (100 ac) instead of ~6.3 L at 18 km; the odometer reaches the
  500-km service clock after ~9 opening-field hauls instead of ~28 real ones,
  forcing `DUE_SERVICE` refusals and repairs; condition wear follows the same
  inflated hours. NAV falls faster than the real trip would cause.
- Exact fix: add a haul/transport branch to `planOperationCapacity` (or a new
  `planHaulOperation`) that sets `distanceKm` from the persisted destination via
  `haulDistanceKm`/`haulDistanceKmForDest` and `timeHours` from truck speed,
  loads and queue, leaving field geometry to field operations. Feed the same
  distance to `regulatoryHaulDistanceKm` and `roadHaulBurnL`.
- Regressions:
  - Negative: haul 900 bu from a 10-acre and from a 100-acre source with the
    same destination - assert the same fuel litres, the same odometer delta and
    the same order hours; current source gives ~9x different fuel.
  - Positive: haul 900 bu 18 km vs 42 km - assert fuel scales 42/18 and the CDL
    gate reads the same distance.

### F-05-05 - High - Machine and haul spill seams have no trigger, so spill containment, cleanup, spread and reporting can never occur

- File/symbol: `src/farmbench/engine/machinery.ts#recordMachineSpill` (2346-2374),
  `#containMachineSpill` (2377-2380), `#cleanMachineSpill` (2383-2389),
  `#machineSpillObservation` (2447-2475); `src/farmbench/engine/machinery-system.ts#settleMachineSpills`
  (2005-2140, invoked at 680); `src/farmbench/engine/crop-haul.ts#recordHaulSpill`
  (117-149), `#containHaulSpill` (155-178), `#haulSpillContained` (185-190).
- Caller chain: none. No tool, Night pass or event in `src/farmbench/**` calls any
  of these writers; `get_spill_status` reads the separate waste-spill records from
  `record_spill`/`contain_spill`, which never set `machine.spill` or the
  `HAUL-SP-<order>` id.
- Persisted before/after: a machine never carries `spill`; `settleMachineSpills`
  iterates zero spills; no `spreadFieldId`, `spreadImplementId`, `workerExposed`,
  cleanup posting or violation is ever written.
- Ledger/NAV effect: none - the documented 2,800c containment and
  3,600c + 15c/L cleanup, liability and worker exposure cannot post.
- Exact fix: trigger `recordMachineSpill` from a real event (breakdown, implement
  structural break, fuel-tank leak) and expose contain/clean actions (or route via
  `respond_to_incident`); wire the haul spill helpers from a haul failure path.
  Otherwise remove the seam and the doc claim.
- Regressions:
  - Negative: force a 30 L hydraulic release - assert a `MACHINE_SPILL` notice,
    `MACHINE_SPILL_UNREPORTED` while uncontained and reportable, then contain +
    clean -> exactly one 4,050c cleanup posting.
  - Positive: a haul with no release leaves machine, ledger and notices unchanged.

## Medium

### F-05-01 - Medium - Payload, GVW and axle limits convert every crop at 56 lb/bu instead of the lot's test weight

(Still open from the prior audit; full text in the prior section.) Exact fix:
thread the lot's persisted `testWeight` (harvest stamps it in
`src/farmbench/engine/crop-completion-harvest.ts`) or `BUSHEL_WEIGHT_POUNDS` from
`src/farmbench/core/units.ts` into `haulLoadGate`, `haulComplianceVerdict`, the
activation axle gate and the worker `activeLoad` readout through one helper.
Regressions: negative: 892 bu wheat at 60 lb/bu -> `PAYLOAD_EXCEEDED` with
`capacityBu: 833`; positive: 892 bu corn at 56 lb/bu -> accepted; negative:
803 bu wheat in a spring-frost month -> `SPRING_FROST_AXLE_LIMIT`; positive:
803 bu corn -> accepted (per-axle 14,989 lb).

### F-05-04 - Medium - Trailer-bed carryover cannot happen, and its refusal names the unregistered `clean_trailer_bed`

- File/symbol: `src/farmbench/engine/crop-haul.ts#TRAILER_CLEANOUT_ENABLING_TOOL`
  (40), `#TRAILER_CARRYOVER_DOCK_RATE` (34, never read), `#trailerCarryoverBlocked`
  (202-223), `#recordTrailerBedCleanout` (231-298), `#stampTrailerBedLoad`
  (304-328), `#applyHaulWorkOrder` (512-537); state seam
  `TrailerBedState` (68-77); invariants in
  `src/farmbench/engine/state/invariants-extra.ts` (3408-3454).
- Caller chain: no public tool or Night pass writes `extendedSystems.trailerBeds`;
  `recordTrailerBedCleanout` has no caller; no tool named `clean_trailer_bed`
  exists in `TOOL_REGISTRY` (all registry groups checked).
- Persisted before/after: opening state has no `trailerBeds`; `trailerBedsFor`
  returns `{beds: []}`; `stampTrailerBedLoad` no-ops; `trailerCarryoverBlocked` is
  always false. If a bed record were seeded, a different-product haul would append
  `TRAILER_CARRYOVER_BLOCKED` naming a phantom tool and no cash could clear it.
- Ledger/NAV effect: the 5,000c cleanout never posts; a contaminated trailer is
  never docked (the 2% dock constant is unused).
- Exact fix: register `clean_trailer_bed` (invoke `recordTrailerBedCleanout`) and a
  bed registration or first-load stamp, or delete the gate, notice and doc claim.
- Regressions:
  - Negative: register a bed, haul wheat, then attempt corn ->
    `TRAILER_CARRYOVER_BLOCKED`; `clean_trailer_bed` posts 5,000c once; corn then
    hauls.
  - Positive: an unregistered trailer hauls any product unchanged.

### F-05-06 - Medium - `sell_spot` with `scheduleHaul` books a haul with no freight charge (and activates it when a truck is named)

- File/symbol: `src/farmbench/tools/registry/logistics.ts#scheduleHaulBooking`
  (593-787), called from `src/farmbench/tools/registry/markets-tool-sell-spot.ts`
  (344-371). Compare the freight post in `haul_load` (1230-1246).
- Caller chain: `sell_spot` with `scheduleHaul: true` or `truckId` ->
  `scheduleHaulBooking` -> `createOperationWorkOrder('haul', ..., haul_grain)` ->
  optional `activateOperationWorkOrder`; it never posts `freightCostCents`.
- Persisted before/after: booking added, haul order created/activated, cash
  unchanged. `haul_load` for the same route credits cash by
  `distanceKm * truckLoads * 185`.
- Ledger/NAV effect: `marketing` expense and cash reduction skipped; cash and NAV
  are higher by the freight for one public path to the same delivery.
- Exact fix: after successful creation/activation in `scheduleHaulBooking`, post
  the same freight entry under a once key keyed by the order id, or delegate the
  whole flow to `haul_load`.
- Regressions:
  - Negative: `sell_spot {scheduleHaul: true}` on a bin lot -> cash delta equals
    `-(distanceKm * loads * 185)`.
  - Positive: `haul_load` on the same route posts the identical freight.

### F-05-07 - Medium - Haul completion can cancel a delivery booking that the haul did not use

- File/symbol: `src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder`
  (`deliveryBookingIndex`, lines 670-697); booking consumption in
  `src/farmbench/tools/registry/logistics.ts#haul_load` (1146-1168).
- Caller chain: scheduler completion -> `applyFieldOperationCompletion` ->
  `applyHaulWorkOrder`; `haul_load` already consumed the matching booking when
  the order was created.
- Persisted before/after: two equal bookings B1/B2 for the same destination and day.
  `haul_load` for the same bushels takes B1 (B2 remains); completion finds B2 by
  `dest` and `|quantity - hauled| <= 1e-6` and removes it. Before: 2 bookings;
  after the load: 1; after completion: 0 though one load moved.
- Ledger/NAV effect: the un-hauled booking escapes the Night miss penalty
  (8c/bu cash + standing hit) and frees receiving capacity it never used.
- Exact fix: stamp `deliveryBookingId` on the `haul_grain` effect at creation and
  remove only that id at completion, or drop the completion-side removal (it is
  only needed for `scheduleHaulBooking`, which can pass the id).
- Regressions:
  - Negative: two equal bookings, complete one haul -> exactly one booking remains.
  - Positive: a `sell_spot`-scheduled booking is removed once when its haul completes.

### F-05-08 - Medium - Truck tyre calibration and fuel-quality stamps have no road-haul consequence

- File/symbol: `src/farmbench/engine/machinery-system.ts#roadHaulBurnL`
  (792-827, ignores the `fuelUplift` computed by `#regimeFuelUplift` 979-1019);
  `src/farmbench/engine/calibration.ts#tyreFuelUpliftPct` (353-355, no caller);
  `src/farmbench/engine/machinery.ts#stampMachineFuelQuality` (2238-2254, no
  caller); `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry`
  (796+) never stamps `fuelContaminationPct`.
- Caller chain: `calibrate_equipment {machineId: grain_truck_25t, kind: tyres}` ->
  writes `calibrationDays.tyres` and accrues 0.5 worker hours. The haul burn path
  reads only `fuel_l_per_km`, distance and loads, so the stamp is never read.
  `fuelContaminationPct` is never written, so `fuelQualityUpliftPct` is always 0.
- Persisted before/after: before, no tyres stamp; after, the stamp and labour pay
  exist, but L/km, wear and repair quotes are unchanged.
- Ledger/NAV effect: the upkeep cost is paid with no return; contaminated fuel can
  never raise burn despite the doc claim.
- Exact fix: apply the combined uplift inside `roadHaulBurnL`
  (`rate * (1 + calibration + weight + quality)`) and stamp machine fuel quality at
  refuel from the consumed lot.
- Regressions:
  - Negative: overdue tyres burns more litres than calibrated tyres for the same
    route.
  - Positive: a calibrated, clean-fuel truck burns the baseline.

### F-05-10 - Medium - `donate` consumes pledged grain without the lien gate

- File/symbol: `src/farmbench/tools/registry/community.ts#donate` product path
  (1404-1525), `#donationPreconditions` (274-338), `#commitDonation` (347-383).
  Compare `src/farmbench/tools/registry/markets-tool-sell-spot.ts` (218-244) and
  `src/farmbench/tools/registry/logistics.ts#settle_elevator` (1484-1495).
- Caller chain: `donate {product, quantity, lotId, actingAs}` ->
  `lotConsumptionBlock` / `neighbourSaleBlock` -> inventory decrement ->
  `commitDonation`. No `lienSaleStatusForLot`/`lienSaleGuard` call exists in the
  file.
- Persisted before/after: a pledged lot `L-x` with a lien marker in
  `programsState.applications` is consumed, its value zeroed, and the lien marker
  is left pointing at a lot that no longer exists. Spot/elevator would refuse with
  `SALE_REQUIRES_LIEN_RELEASE`.
- Ledger/NAV effect: no cash; NAV loses the lot; the lender claim is not settled
  or released.
- Exact fix: call `lienSaleStatusForLot(state, lot.id)` before the decrement and
  return its code with `enablingTool` (`pay_off_lien`/`release_lien`).
- Regressions:
  - Negative: donate a pledged lot -> `SALE_REQUIRES_LIEN_RELEASE`; after payoff +
    release the donation succeeds.
  - Positive: an unpledged sound lot donates and books standing once.

## Low

### F-05-02 - Low - The GVW gate compares the grain load, not gross vehicle weight

(Still open from the prior audit.) `haulLoadGate` (419-431) and
`haulComplianceVerdict` (445-457) add no truck/trailer tare, so the 80,000 lb
check is a second payload cap that can never bind under the 25-ton payload gate.
Exact fix: add a published tare to the check or rename the code to a grain-load
limit. Regressions: negative: load + tare > 80,000 lb -> `GVW_BREACH`;
positive: a legal load passes.

### F-05-09 - Low - `get_elevator_matrix` ignores NPC bookings that `schedule_delivery` counts

- File/symbol: `src/farmbench/tools/registry/logistics.ts#remainingReceivingBu`
  (151-166) vs `schedule_delivery` (1346-1349, `competitorQueueBuForDay`).
- Before/after: an NPC slot booking leaves the matrix reporting 5,000 bu
  remaining, then the booking refuses `SLOT_FULL`.
- Exact fix: subtract `competitorQueueBuForDay(state, state.clock.day)` in
  `remainingReceivingBu` (or accept a day parameter).
- Regressions: negative: NPC books the day -> matrix remaining 0; positive: empty
  day -> 5,000 and the booking succeeds.

### F-05-11 - Low - `haul_load` auto-bind picks the first capable truck even when it is already bound

- File/symbol: `src/farmbench/tools/registry/logistics.ts` (1108-1126).
- Before/after: with two trucks and the first bound to a live haul, `haul_load`
  without `machineId` selects the busy truck; activation returns
  `TRUCK_ALREADY_BOUND` even though the second truck is free.
- Exact fix: filter candidates through `truckDoubleBookingRefusal` (or bound
  machine ids of live truck orders), or retry the next truck on refusal.
- Regressions: negative: two trucks, first busy -> the free truck is bound;
  positive: one free truck -> unchanged.

### F-05-12 - Low - Truck catalog advertises `unload_grain`, but the unload handler refuses trucks

- File/symbol: `src/farmbench/catalog/data/equipment.json` truck capabilities;
  `src/farmbench/tools/registry/machinery-logistics.ts#unloadGrainToolEntry`
  (613-793) requires `grainTankCapacityBu`.
- Before/after: `unload_grain {machineId: grain_truck_25t, structureId: ...}`
  returns `VALIDATION_ERROR: machine has no grain tank`; truck unloading is only
  implicit in haul completion.
- Exact fix: drop `unload_grain` from truck rows or route a truck-at-elevator
  unload to the elevator receipt path.
- Regressions: negative: truck unload -> a clear redirect to `haul_load` (or a
  real unload); positive: combine unload unchanged.

### F-05-13 - Low - The `delivery_miss:<buyer>` funds marker has no writer

- File/symbol: `src/farmbench/engine/market-system.ts#deliveryMissKey` (1004),
  `#deliveryMissPenaltyCents` (1009-1016), `#applyDeliveryWindowMisses`
  (1023-1116) posts cash directly and never writes the marker;
  `src/farmbench/tools/registry/logistics.ts#settle_elevator` clears it (2043-2046);
  `src/farmbench/engine/buyer-standing.ts#getBuyerStanding` reads it (179-186);
  `src/farmbench/engine/direct-channels.ts#directDeliveryOutcome` reads it (170-174).
- Before/after: the marker is always absent, so `deliveryMissPenaltyCents` is
  always 0 at sale and the clearing write is a no-op; the Night cash penalty is
  the only live consequence.
- Exact fix: either write the marker when a window is missed (instead of, or in
  addition to, the cash post) or delete the marker channel and its clear.
- Regressions: negative: miss a window -> sale readout shows the penalty and cash
  is charged exactly once; positive: no miss -> zero.
