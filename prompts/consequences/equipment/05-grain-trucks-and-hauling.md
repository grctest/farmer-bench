# Consequence audit — grain trucks and hauling

Audit consequences of delayed, overloaded, contaminated, broken or unsafe grain hauling. Follow the load from field/bin through truck limits, travel, elevator receipt, quality gates, buyer refusal, ledger and NAV.

## 1. Evidence contract and run identity

1. Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`. Use `tool-catalog.md`, `tool-plumbing.md` and `tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout). Do not use `plans/`, `deferred/` or old prompt text as current truth.
2. Work source-first. Read current catalog/source before `prompt_results/`; prior reports are historical leads only.
3. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. A helper, constant, warning or schema without a live caller is not an implemented consequence.
4. Record seed, ruleset, opening scenario, observability/detail, perturbation, difficulty, stance and horizon. Default: seed `1`, `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days. Repeat seeds `2` and `3`; use 730 days for delayed receivables/carryover and `realism_v1` for zoned harvest sources.
5. Runtime is **not re-probed** unless a minimal fixed-seed public-dispatcher probe is explicitly authorized. Record exact calls/hashes if authorized. Do not run tests, lint, typecheck, `lat check`, full checks or live providers.
6. Every finding needs exact file/symbol, caller chain, persisted before/after state, ledger/NAV effect, evidence class, severity, exact fix and positive/negative regressions.
7. Prior `prompt_results/` are historical only. `findings-and-fixes.md` must carry a "Resolved since prior audit" subsection naming each prior finding as resolved (with implementing source symbol) or still-open with current evidence; do not re-assert a gap that a verified new gate now closes.

## 2. Scope and per-asset coverage matrix

Opening trucks use catalog ids as `machineId` and `equipmentId`; purchased units receive generated `machineId`. Record both.

| Asset / current id | Required coverage | Upkeep, calibration, cleaning, winterization | Failure, spread and recovery focus |
|---|---|---|---|
| Grain truck + trailer `grain_truck_25t` | `haul`, `unload_grain`, `transport_machine`; 25 short tons; 0.35 L/km; 300 L tank | `tyres`; engine/odometer service; clean bed/trailer/auger; winterize fuel and hydraulics | Payload/GVW/spring axle breach, CDL, breakdown, delay, contamination, crash/spill, structural trailer failure, buyer refusal and resale |
| Second grain truck `grain_truck_second` | Same capabilities/payload/fuel; independent serviceable truck slot and 7-day lead time | Same duties, independently tracked condition/fuel/calibration and trailer hygiene | Shared-capacity loss when either truck is down, duplicate-slot exploits, unequal wear/contamination, missed delivery and collateral value |

Both rows must cover source lot identity, partial loads, multiple trips, payload/GVW/axle limits, destination booking, delivery delay, quality provenance, receipt idempotency, sale/disposal and year-boundary persistence.

## 3. Design reading and exact source anchors

- Catalog/opening: `src/farmbench/catalog/data/equipment.json`; `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS`, `#MachineSchema`, `#parseEquipmentCatalog`; `src/farmbench/engine/scenario.ts#buildStartingState`.
- Load gate and haul settlement: `src/farmbench/engine/crop-haul.ts#haulLoadGate`, `#applyHaulWorkOrder`, `#recordedHaulDistanceKmBasis`, `#HaulLoadGateCode`; `src/farmbench/engine/elevator.ts#truckLoadsForBushels`, `#ELEVATOR_HANDLING_CENTS_PER_BU`, `#TRUCK_PAYLOAD_SHORT_TONS`, `#DEFAULT_BUSHEL_WEIGHT_LB`; `src/farmbench/engine/calibrated-livestock.ts#CALIBRATED_MACHINERY`, `#axleLimitLb`, `#springFrostRestrictionsActive`.
- Public logistics: `src/farmbench/tools/registry/logistics.ts#logisticsToolEntries`, `#haulDistanceKm`, `#rankHaulDestinations`; `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries`; scheduler `haul`/`transport_machine` paths in `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`, `#operatorQualifiedForOperation`; `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`.
- Fuel/wear: `src/farmbench/engine/machinery-system.ts#createMachinerySystem`, `#roadHaulBurnL`, `#chargedRoadKm`; `src/farmbench/engine/machinery.ts#applyMachineWear`, `#breakdownHazard`, `#machineGrounded`, `#machineWorkRateFactor`, `#machineHoursUntilService`, `#machineServiceOverdue`, `#machineFuelBurnL`, `#fuelBurnAgainstReserve`, `#FUEL_TANK_RESERVE_L`, `#coldStartFailureRisk`, `#machineColdExposureLossPct`.
- Calibration/repair/value: `src/farmbench/engine/calibration.ts#calibrationOverdue`, `#tyreFuelUpliftPct`, `#calibrationFuelUpliftPct`; `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry`; `src/farmbench/engine/machinery.ts#repairMachine`, `#repairQuoteCents`, `#repairPartsDelayDays`, `#repairDowntimeDays`, `#machineSaleQuoteCents`, `#auctionSettlement`; `src/farmbench/engine/shop.ts#openRepairJob`, `#completeRepairJob`.
- Lot provenance/quality: `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`, `#storedQuantityInStructure`; `src/farmbench/engine/drying.ts#effectiveGradeForLot`, `#mycotoxinRiskIndex`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/finance.ts#recordCustomWorkSale` where custom hauling is used.
- Settlement/NAV: `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`.
- Truck-binding, fire, spill and fuel hardening: `src/farmbench/engine/scheduler/capacity.ts#TRUCK_DOUBLE_BOOKING_CODE`, `#truckDoubleBookingRefusal`; `src/farmbench/engine/machinery-system.ts#rollMachineFireIgnition`, `#settleMachineFireLoss`, `#settleMachineSpills`; `src/farmbench/engine/machinery.ts#recordMachineSpill`, `#cleanMachineSpill`, `#fuelQualityUpliftPct`; `src/farmbench/engine/fuel-pricing.ts#fuelLotExitGate`.

