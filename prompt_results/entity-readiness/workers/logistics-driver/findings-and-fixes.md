# Findings and fixes - logistics driver

All findings are **source-verified** (seed 42, current ruleset, canonical opening, 365-day horizon;
no runtime probe). Summary: **0 Critical · 0 High · 4 Medium · 5 Low**.

---

## LOG-01 (Medium) - Every haul weight gate weighs bushels at 56 lb/bu

- Evidence: `DEFAULT_BUSHEL_WEIGHT_LB = 56` ([[src/farmbench/engine/elevator.ts]] 40) is used by
  `haulComplianceVerdict` (scheduler/index.ts:461), `haulLoadGate` (crop-haul.ts:423), the
  activation frost check (registry-work-order-activation.ts:588-590) and `truckCapacityBu`
  (elevator.ts:88-95). The per-crop table [[src/farmbench/core/units.ts#BUSHEL_WEIGHT_POUNDS]]
  (29-45) is not read by any of them.
- Impact: soybean and wheat loads are 60 lb/bu in fact, so a load that passes the 15,000 lb
  frost-axle check can really be ~16,000 lb/axle and ~7% over the 25-ton payload; barley/oats are
  refused early. The safety gate is numerically wrong per crop.
- Fix: thread the lot's crop test weight into `haulComplianceVerdict`, `haulLoadGate`, the
  activation axle check and `truckCapacityBu` (read `BUSHEL_WEIGHT_POUNDS[crop]`, default 56). Add
  `bushelWeightLb` to `HaulComplianceVerdict.data` so the basis is visible.
- Positive regression: a 800 bu wheat haul (48,000 lb) is refused by the frost-axle gate in March
  while the same 800 bu of corn is allowed. Negative regression: a 700 bu soybean haul passes and
  reports `bushelWeightLb: 60`.

## LOG-02 (Medium) - The CDL requirement is unreachable

- Evidence: `HAUL_DISTANCE_KM` is 12-42 km (task-assignments.ts:207-215; registry/logistics.ts:196-224),
  the co-op reads a neighbour distance, and unknown destinations fall back to 18 km. 42 km is
  26.1 miles against `FARM_CDL_EXEMPT_MILES = 150` (task-assignments.ts:215). No live caller writes a
  smaller `cdlExemptMiles` (reads only: scheduler/index.ts:391, registry-work-order-activation.ts:556-559;
  the hire argument is discarded at labor.ts:588-596). `cdl` remains an exam in
  [[src/farmbench/engine/workforce.ts#CERT_EXAM_IDS]] (1148-1156).
- Impact: a driver can spend 6,000 c on a CDL that no reachable haul ever requires; the "out-of-exemption
  haul" worst case cannot be produced by an agent.
- Fix: add at least one long-haul destination (e.g., a terminal or processor beyond 150 miles) to
  `HAUL_DISTANCE_KM` and `HAUL_DISTANCE_KM` in both modules, or remove `cdl` from the exam list and
  document the exemption as always sufficient. Prefer the data change: one destination row plus its
  receiving capacity.
- Positive regression: hauling to the far terminal without a CDL is refused `REGULATORY_BLOCK`
  and with an earned `cdl` is allowed. Negative regression: elevator hauls still pass with no CDL.

## LOG-03 (Medium) - Elevator queue wait is not driver time

- Evidence: `elevatorQueueCost`/`queueIdleCostCents` are computed in the haul action and only
  returned (`queueWaitHours`, `queueIdleCents`) - registry/logistics.ts:1113-1116, 1288 - with no
  ledger post. The spot-sale path does post the idle fee (markets-tool-sell-spot.ts:823-840). No
  caller feeds `queueWaitHours` into `recordOperatorHoursWorked` or the shift cap, and
  `elevatorQueueWaitMinutes` (storage-logistics.ts:766) has no production caller.
- Impact: a queued truck delays no receivable and costs no driver hours in the haul path; the
  prompt's "queue wait consumes real time" is only a cash fee on one sale path.
- Fix: in the haul handler, post `queueIdleCents` through `postLedgerEntry` (marketing/cash) the
  way the spot path does, and charge `queueWaitHours` to the bound driver's day seam
  (`recordOperatorHoursWorked`) before activation; expose `queueWaitHours`/`queuePosition` in
  `queuedHauls`.
- Positive regression: a 2,000 bu queued elevator adds the idle fee to the ledger and 2 h to the
  driver's day. Negative regression: an empty queue adds zero.

## LOG-04 (Medium) - The `logistics` role has no logistics capability

- Evidence: hauling is gated on the `machine_operator` specialty (SPECIALTY_FOR_OPERATION,
  scheduler/index.ts:249-271, floor 0.6) plus `HAUL_MIN_SKILL = 0.5` (198). `role` is read only for
  foreman checks and readouts (delegation.ts:63; scheduler/index.ts:315; worker-performance.ts:210);
  there is no logistics-specific specialty in [[src/farmbench/engine/workforce.ts#WORKER_SPECIALTIES]]
  (39-48).
- Impact: any `field` hand with `machine_operator` drives exactly as well as a `logistics` driver, and the 0.5 haul floor is dominated by the 0.6 specialty floor. The audited role is a wage label.
- Fix: either add a `driver`/`logistics` specialty with its own operations map, or bind specialties to roles with a `SPECIALTY_ALLOWED_ROLES` check in `setWorkerSpecialty`, or document the role as a wage band only and remove `HAUL_MIN_SKILL` in favour of the specialty floor.
- Positive regression: a `field` hand cannot receive `machine_operator` haul authority. Negative regression: a `logistics` hand with `machine_operator` binds a haul.

## LOG-05 (Low) - GVW ignores truck tare; activation clamps bushels before the axle check

- Evidence: [[src/farmbench/engine/scheduler/index.ts#haulComplianceVerdict]] compares
  `bushels * 56` with 80,000 lb (461-480); the truck itself weighs tens of thousands of pounds. The
  activation frost check uses `Math.min(order.effectData.bushels, truckCapacityBu())`
  (registry-work-order-activation.ts:588-590).
- Impact: the GVW check is never binding once the 25-ton payload gate exists, and the axle gate
  can check a smaller load than the order carries (masked today because the axle gate is stricter).
- Fix: carry a published truck tare and compare `tareLb + loadLb` to GVW; use the real bushels in the axle check.
- Positive regression: a 1,000 bu corn load on a 25-ton truck is refused by payload and the GVW math shows tare + load. Negative regression: 700 bu passes with the same basis.

## LOG-06 (Low) - Activation specialty rejection omits the enabling tool

- Evidence: registry-work-order-activation.ts:474-490 returns `SPECIALTY_REQUIRED` or
  `INSUFFICIENT_SKILL` without `enablingTool`, while the spray branch (432-455) supplies
  `manage_workforce`.
- Fix: add `enablingTool: 'manage_workforce'` (specialty) / `'train_worker'` (skill) to both data objects.
- Positive regression: the rejection data names the tool. Negative regression: the accepted path is unchanged.

## LOG-07 (Low) - Late delivery affects performance only through a manager review

- Evidence: [[src/farmbench/engine/worker-performance.ts]] `applyPendingHaulReviews` (338-366)
  folds only `seam.haulReview`, written by `verifyTask` (delegation.ts:230-300).
- Fix: in `advanceWorkerPerformanceNight`, fold a completed haul with a late/overdue stamp as a bad sample when no review exists.
- Positive regression: a late delivery lowers the EWMA without a review. Negative regression: an on-time haul leaves it unchanged.

## LOG-08 (Low) - Hire-market candidates are role-agnostic

- Evidence: [[src/farmbench/engine/labour-management.ts#hireMarketCandidate]] (717-770) draws from
  seed/season/week/slot only; the ask is clamped into the role band at hire (labor.ts:461-476).
- Fix: include the role in the RNG coordinate in `hireMarketCandidate` and `hireMarketPoolSize`.
- Positive regression: two roles in one week see different asks. Negative regression: one role/index stays deterministic.

## LOG-09 (Low) - Wage band enforced only at hire

- Evidence: `pay_bonus` writes the raised wage with only positivity checks (labor.ts:2017-2053;
  task-assignments.ts:613-630); `WAGE_OUT_OF_BAND` exists only in `hire_worker` (487-496).
- Fix: clamp or refuse a raise past the role band in `pay_bonus`, echoing the band.
- Positive regression: a raise past 3,000 is clamped with `ignoredArgs`. Negative regression: a raise inside the band applies exactly.
