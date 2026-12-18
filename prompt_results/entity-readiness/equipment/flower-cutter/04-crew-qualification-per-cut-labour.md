# Stage 4 — Crew operability, qualification and per-cut labour

**Stage verdict: Partially functional** (per-cut hours, wage posting and fatigue are fully wired; the settled `harvest` path binds a generic `machine_operator` and `postFlowerCutLabour` does not require the `flower_cutter` specialty — FC-M2; the `cut_flowers` operation specialty is dead with the operation — FC-H1).

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Cut work order binds an operator through qualification | source-verified | `scheduler/index.ts#operatorQualifiedForOperation` (275) + `SPECIALTY_FOR_OPERATION` (`cut_flowers: 'flower_cutter'`, `harvest: 'machine_operator'`) |
| Worker skill factor prices assigned-operator skill | source-verified | `workforce.ts#workerSkillFactor` (re-exported by `tools/registry/workforce.ts`) |
| Per-cut hours derived from stem/bunch rate and acreage | source-verified | `labor.ts#flowerCutHoursForAcres` (201) using `FLOWER_CUT_HOURS_PER_ACRE` (cut_flowers 12, sunflower_flowers 8); `flowerCutBookedHours` (26) using live `FLOWER_CUT_STEM_CUT_RATE = 2500` stems/h; `flowerCutHoursValueFactor` (207) |
| Stem-cut rate is a live caller in the Night crew pass | source-verified | `labor-system.ts#createLaborSystem` (603) prices active flower-harvest operator hours from `flowerCutBookedHours(cropId, order.acres, biologicalYieldPerAcre)` |
| `fatigueGainForHours`, `workerAvailable`, `settleWorkerPay`, `ownerLaborCostCents` post wage bill | source-verified | `labor.ts#fatigueGainForHours` (170), `#workerAvailable` (499), `#settleWorkerPay` (399), `#ownerLaborCostCents` (653), `#OWNER_LABOR_COST_CENTS_PER_HOUR = 0` (513) |
| `postFlowerCutLabour` books hours once per crop-year-cut and posts one wage liability | source-verified | `labor.ts#postFlowerCutLabour` (253) with `flowerCutPostingKey` (217), `updateWorkerDay` (178), `recordOperatorHoursWorked` (324), posting at 331–360 |
| `dailyLaborCycle` and two-phase payroll | source-verified | `labor-system.ts#createLaborSystem` accrues to `wagesPayableCents` at Night; `labor-payroll.ts#laborPayrollToolEntries` is the single `pay_payroll` cash debit |
| Blocked work queues with an actionable activation path | source-verified | `postFlowerCutLabour` returns `WORKER_NOT_EMPLOYED`/`PPE_REQUIRED`/`OPERATOR_EXHAUSTED`/`PREREQUISITE` with `enablingTool` hire_worker/buy_ppe; `applyFlowerHarvestCompletion` surfaces the code on a notice without minting the lot |

## Complete trace

- **Public tool/action and exact schema.** `hire_worker`, `manage_workforce` (`specialty` action → `setWorkerSpecialty`), `assign_task`, `pay_payroll`, `buy_ppe`; the cut itself is a `harvest_field` work order bound to an operator. The `flower_cutter` specialty is a closed `WORKER_SPECIALTIES` id with `minSkill: 0.6`, set through `manage_workforce`.
- **Registration and availability predicate.** `operatorQualifiedForOperation` requires an employed hand, `workerAvailable` (fatigue < 90), the 1.5× daily shift cap, `FIELD_WORK_MIN_SKILL`, and an exact match to the mapped specialty when one exists (`effectiveSpecialty !== requiredSpecialty` refuses at line 341–344). The owner path is subject only to fatigue/CDL gates.
- **Handler → engine mutation.** `postFlowerCutLabour`: dedupe by `flowerCutPostingKey(cropId, yearIndex, cut, scope)` → require employed worker → require `cut_gloves` PPE → compute hours → enforce daily shift cap → `updateWorkerDay` (pay + fatigue) → `recordOperatorHoursWorked` → append one `FlowerCutLabourPosting`. `applyFlowerHarvestCompletion` calls it before minting the bunch lot and spreads the returned state so the worker seam survives.
- **Scheduler/Night caller.** `scheduler/index.ts` binds and re-checks the operator each dispatch tick; Night `createLaborSystem` accrues settled pay and, for an active flower `harvest_crop` order, books the operator's per-tick hours from `flowerCutBookedHours` (stems = acres × bunch yield × stems/bunch, ÷ 2,500 stems/h) rather than the generic per-tick flat hours (labor-system.ts:599–613); `pay_payroll` is the single cash debit; a same-day payroll call draws down `payAccruedCents` so Night cannot bill twice.
- **Persisted state and invariants.** `state.labour.workers[].payAccruedCents/fatigue`, `extendedSystems.wellbeing` daily-hours seam, `extendedSystems.flowerCutLabour.postings[]`, `state.ledger` wage posting; `assertStateInvariants` post-invoke.
- **Observation/alert.** `crewHint` points at `hire_worker` on a fresh farm; a refused cut emits a notice carrying the specific code and enabling tool; `flowerEnterpriseObservation` publishes booked cut labour as a cost line.
- **Ledger/NAV settlement.** Worker path: pay accrues to `wagesPayableCents`, cash moves once at `pay_payroll`. Owner/crew fallback path: `applyFlowerHarvestCompletion` posts one `labor debit / cash credit` line for the acreage cost when no worker posted. `ownerLaborCostCents` is 0, so owner hours are unpriced by design.
- **Exact source symbols.** `labor.ts#postFlowerCutLabour`, `#flowerCutHoursForAcres`, `#flowerCutBookedHours`, `#FLOWER_CUT_STEM_CUT_RATE`, `#fatigueGainForHours`, `#workerAvailable`, `#settleWorkerPay`, `#updateWorkerDay`, `#ownerLaborCostCents`; `labor-system.ts#createLaborSystem` (603); `workforce.ts#WORKER_SPECIALTIES`, `#workerSkillFactor`; `scheduler/index.ts#operatorQualifiedForOperation`, `#SPECIALTY_FOR_OPERATION`; `crop-completion.ts#applyFlowerHarvestCompletion` (1497–1541, 1684–1721).

## Findings in this stage

- **FC-H1** (High): the `cut_flowers` operation's `flower_cutter` specialty mapping cannot bind anything because the operation is never created or settled.
- **FC-M2** (Medium): the settled flower harvest binds a generic `machine_operator`, and `postFlowerCutLabour` checks employment/PPE/shift-cap but never the `flower_cutter` specialty, so the advertised "qualified cutting crew" is not enforced on the live path.

Both fixes and paired regression scenarios are in [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).
