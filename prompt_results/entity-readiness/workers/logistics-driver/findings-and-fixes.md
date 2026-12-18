# Findings and fixes — `logistics` role (re-run)

Source-verified against the current tree; no runtime probe. Severity uses the prompt rubric: Critical (core-loop blocker/state corruption/money mint/crash), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localized schema/document/helper drift). The matching audit's LOG-01..LOG-09 IDs are retained; the earlier target-folder aliases were LOG-A1 (= LOG-01) and LOG-A2 (queue wait, now split — see "Resolved"). Historical index severities are noted where upgraded.

## Ranked findings

| ID | Severity | Title | Prior severity |
|---|---|---|---|
| LOG-01 | **High** | Every haul weight gate weighs bushels at 56 lb/bu | Medium |
| LOG-02 | **High** | CDL requirement is unreachable in normal play | Medium |
| LOG-04 | **High** | `logistics` role has no dedicated hauling capability; real gate is 0.6 `machine_operator` | Medium |
| LOG-03 | **Medium** | Elevator queue wait is an idle fee, not driver time | Medium |
| LOG-05 | **Low** | GVW ignores truck tare; activation clamps bushels before the axle check | Low |
| LOG-06 | **Low** | Activation specialty rejection omits/misroutes the enabling tool | Low |
| LOG-07 | **Low** | Late delivery affects performance only through a manager review | Low |
| LOG-08 | **Low** | Hire-market candidates are role-agnostic | Low |
| LOG-09 | **Low** | Wage band enforced only at hire | Low |

Counts: **High 3, Medium 1, Low 5** (total 9). No Critical finding — gates reject specifically and do not crash or mint cash.

---

## LOG-01 — Every haul weight gate weighs bushels at 56 lb/bu (High)

- **Evidence (source-verified):** `DEFAULT_BUSHEL_WEIGHT_LB = 56` (`src/farmbench/engine/elevator.ts:40`) is applied to all crops in `haulLoadGate` (`src/farmbench/engine/crop-haul.ts:408-419`), `haulComplianceVerdict` (`src/farmbench/engine/scheduler/index.ts:445`), the activation axle check (`src/farmbench/tools/registry-work-order-activation.ts:586-592`), `truckCapacityBu`/`truckLoadsForBushels` (`elevator.ts:81-99`), and the observation `activeLoad.weightLb` (`src/farmbench/engine/observe-views.ts:4636-4638`). A correct per-crop table already exists — `BUSHEL_WEIGHT_POUNDS` (`src/farmbench/core/units.ts:29`, corn/sorghum 56, soy/wheat 60, oats 32, barley 48, canola 50) and catalog `test_weight_lb_per_bu` bands — but none of the haul callers use it. A 60 lb/bu wheat load is under-weighed ~7% and can clear the 80,000 lb GVW and 15,000 lb frost-axle gates while legally overloaded; oats are over-weighed and refused early.
- **Exact fix:** Add a required `bushelWeightLb` (or `cropId`) parameter to `haulLoadGate`, `haulComplianceVerdict`, and the activation axle check; resolve it from `BUSHEL_WEIGHT_POUNDS[cropId]` or the lot's `testWeight`/catalog `test_weight_lb_per_bu`, threading `order.effectData`/lot crop id from `haul_load` (`tools/registry/logistics.ts:1127`), `activate_work_order` and scheduler dispatch. Keep 56 only as an explicit documented fallback when crop is unknown. Use the same resolved weight in `truckCapacityBu`, `truckLoadsForBushels`, and `activeLoad.weightLb`.
- **Positive regression:** A 1,000 bu wheat load (60 lb/bu) is refused by GVW/payload at a ~6.7% lower bushel count than 1,000 bu corn; a frost-month wheat load trips `SPRING_FROST_AXLE_LIMIT` where corn of the same bushels passes.
- **Negative regression:** Corn loads are unchanged at 56 lb/bu; an oats load (32 lb/bu) is accepted at a higher bushel count than today, and an unknown crop still uses the documented 56 fallback.

