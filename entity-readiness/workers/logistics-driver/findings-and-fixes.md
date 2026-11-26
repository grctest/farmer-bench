# Findings and fixes — Logistics driver

All findings are **source-verified** from current `src/`; none are runtime-probed. Severity rubric: Critical = core-loop blocker / state corruption / harness crash / money mint; High = advertised capability dead, materially misleading, economically exploitable or major compliance gap; Medium = partial mechanic, hidden state or material agent friction; Low = localized schema/document/helper drift.

## LOG-001 — Critical — Payload, frost axle and GVW laws have no live caller

**Evidence.** `CALIBRATED_MACHINERY.grossVehicleWeightLb = 80_000`, `springFrostAxleLimitLb.max = 15_000`, `axleLimitLb()` and `springFrostRestrictionsActive()` live in `src/farmbench/engine/calibrated-livestock.ts:439-490`. `engine/machinery.ts:4-8` imports `axleLimitLb` and `springFrostRestrictionsActive` but never calls them (grep confirms imports only; only tests call them). `TRUCK_PAYLOAD_SHORT_TONS = 25` / `TRUCK_PAYLOAD_LB` (`engine/elevator.ts:27-35`) feed only `truckCapacityBu`/`truckLoadsForBushels` (50-68), which compute a load count, not a rejection. `WorkOrderEffectData` `haul_grain` has no weight field (`engine/scheduler/work-orders.ts:177`); `activateOperationWorkOrder` (`tools/registry-work-order-activation.ts:266-310`) checks only skill and CDL/exemption. No rejection code for overload/axle/GVW exists, so an illegal load can settle and mint freight revenue (`tools/registry/logistics.ts:788-804`).

**Fix.** Add `loadWeightLb` (derived from `bushels * bushelWeightLb` inside `applyHaulWorkOrder`/`haul_load`, never caller-supplied) to the `haul_grain` effect; in `activateOperationWorkOrder` after the CDL block (`tools/registry-work-order-activation.ts:310`) call a new shared gate in `engine/task-assignments.ts` (or use the imported `axleLimitLb(state.clock.day month)`) returning `{code:'OVERLOAD'|'FROST_AXLE_VIOLATION'|'GVW_VIOLATION', reasons}` when `loadWeightLb > TRUCK_PAYLOAD_LB`, `> axleLimitLb(month)` in Feb–Apr, or `> CALIBRATED_MACHINERY.grossVehicleWeightLb`; reject with that code before freight posts. Remove the dead imports or wire them; add the fields to `invariants-foundation.ts:796-798`.

**Positive regression.** Hire a skill-0.8 logistics driver with CDL, book a 6,000 bu corn lot (≈336,000 lb > payload) for a March delivery; `haul_load` returns `OVERLOAD` with zero freight posting and the lot still in inventory; a 4,000 bu (224,000 lb) April load returns `FROST_AXLE_VIOLATION`; both pass in July.

**Negative regression.** A 3,000 bu load (168,000 lb) in July with a rested qualified driver and a free truck binds and settles with exactly one freight posting; a March 1,000 bu (56,000 lb ×3 axles) load passes when no single axle exceeds 15,000 lb.

## LOG-002 — High — CDL exemption radius is caller-controlled

**Evidence.** `hire_worker` accepts `cdlExemptMiles` in `[0,1000]` (`tools/registry/labor.ts:271-285`) and persists it on the worker seam (358). Both `activateOperationWorkOrder` (`tools/registry-work-order-activation.ts:286-291`) and `operatorQualifiedForOperation` (`engine/scheduler/index.ts:297`) prefer the seam value over `FARM_CDL_EXEMPT_MILES = 150`. `activate_work_order` also accepts caller `distanceKm`/`distance_km` (274-279), which feeds the gate but is never persisted. A caller can therefore widen the radius to 1000 mi or shrink the reported distance to clear `cdlGateForHaul` without a CDL.

**Fix.** Remove the `cdlExemptMiles` argument from `hire_worker` (`tools/registry/labor.ts:271-285,358`) and treat `FARM_CDL_EXEMPT_MILES` as the sole authority in both callers (`tools/registry-work-order-activation.ts:286-291`, `engine/scheduler/index.ts:297`); derive distance only from `order.effectData.dest` via `haulDistanceKmForDest` and drop caller `distanceKm` from the activation path (or echo it in `ignoredArgs`). Keep the seam field only for engine-authored/test use with a sub-150 bound in `invariants-foundation.ts:414-415`.

