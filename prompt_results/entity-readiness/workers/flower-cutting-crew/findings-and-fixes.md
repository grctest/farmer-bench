# Flower cutting crew findings and fixes

Ranked Critical / High / Medium / Low. Every finding is source-verified against the current tree; no runtime was executed. Line numbers are from this checkout.

Summary: Critical 1 (FCC-03) / High 2 (FCC-01, FCC-02) / Medium 4 (FCC-04, NEW-01, FCC-07, FCC-08) / Low 3 (FCC-05, FCC-06, FCC-09).

## FCC-03

- **Severity: Critical** (the cut settles with zero crew hours on the fallback path; the prompt contract makes a zero-hour cut Critical)
- **Title: completion discards the crew/PPE refusal and completes the cut with a cash charge**
- **Evidence class: source-verified**
- **Location:** `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` lines 1517-1526 (`postFlowerCutLabour`) and 1610-1648 (`workerPosted`, fallback `postLedgerEntry` to `labor`/`cash`, lot mint, cut advance, final-cut clear).
- **Why it matters:** `postFlowerCutLabour` refuses with a reason when no employed worker exists, when `cut_gloves` PPE is missing, when no cut rate applies, or when the daily shift cap is exceeded. The completion never reads that reason: it treats "no posting" as an owner path, posts a cash labour charge, mints the bunch lot, advances `cutsThisYear` and clears the field on the final cut. The crew and PPE gates are therefore non-authoritative. With the default 8 h shift (cap 12 h), any `cut_flowers` block above 1 acre exceeds the cap (12 h/ac), so the fallback is the normal path for real flower fields.
- **Exact fix:** in `applyFlowerHarvestCompletion`, if `cutLabour.posting === undefined`, return the refusal as a non-destructive result (`PREREQUISITE_FAILED`/`UNQUALIFIED_OPERATOR` with `enablingTool: 'hire_worker' | 'buy_ppe' | 'manage_workforce'`) without touching crop state, inventory or the cut counter. Keep an owner-only path only if it checks PPE, records owner hours (see FCC-08), and posts the owner cost consistently.
- **Positive regression:** with no employed worker (or no `cut_gloves`), the harvest is refused and the field/cut counter/inventory are unchanged.
- **Negative regression:** with a valid rested `flower_cutter` and PPE, the lot is minted and `cutsThisYear` advances exactly once.

## FCC-01

- **Severity: High**
- **Title: the `flower_cutter` specialty never qualifies the live flower harvest**
- **Evidence class: source-verified**
- **Location:** `src/farmbench/tools/registry-work-order-harvest.ts:573-580` (`createOperationWorkOrder(state, 'harvest', ...)` for every crop); `src/farmbench/engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION` line 257 (`harvest: 'machine_operator'`) versus line 267 (`cut_flowers: 'flower_cutter'`); `#operatorQualifiedForOperation` lines 339-356.
- **Why it matters:** no work order is ever created with operation `cut_flowers`, so the cutter mapping is dead. The live flower harvest requires `machine_operator`, admitting a machine operator with no cutting specialty and rejecting a qualified `flower_cutter` who lacks it. The advertised specialty is not effective. (`WORKER_SPECIALTIES.flower_cutter` now exists at `workforce.ts:44`, correcting the older "no specialty" premise; the mapping is the remaining gap.)
- **Exact fix:** in `registry-work-order-harvest.ts`, book flower stands with operation `cut_flowers` (or make the operation crop-aware in `createOperationWorkOrder`), and keep `cut_flowers: 'flower_cutter'` in `SPECIALTY_FOR_OPERATION`.
- **Positive regression:** a flower harvest bound to a `flower_cutter` with skill >= 0.6 activates; one bound to a plain `machine_operator` is refused with a specific code.
- **Negative regression:** a grain harvest still requires `machine_operator` and is unaffected.

## FCC-02