## 4. Numbered causal chain

1. Record both truck ids, condition/hours/service/calibration/fuel, trailers, source lots/quantity/moisture/grade, destination booking, route/weather/road limits, crew/CDL and opening NAV.
2. Name the reachable omission, delay, overload, wrong truck/destination, contamination, weather/road failure, breakdown, crash/spill or safety trigger.
3. Identify the first persisted truck/order/lot/elevator/inventory/safety/liability mutation.
4. Derive delayed travel/fuel/wear, missed delivery, wet holding, spoilage, quality loss, penalties and debt with bounds.
5. Trace spread to combine/bin, other truck, elevator/buyer, stored lots, workers, road/field entrance, shared truck slots and contractors.
6. Prove persistence across ticks/phases/years for wear, repair debt, lot provenance/contamination, wet holding, receivables and buyer standing.
7. Identify earliest observation with cause, severity, affected ids, deadline and enabling recovery.
8. Identify paid recovery: split load, wait for thaw, repair/refuel, clean, rebook, alternate truck/contractor, dry/dispose/replace; prove once-only effects.
9. Trace grain refusal/discount and truck resale/collateral from the same condition/quality truth.
10. Reconcile source/received lot ids, handling fees, cash, receivables, liabilities and NAV exactly once under dual completion hooks/replay.
11. Attempt caller payload/price/grade overrides, alternate buyer, donation/feed diversion, custom haul, insurance, salvage, forced sale or ownership-transfer bypasses.
12. Classify each chain and overall prompt **Fully functional**, **Partially functional**, **Not functional** or **Not verifiable**, with separate technical/economic results.

## 5. All ten consequence gates

