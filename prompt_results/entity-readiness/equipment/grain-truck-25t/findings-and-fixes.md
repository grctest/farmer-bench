# Findings and fixes — `grain_truck_25t`

Ranked Critical / High / Medium / Low. Every finding names the exact file/symbol to change and a paired positive and negative regression scenario. All are **source-verified**; none were runtime-probed. No source, test, catalog, config or `lat.md` file was modified by this audit.

| ID | Severity | Status | Title |
|---|---|---|---|
| TR-PAYLOAD-WEIGHT | High | Open | Payload/GVW/axle gates use a fixed 56 lb/bu, not the crop's published test weight |
| TR-UNLOAD-DEAD | High | Open | `unload_grain` is advertised on the truck but cannot execute |
| TR-DIST-FUEL | Medium | Open | Haul fuel and freight are charged on one-way distance per load |
| TR-QUEUE-IDLE | Medium | Open | Elevator queue idle cents are disclosed but never posted |
| TR-CONTRACTOR-FALLBACK | Medium | Open | Contractor hauling is recorded-only, not a grain-moving fallback |
| TR-TYRE-CAL-BYPASS | Medium | Open | Stale tyre calibration does not affect road-haul fuel burn |
| TR-CDL-UNREACHABLE | Low | Open | Out-of-exemption CDL failure path unreachable with published destinations |
| TR-BREAKDOWN-READY | Low | Open | Breakdown readiness uses repair-downtime days, not the published 2/5-day rule |
| TR-SCORING-DOC | Low | Open | `lat.md/scoring.md` still claims opening-fleet resale is un-haircut |
| TR-GVW-TARE | Low | Open | GVW gate compares load only, not load plus truck tare |

No Critical findings: no core-loop blocker, state corruption, harness crash or money mint was found in current source.

---

## TR-PAYLOAD-WEIGHT — High

**Claim.** `haulLoadGate` and `haulComplianceVerdict` convert bushels to pounds with `DEFAULT_BUSHEL_WEIGHT_LB = 56` regardless of crop, while `publishedTestWeightBandForCrop` (the new crop-aware authority) is used only for grading. A full 25-short-ton rating is `floor(25×2000/56) = 892 bu`; for soybeans at 60 lb/bu that is 53,520 lb (26.76 tons), above the 50,000-lb payload limit, yet the gate returns OK. The same 56-lb figure drives the Feb–Apr axle cap (`floor(15000×3/56)=803 bu`) and the GVW check.

**Evidence.** `src/farmbench/engine/crop-haul.ts#408-419, #432-448`; `src/farmbench/engine/scheduler/index.ts#445, #458-481`; `src/farmbench/engine/elevator.ts#40`; `src/farmbench/engine/crop-quality.ts#2669-2685` (only used by `#2713, #2734`); `src/farmbench/tools/registry-work-order-activation.ts#586-592`.

**Fix.** In `src/farmbench/engine/crop-haul.ts#haulLoadGate`, resolve a bushel weight from the lot's product via `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop` (falling back to the lot's persisted `testWeight`, then 56 only when neither exists) and use it for `payloadBu`, `loadLb` and the axle conversion. Thread the same weight into `src/farmbench/engine/scheduler/index.ts#haulComplianceVerdict` and `src/farmbench/tools/registry-work-order-activation.ts#586-592` from the `haul_grain` lot, and into `src/farmbench/engine/elevator.ts#truckCapacityBu`.

**Regression scenarios.**
- Positive: an 892-bu soybean load (60 lb/bu) is refused `PAYLOAD_EXCEEDED` (53,520 lb > 50,000 lb); an 892-bu wheat load (56 lb/bu) still passes and delivers 892 bu.
- Negative: a 60 lb/bu load at 892 bu must not pass the gate and then report `grossLb = 49,952` to the axle/GVW checks; a refused load must not move grain or post freight.

---

## TR-UNLOAD-DEAD — High