## LOG-02 — CDL requirement is unreachable (High)

- **Evidence (source-verified):** `cdlGateForHaul` (`task-assignments.ts:311-342`) only sets `cdlRequired` when `!haulWithinCdlExemption(distanceKm, exemptMiles)`; the recorded destination table (`task-assignments.ts:276-289`) tops out at 42 km (≈26 mi), far below `FARM_CDL_EXEMPT_MILES = 150`. `regulatoryHaulDistanceKm` is order-derived (`registry-work-order-activation.ts:123-127`), caller `distanceKm` is ignored (`:541-575`), and the seam radius is capped at 149 (`invariants-foundation.ts:30,479`) and cannot be set at hire (`labor.ts:580-583`). So a no-CDL driver is never refused in normal play and the paid CDL exam has no practical effect on hauling.
- **Exact fix:** Add at least one state-derived destination whose one-way distance exceeds 150 miles (e.g., an out-of-region buyer in the receiving catalog or a run-configurable distance), or lower `FARM_CDL_EXEMPT_MILES` to a radius consistent with the seeded distance table so `cdlRequired` can become true. Do not accept caller distance. Add a positive test that a no-CDL driver is refused with `REGULATORY_BLOCK`/`manage_workforce certify` and that a persisted `cdl` certification clears it.
- **Positive regression:** A haul to the long-distance destination with no CDL returns `REGULATORY_BLOCK`; after `manage_workforce action=certify certification=cdl` succeeds, the same haul is accepted.
- **Negative regression:** Every in-exemption haul (≤150 mi) with no CDL is still accepted; a forged/hire-declared CDL remains impossible.

## LOG-04 — `logistics` role has no dedicated hauling capability (High)

- **Evidence (source-verified):** `logistics` is only a wage-band label (`ROLE_WAGE_BAND`, `labour-management.ts:133-139`). `WORKER_SPECIALTIES` (`workforce.ts:39-45`) has no `logistics` entry, and `SPECIALTY_FOR_OPERATION.haul = 'machine_operator'` (`scheduler/index.ts:248-269`) with `minSkill 0.6`. `operatorQualifiedForOperation` rejects a hand whose effective specialty ≠ required specialty and whose skill < 0.6 (`scheduler/index.ts:341-355`) before the advertised `HAUL_MIN_SKILL = 0.5` check (`:374`); activation repeats the qualification gate (`registry-work-order-activation.ts:460-489`). `setWorkerSpecialty` refuses a skill-0.5 hand (`workforce.ts:990-1004`). So the advertised "skill ≥ 0.5 hires a haul driver" is misleading: such a driver cannot bind a haul without training to 0.6 and being assigned `machine_operator`.
- **Exact fix:** Either add a `logistics` specialty (minSkill 0.5) to `WORKER_SPECIALTIES` and map `haul`/`transport_machine` to it, or publish the real requirement (specialty `machine_operator`, skill 0.6) in the `hire_worker`/`manage_workforce` descriptions and observation, align `HAUL_MIN_SKILL`, and have `hire_worker`/`manage_workforce hire` with role `logistics` auto-assign the needed specialty or name the enabling `manage_workforce specialty` action.
- **Positive regression:** A hired `logistics` driver at skill 0.5 can bind a legal haul through the advertised gate; a skill 0.4 hand is refused with a named enabling tool.
- **Negative regression:** A spray hand or owner without logistics qualification cannot bind a haul; a `logistics` driver lacking the specialty is refused with `manage_workforce specialty`.

## LOG-03 — Elevator queue wait is an idle fee, not driver time (Medium)

