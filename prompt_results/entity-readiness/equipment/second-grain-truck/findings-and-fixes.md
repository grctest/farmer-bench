# Findings and fixes — The second grain truck (`grain_truck_second`)

Ranked Critical / High / Medium / Low. Every finding names the exact source authority to change and a paired positive/negative regression scenario. All findings are **source-verified** (arithmetic or wiring read from current `src/`); none is runtime-probed.

| ID | Severity | Status | Title |
|---|---|---|---|
| TR2-USED-NAV | Medium | Open | Used purchase mints NAV at ~41% of cash paid |
| TR2-OWNER-FREIGHT-FUEL | Medium | Open | Owner-operated haul pays contractor freight *and* own diesel |
| TR2-QUEUE-IDLE-UNPOSTED | Medium | Open | Elevator queue idle disclosed but posted only on the sale path |
| TR2-DIST-FUEL-BASIS | Low | Open | Distance fuel is a provisional one-way basis with no per-truck route |
| TR2-PAYLOAD-WEIGHT-DEFAULT | Low | Open | 56 lb/bu corn default used for every truck's payload/GVW gate |
| TR2-REPAIR-READINESS-DRIFT | Low | Open | Breakdown readiness driven by parts/peak, not condition <20 |
| TR2-CALIBRATION-STAMP | Low | Open | Truck purchase does not prime the 365-day tyre calibration clock |
| TR2-CATALOG-START-STATE | Low | Open | No catalog condition/hours/resale anchor for this ID |

---

## TR2-USED-NAV — Used purchase mints NAV at ~41% of cash paid

**Severity:** Medium · **Status:** Open

**Claim.** `buy_machine` on a used `grain_truck_second` charges 2,362,500¢ but stamps `fullConditionValueCents = equipment.purchase_price_cents = 4,500,000¢` (`src/farmbench/tools/registry/machinery.ts#machineryToolEntries`, lines 1162–1164). `realisticResaleValueCents` (`src/farmbench/engine/machinery.ts#realisticResaleValueCents`, 580–595) then stacks four discounts through `appraisalResaleCents` (`src/farmbench/engine/transaction-friction.ts#appraisalResaleCents`, 122–137): condition 0.58 → 2,610,000¢; wear min(.6, 2000/5000)=.40; age min(.4, 2×.05)=.10; haircut .25 → **978,750¢** NAV at acquisition, an instant ~1,383,750¢ (= 58% of cash) NAV loss. The used price already embeds the discount; applying the full new-price basis plus a second haircut double-discounts.

**Fix.** `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`, buy handler lines 1162–1196: for a used unit, stamp the full-condition basis from the *used* price and mint resale at the cash paid, letting subsequent `withRecomputedResale` apply condition/wear once. Concretely: set `fullConditionBasisCents = used ? (usedPrice as number) : costCents` and `resaleValueCents: used ? usedPrice : costCents` (with `lastServiceEngineHours` still 2000). Optionally add a `machineAgeYearsAt` acquisition-date stamp so a freshly bought used unit does not also take an age-year haircut on day 0.

**Regression scenarios.**
- Positive: buy a used second truck for 2,362,500¢ and immediately `sell_machine`; NAV at acquisition equals the cash paid within one posting, `get_machinery_status` shows `fullConditionValueCents` = the used price, and a new-vs-used comparison shows only the advertised 52.5% discount.
- Negative: a used purchase followed by an immediate sale must not realize below the published condition/hours basis (978,750¢ in the *old* scheme is the failure), and the opening NAV delta must equal (sale proceeds − price paid) exactly once with no second haircut.

---

## TR2-OWNER-FREIGHT-FUEL — Owner-operated haul pays contractor freight and own diesel

**Severity:** Medium · **Status:** Open

**Claim.** `src/farmbench/tools/registry/logistics.ts#haul_load` posts `freightCostCents(distanceKm, truckLoads)` as `marketing debit / cash credit` for **every** work order (lines 1088–1090, 1230–1246). In parallel, `src/farmbench/engine/machinery-system.ts#roadHaulBurnL` (792–827) burns the owner truck's own diesel (0.35 L/km) from its tank, debited through `fuelConsumptionPosting` (`machinery.ts#fuelConsumptionPosting`, 1345–1375). An owner using the second truck therefore pays a contractor freight rate *and* consumes/buys its own fuel for the same haul — the freight line is not ownership-aware. This makes the two-truck economic case look worse than the physical operation and double-counts the marginal cost.

**Fix.** `src/farmbench/tools/registry/logistics.ts#haul_load` around lines 1230–1246: gate the freight posting on contractor/leased hauling (e.g. `boundMachine === undefined || boundMachine.leased === true`), and for an owner-operated machine rely on the distance-fuel posting only. Mirror the choice in the handler's returned data (`freightCents: 0` for owner hauls) so `get_elevator_matrix` ranking uses the same basis.

**Regression scenarios.**
- Positive: an owner-operated second truck hauling one 893 bu load to the elevator burns ~6.3 L of its own diesel and posts no `marketing` freight debit; cash moves only by the fuel/yard draw.
- Negative: a contractor/leased `trucking` or unassigned haul still posts exactly one freight line and no own-tank fuel burn; the agent cannot avoid freight by falsely declaring ownership, and no call posts both legs for one order.