**Claim.** The catalog advertises `unload_grain` for `grain_truck_25t`, and `unload_grain` is a valid work-order operation that `machineCapabilityVerdict` can bind to a capable machine, but the `unload_grain` tool rejects every machine whose `grainTankCapacityBu` is undefined. The truck's catalog row sets `grain_tank_bu: null`, so no tool path moves grain from the truck into a bin; a bound `unload_grain` order has no executor.

**Evidence.** `src/farmbench/catalog/data/equipment.json#262, #267`; `src/farmbench/tools/registry/machinery-logistics.ts#638-644` (`machine has no grain tank`); `src/farmbench/engine/scheduler/work-orders.ts#80`; `src/farmbench/engine/scheduler/machine-capability.ts` binding by capability.

**Fix.** Either (a) add a truck branch in `src/farmbench/tools/registry/machinery-logistics.ts#unload_grain` that resolves the truck's carried lot and bin capacity via `storageCapacityAvailable` without requiring `grainTankCapacityBu`, mirroring `applyHaulWorkOrder`'s lineage-preserving move; or (b) remove `unload_grain` from `src/farmbench/catalog/data/equipment.json#267` and make `src/farmbench/engine/scheduler/machine-capability.ts` refuse binding that operation to a truck with `UNSUPPORTED` + `enablingTool: haul_load`. Choose one authority; do not leave the capability advertised without an executor.

**Regression scenarios.**
- Positive (a): a truck carrying 20,000 bu-scale lot units bound to `unload_grain` with a bin that has free capacity moves the exact bushels into the bin and decrements the carried lot once; over-capacity returns `TANK_CAPACITY`.
- Negative (b): calling `unload_grain` on the truck returns a specific `UNSUPPORTED`/`NO_GRAIN_TANK` code with an enabling tool and leaves inventory, hours and cash unchanged; no `unload_grain` work order can bind to a truck.

---

## TR-DIST-FUEL — Medium

**Claim.** Road-haul fuel and freight are both priced from a one-way destination distance, so an out-and-back load is charged roughly half its travel. `HAUL_DISTANCE_KM` is explicitly documented "provisional one-way distances" and `roadHaulBurnL` multiplies that value by rate × loads; freight uses the same km. A 18 km elevator load burns 6.3 L instead of 12.6 L, and the 300 L tank lasts twice as many loads as the physics implies.

**Evidence.** `src/farmbench/engine/task-assignments.ts#276-290`; `src/farmbench/engine/machinery-system.ts#792-827, #909-916`; `src/farmbench/tools/registry/logistics.ts#1090, #1276`; `src/farmbench/engine/crop-haul.ts#353-365`.

**Fix.** In `src/farmbench/engine/machinery-system.ts#roadHaulBurnL`, charge the full round trip (e.g., `distanceKm × 2 × rate × loads × (1 + terrainUplift)`), or set the work order's `totalDistanceKm` to the round trip in `src/farmbench/tools/registry/logistics.ts#haul_load` and keep `chargedRoadKm` as the incremental draw. Price `freightCostCents` in `src/farmbench/tools/registry/logistics.ts#1090` on the same round-trip basis. Keep `src/farmbench/tools/registry-work-order-activation.ts#regulatoryHaulDistanceKm` on the one-way statutory distance so the CDL exemption remains correct.

**Regression scenarios.**
- Positive: two identical elevator loads (18 km one-way) each debit 12.6 L and freight for 36 km; a 42 km processor load debits strictly more than an 18 km load by the round-trip delta.
- Negative: a zero-distance local haul must not debit less than a positive-distance haul of the same load; changing the reported `distanceKm` argument must not change the charged distance.

---

## TR-QUEUE-IDLE — Medium

**Claim.** `haul_load` computes `queueIdleCents` and `queueWaitHours` from `unifiedReceivingQueue` and publishes them, but the only ledger posting is freight. Waiting in the elevator queue therefore consumes time (and `deferredBu`) without the disclosed idle cash cost.

**Evidence.** `src/farmbench/tools/registry/logistics.ts#1102-1106` (computation), `#1230-1245` (freight-only posting), `#1278-1282` (disclosure); `src/farmbench/engine/observe-views` virtual-market fixtures show a `queueCostCentsPerHour` concept that is not posted here.