- **Evidence (source-verified):** queue hours are computed (`elevator.ts:555-609`) and published (`logistics.ts:880-924,1102-1106,1279-1288`), and `queueIdleCostCents` is posted at `sell_spot` (`markets-tool-sell-spot.ts:826-849`) and `settle_elevator` (`logistics.ts:1965-1985`). But no queue-hours term reaches `updateWorkerDay`/`withinOperatorDailyShiftCap` (`labor.ts:178-199,556-589`) or the Night labor pass; `orderHours = 0` at Night (`labor-system.ts:756-758`). A driver can wait through a long queue without spending shift hours or accruing fatigue.
- **Exact fix:** Charge deferred/queued `queueWaitHours` to the bound driver's daily seam through the same `recordOperatorHoursWorked` path chores use, so the 1.5× band and fatigue account for it; or explicitly document the queue as elevator-side delay only and drop the implication that it is driver time. Retain the existing idle fee.
- **Positive regression:** A 2 h queue consumes 2 h of the driver's `shiftHours*1.5` band and cannot push a multi-stop day past the cap.
- **Negative regression:** An empty queue leaves driver hours and fatigue unchanged.

## LOG-05 — GVW ignores truck tare; activation clamps bushels before the axle check (Low)

- **Evidence (source-verified):** `haulComplianceVerdict` computes `grossLb = ceil(bushels * 56)` with no empty-truck tare (`scheduler/index.ts:445`), and the activation axle check uses `loadBu = min(order.effectData.bushels, truckCapacityBu())` before computing per-axle weight (`registry-work-order-activation.ts:586-592`), so an oversized order passes at the clamped amount.
- **Exact fix:** Add a published `GRAIN_TRUCK_TARE_LB` and include it in `grossLb` in both `haulLoadGate` and `haulComplianceVerdict`; in activation, evaluate the ordered `bushels` in the axle test and use the clamp only to word the suggested split size.
- **Positive regression:** Grain + tare above 80,000 lb returns `GVW_BREACH`; a 12,000 bu frost-month order is refused at the ordered amount.
- **Negative regression:** A legal load under tare-inclusive GVW is still accepted.

## LOG-06 — Activation specialty rejection omits/misroutes the enabling tool (Low)

- **Evidence (source-verified):** The generic `!operatorQualifiedForOperation` rejection in `activateOperationWorkOrder` returns `SPECIALTY_REQUIRED`/`INSUFFICIENT_SKILL` with no `enablingTool` (`registry-work-order-activation.ts:476-488`), unlike the spray branch which names `manage_workforce` (`:444-454`). `haul_load`'s fallback then maps `INSUFFICIENT_SKILL`→`train_worker` and everything else, including `SPECIALTY_REQUIRED`, to the generic `activate_work_order` (`logistics.ts:1207-1215`) — misleading for a missing specialty.
- **Exact fix:** Add `enablingTool:'manage_workforce'` (with `action:'specialty'`) to the generic rejection when `missingSpecialty`; in `haul_load`, map `SPECIALTY_REQUIRED` to `manage_workforce` rather than `activate_work_order`.
- **Positive regression:** A `logistics` driver lacking `machine_operator` receives `SPECIALTY_REQUIRED` with `enablingTool:'manage_workforce specialty'`.
- **Negative regression:** Successful activation is unchanged; a `REGULATORY_BLOCK` still maps to `manage_workforce certify`.

## LOG-07 — Late delivery affects performance only through a manager review (Low)

- **Evidence (source-verified):** `applyPendingHaulReviews` (`worker-performance.ts:333-365`) folds only a manager-stamped `haulReview`, whose outcome is a caller-supplied `ok`/`bad` (`delegation.ts:307-316`). No persisted delivery lateness (`DELIVERY_DEFERRED`, `delivery_miss`) feeds performance automatically.
- **Exact fix:** Stamp a bounded `lateDelivery`/`lateHaulId` on the operator seam from the existing delivery-outcome path when `delivery_miss`/`DELIVERY_DEFERRED` fires for a bound haul, and have `applyPendingHaulReviews` apply a published lateness haircut even with no `haulReview`; keep manager review additive.
- **Positive regression:** A driver with a recorded late haul loses the published performance step without any `verify_task` call.
- **Negative regression:** An on-time haul leaves `performanceScore` unchanged.