- **Severity: High**
- **Title: per-cut posting checks neither cutter specialty, skill nor availability, and skill never reaches the flower lot**
- **Evidence class: source-verified**
- **Location:** `src/farmbench/engine/labor.ts#postFlowerCutLabour` lines 251-296 (checks only employed, `flowerCutPPEStocked`, hours and shift cap); `src/farmbench/engine/crop-completion.ts:1524-1533` (value from `flowerCutHoursValueFactor`, no `workerSkillFactor`), versus `src/farmbench/engine/crop-completion-harvest.ts:1263` where grain harvest applies `workerSkillFactor`.
- **Why it matters:** any employed hand - a milker or spray hand - can post and be paid for a flower cut, and an injured or time-off worker (`workerAvailable` false) can still accrue hours and pay when the shift cap allows. The cutter's skill changes neither hours nor bunch quality.
- **Exact fix:** in `postFlowerCutLabour`, require the worker seam specialty to be `flower_cutter`, `worker.skill >= WORKER_SPECIALTIES.flower_cutter.minSkill`, and `workerAvailable(worker, hours)` before `updateWorkerDay`, returning specific reasons with enabling tools; in `applyFlowerHarvestCompletion`, fold `workerSkillFactor(state, order.operatorId)` into the lot value factor.
- **Positive regression:** a rested `flower_cutter` with skill 0.7 posts the cut and gets a skill-adjusted lot value.
- **Negative regression:** a milker (or injured cutter) is refused and no hours or pay are posted.

## FCC-04

- **Severity: Medium**
- **Title: no heat/injury roll at the synchronous cut posting**
- **Evidence class: source-verified**
- **Location:** `labor.ts:285-295` (`updateWorkerDay` + `recordOperatorHoursWorked` only); `src/farmbench/engine/labor-system.ts:254,797-810` (Night `safetyIncidentRate`/`heatInjuryFactor`).
- **Why it matters:** a cut in dangerous heat without PPE is consequence-free at the moment it happens; the injury can only appear later on the Night pass and cannot interrupt the cut that caused it.
- **Exact fix:** inside `postFlowerCutLabour`, compute `safetyIncidentRate(certified, base, worker.fatigue, ppeHazardFactor(state))` and `heatInjuryFactor(currentMaxC)` and apply an injury exactly as the Night pass does (seeded draw on the published stream).
- **Positive regression:** a hot-day cut with no gloves can injure the cutter and make them unavailable for the next binding.
- **Negative regression:** a cool day with gloves produces no injury.

## NEW-01

- **Severity: Medium**
- **Title: whole-field cut posting key is not field-scoped, so a second field reuses the first posting**
- **Evidence class: source-verified**
- **Location:** `labor.ts#flowerCutPostingKey` lines 210-218 (optional `scope`); `crop-completion.ts:1517-1523` omits `scope`; `flowerCutLabourPosting` returns the existing posting before any worker check (257-258); `crop-completion.ts:1524-1526` reuses its hours for the value factor.
- **Why it matters:** `cutsThisYear` is per stand, so two fields of the same flower crop both reach cut 1 in the same year and collide. The second field books no hours and no pay, and its bunch value is computed from the first field's hours. The zoned path appends a scope, so the defect is specific to whole-field cuts.
- **Exact fix:** pass the field (or order) as `scope` in `applyFlowerHarvestCompletion` (`scope: field.id`), add `fieldId` to `FlowerCutLabourPosting`, and tolerate legacy postings without it.
- **Positive regression:** two `cut_flowers` fields at cut 1 each post their own hours/pay and each lot uses its own hours factor.
- **Negative regression:** replaying the same field/cut returns the same posting and never double-pays.

## FCC-07

- **Severity: Medium**
- **Title: one flower cut is charged twice - custom-crew booking plus per-cut worker wage**
- **Evidence class: source-verified**
- **Location:** `src/farmbench/engine/harvest-logistics.ts#bookCustomCrew` lines 117-190 (posts `contractor_expense`/`cash` at `max(45,000 × days, 48,000 × acres)` for cut flowers) required by `registry-work-order-harvest.ts#handHarvestCrewCovers` (160-180); `labor.ts#postFlowerCutLabour` (wages for the same 12 h/ac).
- **Why it matters:** the crew booking and the per-cut posting both price the same hand-cut labour at the same published 12 h/ac. A season that follows the required path pays the contractor and the worker for one cut, distorting net margin and the crew's apparent cost.
- **Exact fix:** keep one settlement authority. Either the crew booking is the labour (then the per-cut posting should not accrue wage hours for a crew-covered cut), or the wage posting is the labour (then the crew booking should bind capacity without charging a second full labour price). Record the chosen split explicitly in `HAND_HARVEST_LABOUR`.
- **Positive regression:** a crew-covered cut posts exactly one labour cost (whichever authority is chosen) and the other leg is zero or capacity-only.
- **Negative regression:** a pumpkin hand harvest (no flower posting) keeps its crew charge unchanged.

## FCC-08