**Fix.** In `src/farmbench/tools/registry/logistics.ts#haul_load`, post `queueIdleCents` as one balanced ledger line (e.g., `repairs` or `labour` debit, `cash` credit) behind a once-key derived from `orderId` (`postOnceKeyedLedgerEntry`), and/or charge `queueWaitHours` to the bound order's `switchHoursPending`/engine hours through the shared work-order clock. Keep the existing disclosure fields unchanged.

**Regression scenarios.**
- Positive: a load with `queuedBu > 0` and positive `queueIdleCents` posts exactly one idle line and cash drops by that amount once even if the completion hook fires twice.
- Negative: a no-queue delivery (`queuedBu = 0`, `idleCostCents = 0`) posts zero idle and a retry cannot double-charge.

---

## TR-CONTRACTOR-FALLBACK — Medium

**Claim.** Stage 9 asks for a genuine fallback when the owned truck is out of service. Current source declares `hauling`/`trucking` as `recorded_only`: the booking locks crew-days and one locked cost but moves no grain; the response names `haul_load` as the real work. Because `haulLoadGate` refuses an absent/un-capable machine, a hired haul cannot deliver grain when there is no working owned truck.

**Evidence.** `src/farmbench/tools/registry/machinery/hire-contractor.ts#64-70, #208, #628-700, #1288-1300`; `src/farmbench/tools/registry/logistics.ts#1111-1133`; `lat.md/machinery-labor.md#Contractor capacity` ("grain moves only through the delivery tools").

**Fix.** In `src/farmbench/tools/registry/machinery/hire-contractor.ts`, when service is `hauling`/`trucking` and a lot/dest/bushels are supplied, create a real `haul_grain` work order routed to `applyHaulWorkOrder` (with its own operator) instead of stamping `effectKind: 'recorded_only'`; or, if recorded-only is the intended design, remove the fallback claim and return `NO_OWNED_TRUCK` with `enablingTool: repair_machine|buy_machine` when no capable machine is available, so the agent is not told a fallback exists.

**Regression scenarios.**
- Positive: with the owned truck `outOfService`, a hired hauling service of 10,000 bu to `elevator` moves a receipt lot, increments `elevator.tickets`, and posts one locked contractor cost.
- Negative: a recorded-only booking must not mint a receipt lot, decrement the source lot or increment elevator tickets; a failed contractor haul must not debit cash.

---

## TR-TYRE-CAL-BYPASS — Medium

**Claim.** `regimeFuelUplift` computes `tyresOverdue: overdue('tyres')` and publishes a soft-tyre notice, but the truck's dominant fuel path is `roadHaulBurnL`, which multiplies distance × rate × loads × `(1 + terrainUplift)` and never applies the calibration uplift. A stale tyre calibration therefore raises no truck fuel cost, so the advertised "worst case" is observation-only for this entity.

**Evidence.** `src/farmbench/engine/machinery-system.ts#978-997` (`regimeFuelUplift`), `#385-408` and `#909-916` (road branch chosen before `machineFuelBurnL`), `#792-827` (`roadHaulBurnL` omits calibrationUplift); `src/farmbench/engine/calibration.ts#277, #352-354, #386` (`SOFT_TYRE_FUEL_UPLIFT_PCT`).

**Fix.** Extend `src/farmbench/engine/machinery-system.ts#roadHaulBurnL` with a `calibrationUplift` parameter and multiply burn by `(1 + calibrationUplift)`; pass the already-computed `regimeFuelUplift` value from `#385-394` and `#917-921` into both road-branch call sites so it mirrors `machineFuelBurnL`.

**Regression scenarios.**
- Positive: an overdue `tyres` calibration raises an 18 km haul burn above 6.3 L by the published soft-tyre share; calling `calibrate_equipment` with `kind: 'tyres'` restores the baseline burn for the next haul.
- Negative: a freshly calibrated truck is not charged the soft-tyre uplift, and a non-truck implement's calibration behavior is unchanged.

