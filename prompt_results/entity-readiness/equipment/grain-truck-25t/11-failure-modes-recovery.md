# Stage 11 — Failure modes and recovery

**Stage verdict: Fully functional**
Evidence: **source-verified**. No runtime probe.

## Evidence matrix

| # | Failure | Specific code | Non-destructive? | Actionable next tool | Source symbol | Reachable? |
|---|---|---|---|---|---|---|
| 11.1 | Breakdown (loaded haul) | `outOfService` + `MACHINE_GROUNDED`/breakdown notice | Yes (state paused, no grain moved) | `repair_machine`, `schedule_maintenance` | `machinery-system.ts#484-510, #553-570, #640-661` | Pass |
| 11.2 | Empty tank | dry flag → order paused 'machine refuel — tank dry', `FUEL_RESERVE_LOW` | Yes (no wear/hours on dry tick) | `refuel` | `machinery.ts#1493-1513`; `machinery-system.ts#588-600, #2311-2336` | Pass |
| 11.3 | Overweight axle | `SPRING_FROST_AXLE_LIMIT` / `AXLE_FROST_LIMIT` (+`maxBu`) | Yes (gate before freight/binding) | `reschedule`, `reduce_bushels` | `crop-haul.ts#432-448`; `registry-work-order-activation.ts#582-609`; `scheduler/index.ts#458-473` | Pass |
| 11.4 | GVW breach | `GVW_BREACH` | Yes | `reduce_bushels` | `crop-haul.ts#419-431`; `scheduler/index.ts#447-457` | Pass |
| 11.5 | Payload breach | `PAYLOAD_EXCEEDED` | Yes | `reduce_bushels` | `crop-haul.ts#412-418`; `scheduler/index.ts#478-493` | Pass |
| 11.6 | Out-of-exemption distance | `REGULATORY_BLOCK` with distance/exemptMiles/reasons | Yes | `manage_workforce` (CDL) | `registry-work-order-activation.ts#536-577`; `task-assignments.ts#cdlGateForHaul#312-342` | **Unreachable with published destinations** — TR-CDL-UNREACHABLE (max 42 km ≈ 26 mi < 150 mi) |
| 11.7 | Spring frost axle in Feb–Apr | as 11.3 | Yes | `reschedule` | `calibrated-livestock.ts#671, #710-713` | Pass |
| 11.8 | Elevator queue delay | `SLOT_FULL` (+ next day), `OUT_OF_HOURS`; `queueWaitHours`/`deferredBu` disclosed | Yes | `schedule_delivery` next day | `logistics.ts#1313-1397, #1102-1106, #1281-1282` | Pass |
| 11.9 | Muddy approach | `weatherWearMultiplier` 2.5 and `terrainFuelUplift` 0.15 | Yes | adapt route/tyres | `machinery.ts#179-224` | Pass |
| 11.10 | Cold-start refusal | `coldStartRiskPct` 25 in freeze with summer diesel; `FROZEN_GROUND` calibration refusal | Yes | `refuel` winter grade, `lay_up_machine`, retry after thaw | `machinery.ts#1585-1595`; `machinery-logistics.ts#192-203, #958` | Pass |
| 11.11 | Missing parts | `PARTS_UNAVAILABLE` + `partsStatus: ordered`; repairs wait `repairPartsDelayDays` | Yes | `order_parts`, `manage_shop`, wait | `machinery-repair.ts#248-267`; `machinery.ts#997-1003` | Pass |
| 11.12 | Lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE` on sell, settle and relist | Yes | `release_lien` | `machinery.ts#1489-1503`; `machinery-auction.ts#192-207, #456-470` | Pass |
| 11.13 | Rejected haul rollback | No freight post, booking unconsumed, no grain moved, no hours consumed | Yes | `activate_work_order`/reduce load | `logistics.ts#1198-1228` returns `result.state` (pre-haul) | Pass |
| 11.14 | Harness crash on rejection | `classifyToolError` maps input errors to `VALIDATION_ERROR`/`harness: false`; registered code union | Yes | correct args | `tools/tool-codes.ts#classifyToolError`, `tool-domains.md#37-39` | Pass (source-level) |

## Complete trace

- **Public tool / action + schema.** `haul_load`, `schedule_delivery`, `activate_work_order`, `refuel`, `repair_machine`, `schedule_maintenance`, `lay_up_machine`, `sell_machine`, auction tools, `settle_elevator`, `calibrate_equipment`, `configure_machine` — generated or declared closed schemas; all rejection codes are returned in `data` with `code`.
- **Registration and availability.** Each is a single admitted registry entry; availability predicates are state/phase-based, not caller-forged.
- **Handler.** Rejection paths return the **pre-call** `state` (e.g., `haul_load#1216-1228` returns `result.state` and does not post freight; `configure_machine#380-386` returns untouched state; `refuel` cash/parts gates return before writes); work-order activation refusals carry `activationArgs` and enabling tool.
- **Engine mutation on accept only.** `applyHaulWorkOrder` dedupes on `haulReceiptLotId` (`crop-haul.ts#469-470`); `postOnceKeyedLedgerEntry` guards money (`ledger.ts#270-290`); `assertStateInvariants` runs post-invoke (`dispatcher.ts#1618-1625`) so a bad state becomes `VALIDATION_ERROR` with `harness: false`, not a crash.
- **Scheduler / Night caller.** Night wear/breakdown/dry-tank passes pause orders with notices (`machinery-system.ts#531-602`); recovery through `repair_machine`/`schedule_maintenance` resumes persisted `repairResumeWorkOrderIds`.
- **Persisted state and invariants.** No mutation on rejection; on accept, `outOfService`, `readyTick`, `fuelTankL`, `workOrders.status`, ledger and inventory update; invariants validate machine/work-order/lay-up references.
- **Observation / alert.** Notices carry stable ids, `code`, `enablingTool`, `message`; `get_machinery_status` publishes readiness/fuel/cold/lien-relevant fields; auction statuses and gate data disclosed in tool results.
- **Ledger / NAV settlement.** Freight and fees post only after all gates pass; once-keys prevent double posting; rejected calls post nothing (`logistics.ts#1198-1228`, `machinery-auction.ts#234-290` failed-fee is the deliberate exception for a failed listing).
- **Exact source symbols.** `engine/crop-haul.ts#387-455, #463-710`; `engine/machinery.ts#997-1039, #1493-1513, #1585-1595, #419-448`; `engine/machinery-system.ts#484-602, #2311-2336`; `engine/scheduler/index.ts#424-495`; `tools/registry-work-order-activation.ts#533-629`; `tools/registry/logistics.ts#1090-1291, #1297-1397`; `tools/registry/machinery-repair.ts#248-267`; `tools/registry/machinery-auction.ts#192-207, #456-470`; `tools/tool-codes.ts#classifyToolError`.
- **Evidence class.** source-verified; no runtime crash/retry was exercised (not re-probed).

## Gate assessment

Exposed ✓ · Reachable ✓ (except the CDL distance path) · Executed ✓ · Effective ✓ · Observable ✓ · Settled ✓ · Repeatable ✓ (source-level). Guard paths are non-destructive and name an enabling tool; the only unreachable guard is the out-of-exemption distance case (TR-CDL-UNREACHABLE).

Back to the [pack index](README.md).