| Gate | Required proof for grain trucks and hauling |
|---|---|
| 1. Triggerable and reachable | Public haul/booking/maintenance/Night paths reach every delay, overload, contamination, road/weather, breakdown, crash/spill and safety case for both trucks. |
| 2. Immediate and stateful | First material effect changes persisted truck/order/lot/elevator/inventory/safety/liability state. |
| 3. Progressive and bounded | Travel/wear/fuel, wet holding/spoilage, delivery penalties and debt worsen under explicit clamps and integer quantities. |
| 4. Propagating | Real paths reach source storage, combine, other truck, elevator/buyer, lots, workers, roads/entrances and shared capacity. |
| 5. Persistent | Wear, repair debt, lot provenance/contamination, wet holding, receivables and standing survive documented boundaries. |
| 6. Observable and actionable | Payload/GVW/axle/CDL refusals, truck/repair/fuel alerts, delivery/lot status disclose cause, severity, ids, deadline and enabling tool in time. |
| 7. Recoverable at real cost | Load splitting, repair/refuel/clean, rebooking, alternate truck/custom haul, drying/disposal and replacement are reachable, bounded and charged once. |
| 8. Valued and refused correctly | Every grain outlet and truck sale/collateral path consumes the same payload, quality, contamination, safety and condition truth. |
| 9. Settled and durable | Lot transfer, fees, cash, receivables, liabilities and NAV post once and survive snapshots/replay/year rollover. |
| 10. Repeatable and economical | A second season terminates without harness faults; guards fail safely and support cost is separate from economic viability. |

For each gate record public tool/action and schema, registration/availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement, exact source symbol and evidence class.

## 6. Upkeep, failures and delayed consequences

### Required upkeep matrix

- Service engine-hour and odometer clocks; calibrate `tyres`; verify fuel and wear consequences on road distance and loads.
- Inspect tyres, brakes, hitch, trailer, auger and hydraulics; trace structural failure and safe gating.
- Clean bed/trailer/auger between lots; verify prior-crop/chemical/feed contamination removal with refusal, cost posting and history preservation rather than asserting a gap.
- Winterize diesel, drains, hydraulics and trailer; verify cold start/exposure and lay-up.
- Audit fuel reserve, repair/shop parts, yard/dealer downtime, CDL/equipment qualification and alternate contractor capacity.

### Mandatory failure matrix

| Failure class | Required attempt |
|---|---|
| Breakdown | Fail engine, tyres, brakes, hitch, trailer or auger; verify order pause, truck-slot loss and safe rebinding. |
| Misuse | Overload, ignore GVW/spring axle/CDL, wrong destination, insufficient delivery booking, forced winter road work. |
| Wrong configuration | Bind non-haul equipment, wrong trailer/truck slot, caller-supplied payload/capacity or stale destination. |
| Contamination | Dirty trailer, mixed grades/lots, wet/moldy grain, chemical/feed residue or contaminated elevator receipt. |
| Fire | Verify the implemented fire path (`rollMachineFireIgnition` → `applyMachineFireDamage` → `settleMachineFireCleanup`): refusal/ignition gate, idempotent cleanup, cost posting and history preservation; do not assert absence. |
| Spill | Verify the implemented spill seam (`recordMachineSpill` → `containMachineSpill`/`cleanMachineSpill` → `settleMachineSpills`): containment, cleanup, road/water/soil spread, reporting and idempotency. |
| Structural | Break hitch, trailer, auger, tyre or mount; verify condition, safe gating and repair cost. |
| Safety | Test CDL/equipment qualification, fatigue/injury, PPE, loading/unloading and crash exposure; verify incidents/availability. |

### Delayed degradation, spread and year boundary

Prove or refute: overload accelerates wear and creates compliance/safety costs; delay increases wet holding/heating/mycotoxin risk; one truck failure removes a real shared slot and starves combine/bin/elevator capacity; contamination follows `L-<order.id>-ELEV` provenance into buyer settlement; road/entrance failure spreads to field access. At rollover, verify no reset of wear, repair debt, contamination, wet holding, receivables, delivery penalties or buyer standing.