---

## TR-CDL-UNREACHABLE — Low

**Claim.** The CDL exemption gate exists and correctly derives distance from the persisted order, but every published destination is at most 42 km (≈26 miles), far below the 150-mile exemption, so `cdlGateForHaul` can never return `REGULATORY_BLOCK` through a public haul. The failure mode is advertised but unreachable.

**Evidence.** `src/farmbench/engine/task-assignments.ts#276-290` (18/28/42/24/35/12 km), `#210` (`FARM_CDL_EXEMPT_MILES = 150`), `#300-342`; `src/farmbench/tools/registry-work-order-activation.ts#536-577`; `src/farmbench/engine/crop-haul.ts#353-365`.

**Fix.** Add a published long-haul destination (>241 km) to `src/farmbench/engine/task-assignments.ts#HAUL_DISTANCE_KM` and `src/farmbench/engine/crop-haul.ts#RECORDED_HAUL_DISTANCE_KM` with matching receiving capacity in `src/farmbench/tools/registry/logistics.ts`, or accept a state-derived distance seam bounded below 150 miles by invariants so the gate can be exercised. Keep `ignoredArgs.distanceKm` behavior so a caller cannot forge the distance.

**Regression scenarios.**
- Positive: a 300 km destination without a CDL returns `REGULATORY_BLOCK` listing `distanceKm`, `exemptMiles: 150`, reasons and `enablingTool: manage_workforce`.
- Negative: all existing short destinations stay inside the exemption and are never blocked; a caller-supplied `distanceKm` remains ignored.

---

## TR-BREAKDOWN-READY — Low

**Claim.** The prompt's published readiness is 2 days (5 if condition <20), but a breakdown sets `readyTick: readyTickAfterDays(ticks, repairQuote.days)` where `repairQuote.days` comes from `repairDowntimeDays` (base 2 or 4 plus parts delay 0/5/2, minus express/yard, floored at 1). At condition 60 with stocked parts it is 2 days; at condition 15 it is still 2 days, not 5.

**Evidence.** `src/farmbench/engine/machinery-system.ts#484-510`; `src/farmbench/engine/machinery.ts#1011-1039, #1129-1152`.

**Fix.** In `src/farmbench/engine/machinery.ts#repairDowntimeDays` (or at the breakdown call `src/farmbench/engine/machinery-system.ts#488-501`), implement the published readiness: 2 days normally, 5 days when `machine.condition < 20`, with parts delay as a separate disclosed leg; have `readyTick` and `repairTimeDays` use that value.

**Regression scenarios.**
- Positive: a breakdown at condition 60 with parts in stock is ready in 2 days; at condition 15 it is ready in 5 days.
- Negative: a breakdown must never leave the machine available in the same tick, and a 2-day repair must not silently extend to 5 without a disclosed parts delay.

---

## TR-SCORING-DOC — Low

**Claim.** `lat.md/scoring.md` states the opening fleet's recorded resale is un-haircut while the sale quote is lower. Current `src/farmbench/engine/scenario.ts#586-640` divides the catalog anchor by condition into `fullConditionValueCents` and calls `withRecomputedResale`, so opening NAV is already the appraisal quote (165,000c for this truck). The document is stale relative to source.

**Evidence.** `lat.md/scoring.md#23`; `src/farmbench/engine/scenario.ts#590-640`; `src/farmbench/engine/machinery.ts#580-595, #561-574`.

**Fix.** Update `lat.md/scoring.md#23` to say opening-fleet resale and NAV are recomputed through `withRecomputedResale` from the condition-divided anchor; keep the historical "reported rather than repriced" note as history only. (This audit does not modify `lat.md`.)

**Regression scenarios.**
- Positive: docs state opening NAV equals the engine same-day sale quote for the opening fleet, matching `get_machinery_status`.
- Negative: no design doc claims a 2,200,000c un-haircut opening NAV for this truck when source produces 165,000c.

---

## TR-GVW-TARE — Low