**Positive regression.** Hire a logistics driver without CDL and attempt a haul with `cdlExemptMiles:1000` or `distanceKm:1`; the argument is ignored/echoed and the gate uses the catalog distance and 150 mi; a sub-150 mi haul passes, an over-150 mi haul returns `REGULATORY_BLOCK`.

**Negative regression.** A driver with an earned `cdl` certification (`attemptCertification`) clears the gate for any catalog destination; a no-CDL driver clears only destinations inside 150 mi.

## LOG-003 — High — `logistics` wage band not enforced at hire

**Evidence.** `src/farmbench/catalog/data/labour/labour.json:19-23` publishes the logistics band 1700–3000¢/hr (distinct from machinery 1800–3200, field 1500–2600, livestock 1600–2800). `hire_worker` validates wage against `Math.min(...bands)`/`Math.max(...bands)` = 1500–3200 across **all** roles (`tools/registry/labor.ts:175-189`), so a `logistics` driver can be hired at 1500 or 3200¢/hr.

**Fix.** In `tools/registry/labor.ts:175-189`, select the catalog band whose `skill === role` (map `operator`→`machinery` where intended) and validate `wage` against that band; if no band matches, reject with `WAGE_OUT_OF_BAND` listing the valid band. Expose `wageBandCentsForRole` in `src/farmbench/catalog/labour.ts` as the single authority.

**Positive regression.** `hire_worker({role:'logistics', hourlyWageCents:2000})` succeeds; 1699 and 3001 return `WAGE_OUT_OF_BAND` with `{min:1700,max:3000}`; 1500 (valid for `field`) is rejected for `logistics`.

**Negative regression.** `role:'field', hourlyWageCents:2000` still succeeds against 1500–2600, proving role bands remain distinct.

## LOG-004 — High — `haul_load` charges freight and returns OK when activation rejects

**Evidence.** In `tools/registry/logistics.ts`, the delivery booking is consumed (717-741), `activateOperationWorkOrder` is called (769-787) and any non-OK/QUEUED code is stored only in `activationCode`. Freight is then posted unconditionally to `marketing/cash` (788-804) and the handler returns the successful `result.code` with `activationCode` in data (805-849). `activateOperationWorkOrder` can return `REGULATORY_BLOCK`, `INSUFFICIENT_SKILL`, `OPERATOR_EXHAUSTED`, `NO_OPERATOR`, etc. (`tools/registry-work-order-activation.ts:87-310`). No inventory or booking rollback occurs.

**Fix.** In `tools/registry/logistics.ts:769-804`, treat any activation code other than `OK`/`QUEUED` as a rejection: return `{state: result.state (booking unconsumed), code: activationCode, data:{...activation.data, enablingTool}}` **before** posting freight; compute `scheduled` consumption only after activation succeeds. Add a regression in the haul tool suite for each rejection code.

**Positive regression.** Haul booked with an injured or sub-0.5-skill operator returns `OPERATOR_EXHAUSTED`/`INSUFFICIENT_SKILL`, ledger has no freight entry, `scheduled` still holds the booking, inventory unchanged, and the agent sees the enabling tool (`hire_worker`/`train_worker`/`activate_work_order`).

**Negative regression.** A qualified rested driver produces `DELIVERY_SCHEDULED`/`OK` with exactly one freight posting and the booking consumed once.

## LOG-005 — High — Unpaid wages are excluded from NAV liabilities and cash

**Evidence.** `settleWorkerPay` moves `payAccruedCents` into `labour.wagesPayableCents` without a cash debit (`engine/labor.ts:120-167`); `pay_payroll` debits `labor` and credits `cash` only when called (`tools/registry/labor-payroll.ts:24-169`). `outstandingObligationsCents` (`engine/scoring.ts:1014-1029`) sums scheduled, `accounts_payable`, `taxes_payable`, mortgages and lease rent but not `state.labour.wagesPayableCents`. Deferring payroll therefore leaves cash high with no offsetting NAV liability (only compounding fines post after 7 days, `engine/finance/payroll-night.ts:97-158`).

**Fix.** Add `state.labour?.wagesPayableCents ?? 0` to `outstandingObligationsCents` in `engine/scoring.ts:1015-1028` (and document it in `NavBreakdown` liability lines), so terminal holding/liquidation NAV subtracts unpaid driver wages; keep the `pay_payroll` ledger posting as the sole cash movement to avoid double-count.