---

## TR2-QUEUE-IDLE-UNPOSTED — Queue idle disclosed but posted only on the sale path

**Severity:** Medium · **Status:** Open

**Claim.** `haul_load` computes `queueIdleCents = receiving.idleCostCents` (logistics.ts 1102–1106) and returns it (1279–1280), and `get_elevator_matrix` exposes `queueIdleCostCents` (880–902). But the haul completion writer `src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder` (463–700) posts only the handling fee (`storage/cash`, 555–564). The idle debit exists solely in `settle_elevator` (`logistics.ts`, 1964–1985). Grain delivered into a bin/dryer rather than sold through the elevator therefore incurs no queue idle cost even though `queueWaitHours` was reported — the time cost is observable but not settled on that path.

**Fix.** `src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder` (near 555–564): post a `marketing/cash` `Elevator queue idle` line using the idle cost derived from the same `unifiedReceivingQueue` basis used at booking, keyed by `haulReceiptLotId(order.id)` for idempotency; or, if idle should remain a sale-time cost, stop disclosing it as a haul-time `queueIdleCents` in `haul_load` and label it `settlementInput: false`.

**Regression scenarios.**
- Positive: two trucks hauling to the same buyer on a busy day each post one idle line and the sum equals the disclosed `queueIdleCostCents`; a second completion of the same order posts nothing more.
- Negative: a load routed into a bin posts no idle debit *only if* it was never exposed as an incurred cost; otherwise the ledger must reconcile to the matrix readout, and no path can pay idle twice.

---

## TR2-DIST-FUEL-BASIS — Distance fuel is a provisional one-way basis with no per-truck route

**Severity:** Low · **Status:** Open

**Claim.** `src/farmbench/engine/machinery-system.ts#roadHaulBurnL` (792–827) charges `distanceKm × 0.35 × loads`; distance comes from `chargedRoadKm(order)` (829–838, incremental) or `haulDistanceKmForDest(dest)` when no order. `src/farmbench/engine/crop-haul.ts#recordedHaulDistanceKmBasis` (353–365) and `logistics.ts#HAUL_DISTANCE_KM` (194–203) are fixed provisional one-way distances (18 km elevator, 28 co-op, 42 processor). There is no return leg and no route distinction between the first and second truck; two trucks double the fuel line exactly (correct), but the basis is provisional and undocumented to the agent as such. This is the prompt's "dist-fuel" caveat.

**Fix.** `src/farmbench/engine/crop-haul.ts#recordedHaulDistanceKmBasis` / `src/farmbench/tools/registry/logistics.ts#HAUL_DISTANCE_KM`: expose the distance basis in `get_elevator_matrix` and status (`distanceKm`, round-trip flag), and if round-trip accounting is intended, double the charged km for owner hauls; otherwise publish `basis: 'one-way-provisional'` so the agent can reason about it.

**Regression scenarios.**
- Positive: two trucks on distinct 893 bu loads to the same elevator each burn 18 × 0.35 = 6.3 L; the matrix reports the same 18 km basis for both.
- Negative: no haul may burn fuel for zero distance or negative km, and a destination absent from the table must fall back to the published 18 km rather than 0 or a caller-supplied `distanceKm`.

---

## TR2-PAYLOAD-WEIGHT-DEFAULT — 56 lb/bu corn default used for every truck's payload/GVW gate

**Severity:** Low · **Status:** Open

**Claim.** `src/farmbench/engine/elevator.ts#DEFAULT_BUSHEL_WEIGHT_LB = 56` (line 40) feeds `truckCapacityBu` (81–88), `truckLoadsForBushels` (91–99), `src/farmbench/engine/crop-haul.ts#haulLoadGate` (387–455) and `src/farmbench/engine/scheduler/index.ts#haulComplianceVerdict` (424–495). `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop` (2669) is the exported per-crop test-weight authority but is not consulted. A 25-short-ton payload of soybeans (60 lb/bu) or a low-test-weight lot is therefore mis-stated (893 bu vs 833 bu), and the spring axle/GVW margins shift with it. This is the prompt's "payload-weight" caveat.

**Fix.** `src/farmbench/engine/elevator.ts#truckCapacityBu` and `src/farmbench/engine/scheduler/index.ts#haulComplianceVerdict`: take an optional `bushelWeightLb` resolved from `publishedTestWeightBandForCrop(lot.productId)` (fall back to 56 only when no product is known) and thread it through `hauling`/`haulLoadGate` call sites.

**Regression scenarios.**
- Positive: a soybean lot's 25-short-ton haul is refused above 833 bu and accepted at 833 bu, with `payloadTons`/`bushelWeightLb` shown in the verdict.
- Negative: an unknown-product lot still uses the published 56 lb/bu default; no caller-supplied `bushelWeightLb` can widen the payload beyond the catalog `payload_tons`.

---

## TR2-REPAIR-READINESS-DRIFT — Breakdown readiness driven by parts/peak, not condition <20

**Severity:** Low · **Status:** Open