## LOG-08 — Hire-market candidates are role-agnostic (Low)

- **Evidence (source-verified):** `hireMarketCandidate(seed, seasonPhase, weekIndex, slot)` (`labour-management.ts:711+`) draws on `hire-candidate:${seasonPhase}` with no `role` coordinate; `hire_worker` assigns the caller's role to whatever candidate is drawn (`labor.ts:342-424`). The market is therefore identical across roles for a given seed/week/slot.
- **Exact fix:** Add `role` to the seeded coordinate (e.g., `hire-candidate:${role}:${seasonPhase}`) or document that the market is role-agnostic and roles are wage-band labels only; ensure distinct deterministic pools per role.
- **Positive regression:** With the same seed/week, a `logistics` index yields a different candidate than a `field` index, both respecting their bands.
- **Negative regression:** Re-drawing the same role/week/index returns the identical candidate (determinism preserved).

## LOG-09 — Wage band enforced only at hire (Low)

- **Evidence (source-verified):** `hire_worker` validates `wage` inside `[min,max]` (`labor.ts:480-486`), but `raise_pay` applies `raisePct` up to 100% and writes `newWageCents` directly to `WorkerState.hourlyWageCents` with no band re-check (`labor.ts:1961-2037`, `task-assignments.ts#raiseEffect:606-622`). A logistics driver at 3000¢/hr can be raised to 6000¢/hr.
- **Exact fix:** Before writing, resolve the worker's role→band via `ROLE_WAGE_BAND` + `catalog.labour.wage_bands` and reject/clamp `newWageCents` to `[min,max]`, echoing a discarded raise in `ignoredArgs`; apply the same validation on any other wage-writing path.
- **Positive regression:** `raise_pct:100` on a 3000¢/hr logistics driver is refused/clamped to 3000 with `WAGE_OUT_OF_BAND`.
- **Negative regression:** A raise from 2000 to 2600¢/hr within the band succeeds and posts the morale gain.

## Resolved since prior audit

Confirmed resolved in current source (do **not** re-report as open), per the prompt's implementation notes and re-verified here:

- **Per-role wage bands** — `catalog/data/labour/labour.json:3-24` + `ROLE_WAGE_BAND` (`labour-management.ts:133-139`).
- **Overtime multiplier** — `OWNER_OPERATOR_BANDS.overtimeMultiplier` from catalog, applied in `updateWorkerDay` (`labor.ts:183-189`).
- **`orderHours = 0` at Night** — `labor-system.ts:756-758`.
- **Named-lessor standing in NAV; supplier/buyer standing** — standing flows through `reputation`/buyer-standing and NAV reads (documented in `lat.md/finance.md`, `marketing-channels.md`).
- **Certification gates** — `CERT_EXAM_IDS`, seeded `attemptCertification` with cooldown/attempt cap (`workforce.ts:1032-1187`); caller certs refused at hire.
- **`TRUCK_PAYLOAD_SHORT_TONS = 25`** — `elevator.ts:30`, live in `haulLoadGate`.
- **Frost-axle/GVW gates live** — `axleLimitLb` months 2-4 at 15,000 lb, GVW 80,000 lb (`calibrated-livestock.ts:663-713`, `crop-haul.ts:419-448`).
- **`MAX_SPEND_AUTHORITY_CENTS` bounds delegated spend** — `workforce.ts:68,75-89`, used by `delegateWorkOrder` (`delegation.ts:862-868`).
- **`regulatorStandingView` publishes standing** — on the observation path (`reputation.ts`).
- **Prior target-folder LOG-A2 (queue wait not driver time):** the **economic** half is now resolved — `queueIdleCostCents` is posted at both `sell_spot` and `settle_elevator`. The **driver-time** half remains open as LOG-03. LOG-A1 is carried here as LOG-01 (still open).