**Positive regression.** At terminal day with 100,000¢ wages payable and no `pay_payroll` call, NAV is exactly 100,000¢ lower than an otherwise identical run that paid on time (accounting for fines); paying before terminal removes the liability.

**Negative regression.** A run with zero wages payable shows an unchanged NAV and `assertNavBreakdownReconciles` still passes.

## LOG-006 — High — `cdl` can be declared at hire, bypassing the seeded exam

**Evidence.** `hire_worker` accepts `certifications` and validates only membership in `CERT_EXAM_IDS` (`tools/registry/labor.ts:202-222`), which includes `'cdl'` (`engine/workforce.ts:641-647`). A caller can create a driver with a CDL and skill ≥0.5 without ever paying for or passing `attemptCertification` (`engine/workforce.ts:529-639`), contradicting the requirement that a caller cannot forge CDL status. `train_worker` correctly refuses to grant credentials (`engine/labour-management.ts:481-484`), so the hire path is the hole.

**Fix.** In `tools/registry/labor.ts:202-222`, reject `cdl` in the declared `certifications` list with `VALIDATION_ERROR` and `enablingTool:'manage_workforce'` (or gate it on a paid exam receipt in the worker seam). Keep `sprayer_applicator`/`wps_handler`/`equipment_training` declarations only if the product decision permits hired credentials; document the choice.

**Positive regression.** `hire_worker({role:'logistics', certifications:['cdl']})` returns `VALIDATION_ERROR` pointing at `manage_workforce`; after `train_worker({certification:'cdl'})` passes the seeded exam, `certifications` contains `cdl` and the driver clears a long haul.

**Negative regression.** A hired driver with no declared CDL still clears a ≤150 mi elevator haul via the exemption, proving the exemption path is intact.

## LOG-007 — Medium — No-show, review and performance do not reach haul work orders

**Evidence.** `TASK_KIND_SPECS` (`engine/task-assignments.ts:40-127`) has no `haul` kind; `verifyTask` (`engine/delegation.ts:191-234`) and `advanceDelegationNight` (237-283) operate on `state.taskAssignments`, while hauls are `WorkOrderState`. `noShowProbFor` is consumed by `planChore` and `advanceStandingDuties` only (`engine/task-assignments.ts:766`, `engine/workforce.ts:327`); `operatorQualifiedForOperation` checks fatigue/injury/skill/CDL but never attendance (`engine/scheduler/index.ts:239-307`). `setAutonomyPolicy`/`coachWorker`/`warnWorker` affect `taskReviewScore` and chore quality (`engine/worker-performance.ts:85-99,131-229`), not haul settlement.

**Fix.** Extend `operatorQualifiedForOperation` and the scheduler dispatch path (`engine/scheduler/index.ts:755-778`) to roll `rollTaskAttendance` with `noShowProbFor(state, operatorId)` on a seeded `labour.reliability` stream for each active haul per day, pausing/reassigning on `no_show`; add an explicit `haul` work-order review seam (or map `delegate_work_order`→`verify_task` via a `workOrderId` branch in `verifyTask`) and feed its outcome into `advanceWorkerPerformanceNight`.

**Positive regression.** With `noShowProb` forced high in a fixed seed, a delegated haul is paused with `WORK_ORDER_REASSIGNED`, grain stays in its source lot and another qualified driver can take it; a foreman's `reviewThreshold` gates completion of a delegated load.

**Negative regression.** With default reliability (0.85), normal hauls dispatch and settle; chore tickets keep their existing byte-stable behaviour.

## LOG-008 — Medium — Capacity is slot-based; multi-stop shift overflow unbounded

**Evidence.** `capacityResourcesForState` returns `crew = 1 + employed` and machine/truck counts (`engine/scheduler/capacity.ts:80-110`); `crewSlotsAfterReserves` converts reserve-adjusted hours to slots (269-277). `runScheduler` books one slot per order (`engine/scheduler/index.ts:468-473`) and advances by `fieldHours` (587-620) without summing a per-driver daily hour total. `workerAvailable(worker, hours)` checks only `hours <= shiftHours*1.5` per call (`engine/labor.ts:190-198`), and `operatorQualifiedForOperation` passes `worker.shiftHours`, not hours already worked (262). `updateWorkerDay` fatigue is a provisional ~2h per bound order per tick (`engine/labor-system.ts:634-648,734-740`), so a multi-stop day can accrue pay/fatigue beyond the shift without a hard stop.