- **Severity: Medium**
- **Title: per-cut hours saturate at 24 h on one worker and ignore crew size**
- **Evidence class: source-verified**
- **Location:** `labor.ts#flowerCutHoursForAcres` lines 193-197 and `#flowerCutBookedHours` lines 26-39 (both `Math.min(24, ...)`); applied to a single `workerId` in `postFlowerCutLabour`.
- **Why it matters:** a 40-acre cut books the same 24 h as a 2-acre cut, so wage cost does not scale with acreage while the contractor charge does. It also guarantees the shift-cap refusal (cap 12 h at the default 8 h shift) for any cut above 1 acre, pushing every real cut into the FCC-03 fallback. Crew size from `HAND_HARVEST_LABOUR` is never used to share hours.
- **Exact fix:** derive total cut hours from acreage without the 24 h cap, allocate them across the published crew (`HAND_HARVEST_LABOUR[cropId].crewSize`) or the available hands, and let the per-hand daily shift cap reject only when no allocation fits. Record owner hours when the owner cuts.
- **Positive regression:** a 10-acre `cut_flowers` harvest books ~120 h across the crew (or the bounded maximum that fits) instead of 24 h, and the value factor reflects it.
- **Negative regression:** a 1-acre cut is unchanged at 12 h.

## FCC-05

- **Severity: Low**
- **Title: `flower_cut` keys are unreachable in the care-task and task-kind maps**
- **Evidence class: source-verified**
- **Location:** `src/farmbench/engine/workforce.ts:103-133` (`SKILL_REQUIRED_FOR_CARE_TASK`/`SPECIALTY_FOR_CARE_TASK` keyed `CareTask | 'flower_cut'`) while `src/farmbench/engine/care.ts#CARE_TASKS` (22-39) has no `flower_cut`; `src/farmbench/engine/task-assignments.ts:164-169,455-457` while `src/farmbench/engine/state/foundation-seams.ts#TASK_KINDS` (79-97) has no `flower_cut` and `#isTaskKind` (352-354) rejects it; `src/farmbench/tools/registry/animal-care.ts` care dispatch rejects unknown tasks.
- **Why it matters:** these entries can never fire, so `assign_task kind=flower_cut` and a flower-cut care duty are impossible; the maps look implemented but are dead.
- **Exact fix:** add `flower_cut` to `TASK_KINDS` and `CARE_TASKS` (with a `CARE_TASK_SPECS` row and dispatch), or remove the `flower_cut` keys and rely on the work-order path.
- **Positive regression:** `assign_task kind=flower_cut` binds a `flower_cutter` and books the 4-hour chore.
- **Negative regression:** an unknown task kind still returns `VALIDATION_ERROR`.

## FCC-06

- **Severity: Low**
- **Title: two per-acre cut-rate authorities**
- **Evidence class: source-verified**
- **Location:** `src/farmbench/engine/scheduler/capacity.ts#HAND_HARVEST_LABOUR` lines 186-199 (cut_flowers 12 h / crew 4; sunflower 8 / 3) versus `labor.ts#FLOWER_CUT_HOURS_PER_ACRE` lines 19-22 (12 and 8).
- **Why it matters:** the same rates are declared twice; recalibrating one silently disagrees with the other (booked hours versus crew/cash requirement), and it enabled the FCC-07 double charge.
- **Exact fix:** have `capacity.ts` import `FLOWER_CUT_HOURS_PER_ACRE` (or the reverse) so one table is authoritative.
- **Positive regression:** changing the published rate changes both the booked hours and the crew requirement.
- **Negative regression:** a non-flower crop's hand-harvest requirement is unchanged.

## FCC-09

- **Severity: Low**
- **Title: the persisted `flowerCutLabour` seam has no invariant and is unbounded**
- **Evidence class: source-verified**
- **Location:** `labor.ts#FlowerCutLabourState` lines 51-59 (module-augmented optional seam); no check in `src/farmbench/engine/state/**`.
- **Why it matters:** postings accumulate one per field/cut/year with no cap, uniqueness check or shape validation, so a corrupt or duplicated posting can silently change the value factor (`flowerCutLabourPosting` returns the first match) and the state can grow without bound across years.
- **Exact fix:** add `assertFlowerCutLabourState` to the invariant hub: unique keys, positive hours/pay, valid year/cut, posting cap (e.g. four cuts × fields × retained years).
- **Positive regression:** a duplicate posting key fails the tick with a flower-labour `TypeError`.
- **Negative regression:** a normal single posting passes and replay returns the same record.