**Claim.** The prompt expects breakdown readiness of 2 days, or 5 if condition <20. `src/farmbench/engine/machinery-system.ts#createMachinerySystem` (487–495) always calls `machineRepairQuote({conditionGain: 20, ...})`; `src/farmbench/engine/machinery.ts#repairDowntimeDays` (1011–1039) then uses `base = conditionGain <= 20 ? 2 : 4` plus `repairPartsDelayDays` 0 in stock / 5 at peak / 2 otherwise. The 5-day value is a *peak-season parts delay*, not a condition-based extension; a condition-5 truck and a condition-60 truck get the same base 2 days when parts are in stock.

**Fix.** `src/farmbench/engine/machinery-system.ts#createMachinerySystem` breakdown block (487–495): derive `conditionGain` from the unit's deficit (e.g. `Math.min(100 - machine.condition, 20)`) and pass `peakSeason` separately, or add an explicit `readinessDays` authority in `machinery.ts#repairDowntimeDays` that returns 5 when `condition < 20` and 2 otherwise, before parts express/yard adjustments.

**Regression scenarios.**
- Positive: a truck that breaks at condition 15 is out of service for 5 days (in stock) while one at condition 60 is out for 2; only that truck's orders pause.
- Negative: a truck at condition 20 gets 2 days; no breakdown can return 0 days and `readyTick` is always `currentTick + days*4`.

---

## TR2-CALIBRATION-STAMP — Truck purchase does not prime the 365-day tyre calibration clock

**Severity:** Low · **Status:** Open

**Claim.** `src/farmbench/tools/registry/machinery.ts#deliveredCalibrationDays` (324–339) stamps only `plant→planter`, `spray→sprayer`, `harvest→combine`. A bought `grain_truck_second` has capabilities `haul`/`unload_grain`/`transport_machine`, so no `calibrationDays.tyres` is stamped at acquisition even though `src/farmbench/tools/registry/machinery-logistics.ts#calibrationKindsForMachine` admits `truck → ['tyres']` (95) and `CALIBRATION_INTERVAL_DAYS.tyres = 365` (`src/farmbench/engine/calibration.ts#`, 82). The agent must discover and call `calibrate_equipment` to start the clock.

**Fix.** `src/farmbench/tools/registry/machinery.ts#deliveredCalibrationDays`: map `haul`/`transport_machine` (or `kind === 'truck'`) to the `tyres` stamp so a fresh truck starts with `calibrationDays = {tyres: ordinal}`; keep the factory-option path (`kitCalibrationDays`, 315–322) consistent.

**Regression scenarios.**
- Positive: a new second truck's status shows `calibrationDays.tyres` at the purchase ordinal and `calibrate_equipment {kind:'tyres'}` later resets it for another 365 days.
- Negative: a sprayer kit bought for a truck still cannot stamp `sprayer` (capability mismatch fails closed), and an overdue tyre clock still raises the fuel/quality consequence at Night.

---

## TR2-CATALOG-START-STATE — No catalog condition/hours/resale anchor for this ID

**Severity:** Low · **Status:** Open

**Claim.** The catalog machine row for `grain_truck_second` (`equipment.json`, 277–302) carries price/capability fields but no starting condition, engine hours or resale value; `StartingMachineSchema` (`src/farmbench/catalog/equipment.ts#StartingMachineSchema`, 155–163) applies only to `starting_fleet`, which omits this ID (1001–1062). Used mint values are hardcoded handler constants (`USED_MACHINE_CONDITION = 58`, 2000 h — `machinery.ts`, 654 and tools 1169–1171). Consequently `get_machinery_status#catalogResaleAnchorCents` (machinery.ts tools 809–812) is `null` for the second truck, so an agent cannot compare the purchase valuation to a published opening anchor for this entity.

**Fix.** Either extend `MachineSchema` (`src/farmbench/catalog/equipment.ts#MachineSchema`, 88–152) with optional `starting_condition`/`starting_engine_hours`/`resale_value_cents` and read them in `buy_machine`, or add a non-fleet reference row for `grain_truck_second` in `equipment.json#starting_fleet` purely as a valuation anchor (not as an owned asset). Keep `starting_fleet` validation (`parseEquipmentCatalog`, 206–219) unchanged.

**Regression scenarios.**
- Positive: status for a bought second truck shows a non-null `catalogResaleAnchorCents` equal to the catalog row's published anchor; a used mint reads condition/hours from the row rather than constants.
- Negative: adding a duplicate `starting_fleet` machine_id or an unknown id still fails catalog validation, and the first truck's opening anchor is unchanged.

---

## Resolved / recast (not open)

- **TR2-SHARED-BOTTLENECK (prior Medium)** — recast, not re-reported as open: current `logistics.ts#BUYER_RECEIVING_CAPACITY_BU` (120–126) and `#remainingReceivingBu` (151–166) give each buyer its own band, so a second truck can target a different receiver with free capacity. A real same-destination cap (per-buyer bu/day shared with NPC bookings, enforced at `schedule_delivery`, 1346–1379) remains and is disclosed; it is a documented economic constraint, not a wiring defect. See `verification.md#Resolved since prior audit`.