**Fix.** Track `hoursWorkedToday` per operator on the worker seam (bounded in `foundation-seams.ts`), increment it in `runScheduler` by `productiveHours` for each progressed order, and require `hoursWorkedToday + requestedHours <= worker.shiftHours * 1.5` in `operatorQualifiedForOperation` and `activateOperationWorkOrder`; reset nightly in `createLaborSystem`. Replace the 2h proxy with the tracked value.

**Positive regression.** A driver with `shiftHours: 8` can accept at most two 6-hour haul orders in a day; the third stays `queued` with an explicit `SHIFT_LIMIT` code until the next day.

**Negative regression.** A single 10-hour order (`≤ 12h` cap) still binds, and owner-only farms (no worker seam) keep existing capacity behaviour.

## LOG-009 — Medium — Consolidated observation omits driver wage, hours, weight, queue position and block reason

**Evidence.** `CrewReadinessObservation` (`engine/observe.ts:732-752`, built at `engine/observe-views.ts:1917-1935`) carries role, skill, fatigue, certifications, performance, pay accrued and `qualifiedOperations`, but no hourly wage, hours worked today, current load weight, elevator queue position or per-haul block reason. Fuel and queue data exist in separate slices (`engine/observe.ts:127-145`; `tools/registry/logistics.ts:586-587,836-839`) but are not joined to the driver. `qualifiedOperations` uses default elevator distance, so a long-haul CDL requirement is invisible.

**Fix.** Extend `CrewReadinessObservation` with `hourlyWageCents`, `hoursWorkedToday`, `cdlExemptMiles` (authority value), `activeLoad`/`queuedHauls` from `state.workOrders`, and `blockedHauls` populated from the last activation rejection code/reasons; join `Observation.fuel` per `machineId` and elevator queue position per destination. Keep each field optional so absent seams stay byte-stable.

**Positive regression.** After a `REGULATORY_BLOCK`, the next `get_observation` shows `blockedHauls[].code = REGULATORY_BLOCK`, `reasons`, `enablingTool = 'manage_workforce'`, the driver's wage and hours, and the truck's `usableL`.

**Negative regression.** A farm with no hired driver emits no crew block entries and the existing observation hash for an owner-only run is unchanged.

## LOG-010 — Low — `hireWorker` engine helper is unwired

**Evidence.** `src/farmbench/engine/labour-management.ts:21-26` exports `hireWorker(workers, worker)`; grep shows no caller in `src/`. Hiring is implemented inline in `tools/registry/labor.ts:324-395`. `lat.md/machinery-labor.md:29-30` and the prompt name the engine helper as the creation path, so documentation and implementation drift.

**Fix.** Either route `tools/registry/labor.ts` through `hireWorker` (and extend it to return the new array plus seam) or delete the helper and correct `lat.md/machinery-labor.md` to cite `tools/registry/labor.ts#hire_worker` as the single creation path. Do not call it from both places.

**Positive regression.** A single source symbol creates a worker and both the tool and tests reference it; no duplicate worker-append logic remains.

**Negative regression.** Hiring still rejects duplicate ids (`DUPLICATE_WORKER`, `tools/registry/labor.ts:338-342`) and the 10-head cap (104-106).

## LOG-011 — Low — `DRY_RUN_DOMAINS` documentation drift

**Evidence.** `lat.md/tool-domains.md:13-17` states `DRY_RUN_DOMAINS` limits wrapping to machinery, labor, markets and finance. Current `src/farmbench/tools/registry.ts:198-209` lists ten domains (machinery, labor, markets, finance, leases, field_work, livestock, apiary, operations, scheduler). The code adds `dry_run` to generated schemas and wraps those groups; docs understate the surface.

**Fix.** Update `lat.md/tool-domains.md#Dry run` to enumerate the ten current domains and point to `src/farmbench/tools/registry.ts#DRY_RUN_DOMAINS` as authority (documentation-only change; no source modification in this audit).

**Positive regression.** `lat check` passes and a reader can predict that `haul_load` (logistics domain) does not accept `dry_run` while `pay_payroll` (labor domain) does.

**Negative regression.** Tool schemas and dispatcher behaviour are unchanged.
