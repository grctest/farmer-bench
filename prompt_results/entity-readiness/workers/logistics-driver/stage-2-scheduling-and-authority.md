# Stages 4-6: scheduling, task authority, payroll and morale

Covers section-3 stages 4-6 for the `logistics` driver.

## Evidence matrix

| Stage | Public tool / action | Registration / availability | Handler | Engine mutation | Scheduler / Night | Persisted state | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 4 | `get_action_capacity` | scheduler entry | capacity readout | none | truck slots, crew hours | n/a | `truckHours`, queue depth | n/a | `scheduler/capacity.ts:326-380`, `:428-478` | source-verified |
| 4 | haul work order | `haul_load` -> `activate_work_order` | activation + dispatch | binds operator/truck, accrues hours | scheduler dispatch | `workOrders`, worker seams | `queuedHauls` | freight | `logistics.ts:1099-1256`, `scheduler/index.ts:278-392` | source-verified |
| 4 | fuel reserve | passive | `lowFuelReserveObservation` | none | refuel / machine ops | `machine.fuelTankL` | `FUEL_RESERVE_LOW` alert | fuel purchase | `machinery.ts:1298`, `:1375-1391`, `:2273-2297` | source-verified |
| 4 | elevator queue | `haul_load`, `settle_elevator` | `elevatorQueueCost`, `unifiedReceivingQueue` | queue wait and idle cost | n/a | buyer queue, scheduled delivery | `queueWaitHours`, `queueIdleCents` | queue idle posted at settlement | `elevator.ts:120-200`, `:555-616`, `logistics.ts:1905-1940` | source-verified |
| 5 | `delegate_work_order`, `verify_task` | delegation entries | `delegateWorkOrder`, `verifyTask` | binds/queues operator; haul review seam | `advanceDelegationNight` | `workOrders`, `workerSeams.haulReview` | task queue | wage hold/release | `delegation.ts:226-283`, `:668` | source-verified |
| 6 | `pay_payroll`, `set_workers_comp` | labor-payroll entries | payroll handler | clears accrual, posts premium | Night ages bill | `wagesPayableCents`, payroll stamps | `PAYROLL_NOW`, comp notices | `labor`/`insurance`/cash | `labor-payroll.ts:19-221`, `:223-281` | source-verified |

## Trace notes

- **Driver hours and truck capacity are real.** Crew hours and truck slots derive from state
  (`capacity.ts:326-380`); `boundTruckSlots` prevents double-booking a truck (`scheduler/index.ts:518-555`).
  The daily 1.5x shift cap is enforced on the operator's whole day so multi-stop hauls cannot split
  past it (`scheduler/index.ts:313-320`, `labor.ts#withinOperatorDailyShiftCap`).
- **Queue wait consumes real money and time.** `elevatorQueueThroughput` allocates one receiving
  day between the existing queue and the new delivery (`elevator.ts:576-614`); the idle cost
  (`4,500` c/h) is posted at settlement (`logistics.ts:1905-1940`) and reported at haul time
  (`:1242-1246`). A deferred load returns `DELIVERY_DEFERRED` rather than minting revenue
  (`:1577-1590`).
- **5 L fuel reserve is a real floor and a hard pre-bind gate.** `FUEL_TANK_RESERVE_L = 5`
  (`machinery.ts:1298`) and `usableL = tank - reserve` drives the low-reserve alert (`:1375-1391`,
  notice `:2273-2297`). **Correction (enhancement pass, source-verified):** the shared
  `machineCapabilityVerdict` also refuses a machine whose tank is at or below the reserve with
  `FUEL_EMPTY` and `enablingTool: 'refuel'` (`scheduler/machine-capability.ts:285-300`), so the
  reserve does hard-refuse a haul at pre-bind/activation; the original "floor/alert only" claim was
  wrong.
- **Per-diem is not simulated.** A repo-wide search for `perDiem|per_diem|per-diem` in `src/`
  returns nothing, consistent with the documented rule that per-diem has no hidden cost line.
- **Payroll and review.** Wages settle once at Night and `pay_payroll` posts the bill and comp
  premium (`labor-payroll.ts:110-167`). Hauls are reviewed through `verify_task`'s work-order
  branch, which stamps `haulReview` on the operator seam (`delegation.ts:236-283`).

## Stage verdicts

- Stage 4: **Fully functional** (source-verified hours, truck slots, queue, fuel reserve; the
  reserve is a hard `FUEL_EMPTY` pre-bind gate as well as an alert floor - corrected in the
  enhancement pass).
- Stage 5: **Fully functional** (source-verified binding, rollback on rejected activation and haul
  review).
- Stage 6: **Fully functional** (source-verified payroll once, premium, comp, morale/quit; per-diem
  correctly absent).