**Claim.** Both GVW checks compare only the grain load (`bushels × 56`) against 80,000 lb. Because the catalog payload is 25 short tons (50,000 lb), the payload gate binds first and the 80,000-lb GVW check can never bind for a legal truck. No published truck tare is added, so the GVW constraint is inert rather than the advertised total-weight limit.

**Evidence.** `src/farmbench/engine/crop-haul.ts#419-431`; `src/farmbench/engine/scheduler/index.ts#447-457`; `src/farmbench/engine/calibrated-livestock.ts#669`.

**Fix.** Add a published tare weight (catalog field or shared constant) and compare `loadLb + tareLb` against `grossVehicleWeightLb` in both `src/farmbench/engine/crop-haul.ts#haulLoadGate` and `src/farmbench/engine/scheduler/index.ts#haulComplianceVerdict`; keep the payload check separate.

**Regression scenarios.**
- Positive: a load whose grain plus published tare exceeds 80,000 lb returns `GVW_BREACH` even if it is under the 25-ton payload cap.
- Negative: a full legal 892-bu load (49,952 lb + tare < 80,000 lb) is not refused on GVW, and a caller cannot change tare.

---

## Resolved since prior audit

These were open or unverified in the earlier report/prompt notes; current source resolves them. Do not re-report as open. All are **source-verified**.

| ID | Current resolution | Exact source |
|---|---|---|
| TR-USED-NAV | Used purchase now mints `resaleValueCents` at `realisticResaleValueCents` (870,000c for 2,100,000c buy), equal to its immediate sale quote — no second haircut. | `src/farmbench/tools/registry/machinery.ts#1178-1196`; `src/farmbench/engine/machinery.ts#580-595` |
| TR-COLD-CAP | `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` and the Night pass stops charging after six exposures/year. | `src/farmbench/engine/machinery.ts#1609`; `src/farmbench/engine/machinery-system.ts#2643, #2653-2659` |
| TR-CAL-SCOPE | For this entity, `truck → ['tyres']` with a 365-day interval, so the stale-calibration worst case is reachable (pricing gap tracked separately as TR-TYRE-CAL-BYPASS). | `src/farmbench/tools/registry/machinery-logistics.ts#95`; `src/farmbench/engine/calibration.ts#82` |
| TR-OPEN-RESALE | Opening resale is recomputed through `withRecomputedResale`; NAV = 165,000c, not the 2,200,000c anchor (which is only the basis). Doc drift remains as TR-SCORING-DOC. | `src/farmbench/engine/scenario.ts#586-640`; `src/farmbench/engine/scoring.ts#780-783` |
| COMMON-06 | `recommendationId` admitted in the closed `buy_machine` schema with snake_case alias normalization. | `src/farmbench/tools/input-schema-fallbacks.ts#1365-1375`; `src/farmbench/tools/registry.ts#436` |
| COMMON-08 | `lay_up_machine` is provider-visible with explicit `NO_COVERED_STORAGE`/`SHED_FAILED` codes and posts one 8,500c ledger line. | `src/farmbench/tools/registry/machinery-logistics.ts#1520-1750` |
| Invariants-only-at-boundaries | `assertStateInvariants` runs on post-invoke state from the dispatcher, plus summary tier every tick. | `src/farmbench/runner/dispatcher.ts#1618-1625`; `src/farmbench/engine/tick.ts#105-118` |
| F-EQ-02 / truck-tank / config-obs / odom-drift | Odometer runs unconditionally every phase in every ruleset; catalog fuel stamp fills the 300 L tank; status publishes configure/installedOptions and both resale anchors. | `src/farmbench/engine/machinery-system.ts#669-671`; `src/farmbench/engine/machinery.ts#2177-2190`; `src/farmbench/tools/registry/machinery.ts#153-173, #781-821` |

**Still open from the prompt's post-remediation note:** dist-fuel (TR-DIST-FUEL), payload-weight (TR-PAYLOAD-WEIGHT) and unposted elevator queue idle (TR-QUEUE-IDLE), all re-derived from current source. No runtime probe was performed.

Back to the [pack index](README.md).
