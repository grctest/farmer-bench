# Gate 7 — Recoverable at real cost

**Result:** Partially functional.
**Evidence class:** `source-verified` (no runtime probe).

## Gate contract fields

| Field | Value |
|---|---|
| Public tool / action | `repair_machine` (`registry/machinery-repair.ts:41`), `calibrate_equipment` (`registry/machinery-logistics.ts:119`), `clean_implement` (`registry/machinery-logistics.ts:437`), `lay_up_machine` (`machinery-logistics.ts:1529`), `start_work_order` re-pass, `spray_field`, `hire_contractor` (`machinery/hire-contractor.ts`), `sell_machine`/`buy_machine` |
| Availability predicate | repair phase `M/A/E`; calibration `M/A/E` + not laid up + not freezing; clean `M/A/E`; contractor gated by `externalLaborAllowed` |
| Handler | `repair_machine` invoke, `calibrateToolEntry`, `cleanImplementToolEntry`, `layUpMachine` tool, `createOperationWorkOrder` |
| Engine mutation | condition restored, `calibrationDays[kind]`, `lastCleanoutDay/YearIndex`, `laidUp`, `layUpYearIndex` |
| Scheduler / Night caller | `createMachinerySystem` `completeReadyRepairs` (266-274), `runScheduledMaintenance` (2829), `applyMachineLayUp` (2599) |
| Persisted state | condition, `outOfService`, `readyTick`, `repairVendor`, `partsStatus`, `repairResumeWorkOrderIds`, `notebook` notices |
| Observation / alert | `REPAIR_ALREADY_PENDING`, `MACHINE_AT_FULL_CONDITION`, `MACHINE_LAID_UP`, `FROZEN_GROUND`, `IMPLEMENT_FOULED`, `CALIBRATION_NOT_APPLICABLE`, `CLEANING_NOT_APPLICABLE` |
| Recovery action | repair cost = `repairQuoteCents(resale × gain/100)` (×1.5 express) and downtime `repairDowntimeDays` (base 2/4 d ± parts delay/express/yard, min 1) |
| Buyer / disposal gate | `sell_machine` refuses leased, pledged, in-use, contaminated or uncontained-spill machines |
| Ledger / NAV | `repairLedgerOnceKey(machineId, jobId)` once-keyed `repairs`/`cash` (or parts/labour split); repair condition gain enters `resaleValueCents` |
| Exact source symbols | `machinery.ts#repairQuoteCents` (1090), `#dealerRepairQuoteCents` (~1105), `#repairDowntimeDays` (1059), `#repairMachine` (453), `#resaleValueAtCondition` (493), `machinery-repair.ts#repairToolEntries`, `machinery-logistics.ts#calibrateToolEntry`, `cleanImplementToolEntry` (437) |
| Evidence class | `source-verified` |

## Costed recovery routes that are live

| Route | Cost | Bounded effect | Idempotency |
|---|---|---|---|
| `repair_machine` | resale × gain/100, ×1.5 express; parts/labour split | condition + gain, capped at 100 | `repairLedgerOnceKey`; also refuses a second claim while `readyTick > clock.ticks` |
| Re-pass (`weed`/`stone_pick`) | fuel + labour + wear; plus the weed pass ladder charge `weedPassChargeCents` (weeder 800 / hoe 1,400 / herbicide 2,800 ¢/acre) posted to `crop_protection`/`cash` via `weedCompletionCharges` → `settleAgronomyCharges` | each stone pass drops exactly one load class | deduped by `ledgerRecordsWeedOrder` order tag; order-id keyed effectData |
| `spray_field` chemical control | `pestTreatmentChargeCents(profile, acres)` (product + application per acre; also at work-order create, `registry-work-orders.ts:2374`) | seedbank reduction via settlement | order-id keyed |
| `lay_up_machine` | `MACHINE_LAY_UP_COST_CENTS` posted to `repairs`/`cash` | clears `layUpProtectionActive`, avoids cold-exposure and fire rolls | `layUpRequested` cleared; `layUpYearIndex` |
| `sell_machine` | 3 % commission + 15,000 ¢ transport | removes the asset at its current resale | `MACHINE_IN_USE` / `SALE_REQUIRES_LIEN_RELEASE` gates |

## Routes that are refused for the three implements (source-verified)

- **`calibrate_equipment`** → `CALIBRATION_NOT_APPLICABLE` (`validKinds: []`, "this implement has no calibration routine") because `calibrationKindsForMachine` has no `weeder`/`stone_picker` entry (F-02).
- **`clean_implement`** → `CLEANING_NOT_APPLICABLE` (`kind: 'weeder' | 'stone_picker'`), because `CLEANABLE_KINDS = {tillage, planter}` (F-03).
- **`hire_contractor`** → `UNKNOWN_SERVICE` for `weed`/`stone_pick`; there is no emergency custom-hire alternative (F-06).

## Notes

- Repair of a grounded unit is permitted; `repair_machine` does not gate on `machineGrounded`, so a condition-39 implement can be recovered by paying.
- A repair job records `repairResumeWorkOrderIds`; completion resumes only that list (`pausedWorkOrderIdsForMachine`), so a repair cannot resume unrelated orders.
- A `weed` re-pass after an injury does not clear `sprayDamage` (no writer sets it back to 0 in the weed branch); the damage is permanent for the stand, which is a bounded, non-erasable history.

## Result

Partially functional: re-pass, repair, lay-up, spray and replacement are real and priced once; calibration, cleaning and custom hire are not reachable for these implements.