## 7. Observation, recovery, valuation and anti-laundering

- Identify earliest load-gate, fuel/service/calibration, breakdown, delivery, lot-quality, elevator and road/entrance observations; verify `enablingTool`.
- Compare split loads, thaw wait, repair/refuel/clean, rebook, second truck, custom haul, dry/dispose and replace. Reconcile cash, labor, parts, downtime and lot changes.
- Trace grain sale/receipt and `machineSaleQuoteCents`/auction/collateral. Test damaged, contaminated, overloaded, leased, liened and in-use trucks/lots.
- Attempt caller payload/price/grade, lot split/merge, relabel, alternate buyer, donation/feed diversion, custom haul, insurance, salvage, forced sale or ownership transfer. The same gate must apply.
- Verify deterministic `L-<order.id>-ELEV` and handling-fee guards prevent duplicate lot/ticket/fee under dual scheduler hooks, reflection and replay.
- Attempt duplicate repair, refuel, cleanout, delivery and settlement; each must be idempotent or fail safely.

## 8. Positive and negative regression scenarios

| Id | Scenario | Required outcome |
|---|---|---|
| N1 | Exceed payload/GVW/spring axle limit | Coded refusal before state mutation; no caller capacity override. |
| N2 | Haul without required booking/CDL/serviceable truck | Reachable refusal and enabling action; no phantom truck slot. |
| N3 | Delay wet grain or mix contaminated lots | Wet holding/quality/provenance consequences persist to every buyer. |
| N4 | Break one truck during harvest | Shared slot loss, order pause and recovery economics are explicit. |
| N5 | Crash/spill or structural trailer failure | Asset/lot/worker/liability consequences and cleanup reach real state. |
| N6 | Carry wear, debt, contamination and receivables across year rollover | No silent reset, duplicate receipt or weaker-outlet laundering. |
| N8 | Double-book the same truck slot and force fire/spill | `truckDoubleBookingRefusal`/`TRUCK_DOUBLE_BOOKING_CODE` blocks the second bind; fire/spill cleanup posts once with history. |
| N7 | Repair, clean, resell or pledge a damaged truck | Sale/collateral reflects history without NAV compounding. |
| P1 | Correct payload, booking, driver and route before haul | Legal, lower-risk delivery with real fuel/labor/handling cost. |
| P2 | Prompt repair/refuel/clean and second-truck recovery | Bounded paid recovery prevents duplicate lot/fee and preserves quality truth. |
| P3 | Service, calibrate and winterize both trucks | Lower wear/cold loss and valid next-season shared capacity. |

Every finding must include its own positive/negative pair with exact calls and state/ledger/NAV assertions.

## 9. Scope guardrails

- Primary scope is the two grain trucks; combines, bins, roads, elevator and markets are coupling paths only.
- Do not invent payload, contamination, fire/spill, cleaning, buyer or safety behavior. Dynamic purchased ids come from state.
- Distinguish truck `machineId`, catalog `equipmentId`, source lot id, received `L-<order.id>-ELEV` id and buyer/destination ids.
- Do not count helpers/notices/capabilities as live without callers or use old plans/prior audits as current proof.
- Do not modify source, tests, catalogs, configuration, `lat.md/`, README or other prompt folders. Do not run tests, lint, typecheck, `lat check`, full checks or providers.

## 10. Deliverables

Write only to `prompt_results/consequences/equipment/05-grain-trucks-and-hauling/`:

- `README.md` with scope, run identity, evidence classes, verdict, separate technical/economic results and caveats.
- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md`.
- `causal-chain-matrix.md` with exactly `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`.
- `findings-and-fixes.md` with Critical/High/Medium/Low findings, exact file/symbol fixes and positive/negative regressions.
- `verification.md` with source-derived checks, authorized probes if any, replay/year-boundary assertions and explicit non-re-probed statements.

Include baseline, neglected, delayed, severe/repeated, cross-entity, year-boundary, recovery and bypass rows.
