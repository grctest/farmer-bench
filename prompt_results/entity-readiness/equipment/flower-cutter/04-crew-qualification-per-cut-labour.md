# 04 — Crew operability, qualification and per-cut labour

## Verdict for this stage

**Partially functional / broken on the crew-wage binding.** Two defining constraints
of the prompt fail in current source: the cut is not bound to a `flower_cutter`
specialty, and the per-cut worker wage posting is bypassed when settlement runs
from the scheduler.

## Evidence matrix

| Check | Source symbol | Result | Evidence |
|---|---|---|---|
| Worker specialty exists | `src/farmbench/engine/workforce.ts#WORKER_SPECIALTIES` (`flower_cutter`, minSkill 0.6) | exists | source-verified |
| Speciality for order ops | `SPECIALTY_FOR_OPERATION` (`scheduler/index.ts:249`) | `harvest: machine_operator`; no `cut_flowers` key | source-verified |
| Work-order op vocabulary | `WORK_ORDER_OPERATIONS` (`scheduler/work-orders.ts:71`) | no `cut_flowers` operation | source-verified |
| Operator gate | `operatorQualifiedForOperation` (`scheduler/index.ts:275`) | enforces specialty for mapped ops; flower_cut not mapped | source-verified |
| Harvest crew booking | `manage_harvest` `crew` action → `bookCustomCrew` (`harvest-logistics.ts:119`) | books a contractor crew (48,000c/ac for cut_flowers), no worker specialty | source-verified |
| Hand-harvest gate | `handHarvestCrewCovers` (`tools/harvest-gates.ts:234`) | requires booked crew size/acres on the day | source-verified |
| Per-cut hours (acre rate) | `FLOWER_CUT_HOURS_PER_ACRE` → `flowerCutHoursForAcres` (`labor.ts:19,200`) | 12 h/ac cut_flowers, 8 h/ac sunflower_flowers | source-verified |
| Per-cut hours (stem rate) | `FLOWER_CUT_STEM_CUT_RATE = 2500`, `flowerCutBookedHours` (`labor.ts:24,26`) | stems / 2500, capped 24 h | source-verified |
| Wage posting | `postFlowerCutLabour` (`labor.ts:253`) | resolves `workerId` in `labour.workers`; requires employed, PPE (`cut_gloves`), shift cap | source-verified |
| Completion call | `applyFlowerHarvestCompletion` (`crop-completion.ts:1502`) | `workerId: order.operatorId ?? ''` | source-verified |
| Operator released before settlement | `completeWorkOrder` → `withReleasedBindings` (`scheduler/work-orders.ts:814,1565`) | sets `operatorId: null` on the completed order | source-verified |
| Scheduler passes cleared order | `scheduler/index.ts:2706` passes `progressed.order` (operatorId null); `progressed.operatorId` holds the worker | **worker id lost** | source-verified |
| Owner fallback | `ownerCrewFallback` requires `operatorId === null` and `crewEmployed && PPE` | triggers on owner-run cut, posting cash `cutLabourCents` rather than worker pay | source-verified |
| Fatigue / availability / shift cap | `fatigueGainForHours`, `workerAvailable`, `withinOperatorDailyShiftCap` | used by `postFlowerCutLabour` and labour system | source-verified |
| Settle pay | `settleWorkerPay` → Night `wagesPayableCents` | wages settle nightly, but only if `postFlowerCutLabour` ran | source-verified |
| Owner labour cost | `ownerLaborCostCents` returns 0 | owner time is unpriced | source-verified |
| Night labour cycle | `labor-system.ts#dailyLaborCycle` | reads `flowerCutBookedHours` for order hours (stem rate) | source-verified |

## Trace

1. **Booking.** `harvest_field` creates a `harvest` work order. For a flower stand,
   `handHarvestLabourRequirementForCrop` returns `{crewSize:4, hoursPerAcre:12,
   costCentsPerAcre:48000}` for `cut_flowers`. If no booked custom crew covers the
   day/acres, the order stays `QUEUED` with `HAND_HARVEST_CREW_REQUIRED` and
   `crewEnablingTool: "manage_harvest"`.
2. **Crew booking.** `manage_harvest {action:"crew", cropId:"cut_flowers", ...}`
   debits `contractor_expense` 48,000c/acre and stores the crew row.
3. **Dispatch.** The scheduler chooses an operator via `availableOperatorIds`
   (`W-owner` first, then workers) and `operatorQualifiedForOperation(..., "harvest")`.
   Because `SPECIALTY_FOR_OPERATION.harvest = "machine_operator"`, a
   `flower_cutter`-specialised worker is **not** required (and if their specialty is
   set to `flower_cutter` they are rejected by
   `requiredSpecialty !== effectiveSpecialty`), so the crew specialty is not the
   binding qualification.
4. **Completion.** `advanceWorkOrder` → `completeWorkOrder` sets `operatorId: null`
   before `applyCropWorkOrderCompletion` runs. `applyFlowerHarvestCompletion` calls
   `postFlowerCutLabour` with `workerId: order.operatorId ?? ''` = `""`.
5. `postFlowerCutLabour` finds no worker `""` → `WORKER_NOT_EMPLOYED`. The caller's
   `ownerCrewFallback` only fires when `order.operatorId` is `null`/`undefined`, which
   it now always is:
   - If at least one employed worker exists and PPE is stocked, it books a cash
     ledger line `cutLabourCents = 48000·acres / bookedHoursFactor` (≈ 96,000c/acre
     at 12 h/ac because `bookedHoursFactor = 0.5`).
   - Otherwise it refuses the cut with `WORKER_NOT_EMPLOYED`.
6. **Per-cut posting path.** The worker-hour branch (`postFlowerCutLabour` →
   `flowerCutLabour.postings`, wage accrual) is therefore unreachable from the
   normal scheduler path; only direct unit calls (as in
   `tests/unit/engine/flower-cut-labour-gate.test.ts`) exercise it.

## Findings

- **FC-F1 (High).** Thread the pre-release operator into settlement
  (`progressed.operatorId` at `scheduler/index.ts:2706`) or retain `lastOperatorId`
  on the completed order.
- **FC-F2 (High).** Add a `cut_flowers`/flower-cut work-order operation and map it to
  the `flower_cutter` specialty, or special-case flower harvest in
  `operatorQualifiedForOperation`.
- **FC-F3 (Medium).** A custom crew debit and an additional completion labour debit
  both charge for the same cut.
- **FC-F5 (Medium).** The two per-cut hour authorities disagree.
- **FC-F7 (Low).** Owner-only / no-hired-crew farms cannot settle a flower cut even
  with a booked custom crew.

## Proposed regression scenarios

- **Positive:** fixed-seed run with one employed `flower_cutter` hand; complete a
  flower harvest; expect one `flowerCutLabour` posting whose `hours` equal the
  published acre rate, one wage accrual, and no cash fallback line.
- **Negative:** complete the same order with `operatorId` cleared and no PPE; expect
  `PPE_REQUIRED` and no state mutation.
- **No free cut:** no booked crew → order stays queued with
  `HAND_HARVEST_CREW_REQUIRED`; no bunch lot is minted.
