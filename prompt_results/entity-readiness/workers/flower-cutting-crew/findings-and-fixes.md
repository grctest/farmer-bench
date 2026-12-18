# Findings and fixes — `flower_cutting_crew`

Severity: **Critical** (core-loop blocker / dead advertised capability at the centre of the loop), **High** (advertised capability dead, materially misleading, economically exploitable or major compliance gap), **Medium** (partial mechanic / hidden state / material agent friction), **Low** (localized schema/document/helper drift). Every finding is **source-verified**; no runtime probe was performed.

---

## FLC-01 — Live flower harvest books `harvest`/`machine_operator`; the cutter mapping is unreachable (Critical)

- **Evidence:** `createHarvestWorkOrder` hard-codes `createOperationWorkOrder(state, 'harvest', ...)` for both whole-field (`src/farmbench/tools/registry-work-order-harvest.ts:571-576`) and zoned (`:933`) flower harvests. `operatorQualifiedForOperation` requires `SPECIALTY_FOR_OPERATION.harvest = 'machine_operator'` (`src/farmbench/engine/scheduler/index.ts:255,327-355`), while the published `SPECIALTY_FOR_OPERATION.cut_flowers = 'flower_cutter'` (`:265`) has no work-order creator anywhere in `src`. A hand with seam specialty `flower_cutter` fails the `harvest` specialty check (`:341-345`); a `machine_operator` is admitted to the live flower cut. The machine-side `machineCapabilityVerdict` flower-scope gate (`scheduler/machine-capability.ts:861-899`) does not repair the operator-side mismatch. `get_observation.readiness.crew[].qualifiedOperations` (`observe-views.ts:4744-4746`) advertises `cut_flowers` as qualified — an operation no live tool books (materially misleading).
- **Exact fix:**
  1. In `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder` and `#createZonedHarvestWorkOrder`, select `operation = isFlowerCropId(stand.cropId) ? 'cut_flowers' : 'harvest'` when calling `createOperationWorkOrder` (whole-field `:573`, zoned `:933`), so the `cut_flowers → flower_cutter` mapping in `src/farmbench/engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION` becomes reachable.
  2. Keep `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation` unchanged so a `flower_cutter` is required and a plain `machine_operator` is refused for `cut_flowers`; update the `harvest_field` description in `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries:651-653` to name the flower-cut specialty requirement.
  3. Ensure the Night `dailyLaborCycle` flower-hours branch (`src/farmbench/engine/labor-system.ts:599-608`, keyed on `order.effectData?.kind === 'harvest_crop'`) also matches the new `cut_flowers` operation so the binding and the hours charge agree.
- **Positive regression:** a hired hand with `flower_cutter` specialty and skill ≥ 0.6 binds a flower `harvest_field` order and the cut posts hours; observation lists `cut_flowers` as qualified *and* the live order carries that operation.
- **Negative regression:** a `machine_operator` without `flower_cutter` is refused with a specialty code and `enablingTool: manage_workforce specialty`; non-flower `harvest` work orders remain on `machine_operator` and unchanged.

## FLC-02 — Per-cut posting checks no cutter specialty, skill or availability; skill never reaches bunch value (High)

- **Evidence:** `postFlowerCutLabour` (`src/farmbench/engine/labor.ts:253-361`) gates only on `worker.employed`, `flowerCutPPEStocked`, hours > 0 and `withinOperatorDailyShiftCap` (`:280-318`). It never calls `workerAvailable` (injury/illness/fatigue ≥ 90/time off), never reads `workerSeams.specialty`, and never uses `workerSkillFactor`. The whole-field and zoned callers pass `workerId: order.operatorId ?? ''` (`crop-completion.ts:1502`, `crop-zone-commit.ts:714`) — whichever operator the `harvest` order bound. Bunch value uses `crop.base_price.amount_cents * quality.valueFactor * bookedHoursFactor` (`crop-completion.ts:1585-1590`); `workerSkillFactor` is only applied to grain harvest (`crop-completion-harvest.ts:1379`), not flowers. A no-show/unqualified hand can therefore earn a cut posting, and hiring a more skilled cutter cannot improve the realised bunch price.
- **Exact fix:**
  1. In `src/farmbench/engine/labor.ts#postFlowerCutLabour`, before booking hours: resolve the worker's seam specialty (via `state.workerSeams`) and refuse unless it equals `FLOWER_CUT_SPECIALTY.id` and `worker.skill >= FLOWER_CUT_SPECIALTY.minSkill`, returning a coded result (`SPECIALTY_REQUIRED`, `SKILL_TOO_LOW`) with `enablingTool: 'manage_workforce'` / `'train_worker'`.
  2. Call `workerAvailable(worker, hours)` (from `src/farmbench/engine/labor.ts#workerAvailable`) before the daily-cap check and return `OPERATOR_EXHAUSTED`/`WORKER_UNAVAILABLE` with `enablingTool: 'hire_worker'` on failure.
  3. Apply `workerSkillFactor(state, worker.id)` to the flower bunch value in `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` `valueCentsPerUnit` (`:1585-1590`) and in `src/farmbench/engine/crop-zone-commit.ts#settleZoneFlowerCutLabour`, so a skilled cutter raises realised grade/value rather than only appearing in observation.
- **Positive regression:** a rested, 0.6+ `flower_cutter` posts the cut and its skill measurably raises `valueCentsPerUnit`; non-cutter or fatigued hand is refused.
- **Negative regression:** grain harvest and owner-cash-fallback paths (no worker) remain unchanged; paying wages/once-key dedupe unaffected.

## FLC-03 — No heat/injury roll at the synchronous cut posting (High)

- **Evidence:** `postFlowerCutLabour` and `applyFlowerHarvestCompletion` call no safety helpers. `heatInjuryFactor` / `safetyIncidentRate` are used only in the Night injury hook (`src/farmbench/engine/labor-system.ts:285-296,816-837`) against `nightWeather.tMaxC`, not the cut day's heat, and not gated on the specific cut. A dangerous-heat cut shift produces no immediate consequence; a fatigued cutter's safety risk is only a Night aggregate over the day's booked hours.
- **Exact fix:** in `src/farmbench/engine/labor.ts#postFlowerCutLabour`, after the hours are accepted, compute a cut-specific hazard from `src/farmbench/engine/safety-system.ts#heatInjuryFactor` (using persisted weather for the cut day, e.g. `weatherForStateRead`) and `#safetyIncidentRate` with `worker.fatigue` and `ppeStatus(state).factor`; on a rolled incident, stamp a `WorkerInjuryState` onto the posting state and emit a `NOTICE-...` with `enablingTool: 'buy_ppe' | 'rest_worker'`, reusing the Night roll authority rather than a second independent rate. Ensure the result carries the mutated worker state back through `crop-completion.ts#applyFlowerHarvestCompletion`.
- **Positive regression:** a hot-day cut by a fatigued, glove-less cutter can incur a real injury/fatigue consequence observable at completion.
- **Negative regression:** a cool-day cut by a rested, PPE-stocked cutter rolls no incident; the Night aggregate injury rate is unchanged for non-flower days.

## FLC-04 — `flower_cut` absent from `TASK_KINDS`/`CARE_TASKS`; its specialty gates are dead (Medium)

- **Evidence:** `TASK_KIND_SPECS.flower_cut` exists (`src/farmbench/engine/task-assignments.ts:158-163`) and `SPECIALTY_TASK_REQUIREMENTS.flower_cut = 'flower_cutter'` (`:447-459`) and `SPECIALTY_FOR_CARE_TASK.flower_cut`/`SKILL_REQUIRED_FOR_CARE_TASK.flower_cut` exist (`workforce.ts:103-133`), but `TASK_KINDS` (`src/farmbench/engine/state/foundation-seams.ts:79-96`) and `CARE_TASKS` (`src/farmbench/engine/care.ts:18-35`) omit `flower_cut`. Therefore `assign_task` (`isTaskKind`, `task-assignments.ts:344-347`) and `setStandingDuty` (`isCareTask`, `care.ts:169-171`) refuse it; no agent can assign or roster a flower-cut chore, and the specialty gates are unreachable.
- **Exact fix:** add `'flower_cut'` to `src/farmbench/engine/state/foundation-seams.ts#TASK_KINDS` (and to `src/farmbench/engine/care.ts#CARE_TASKS` **only if** a herd-scoped care ledger is intended — otherwise keep it task-only and delete the dead `SPECIALTY_FOR_CARE_TASK.flower_cut`/`SKILL_REQUIRED_FOR_CARE_TASK.flower_cut` entries from `workforce.ts`). Then expose it through `assign_task` with the `flower_cutter` specialty gate, and update the `manage_workforce`/`assign_task` descriptions.
- **Positive regression:** `assign_task{kind:'flower_cut', workerId}` books a flower cut to a qualified cutter and charges hours once.
- **Negative regression:** a non-cutter is refused `SPECIALTY_REQUIRED`; unrelated chore kinds and standing duties are unaffected.

## FLC-05 — Per-cut hours saturate at 24 h on one worker and ignore crew size (Medium)

- **Evidence:** `flowerCutBookedHours` (`src/farmbench/engine/labor.ts:26-39`) and `flowerCutHoursForAcres` (`:201-205`) clamp to `min(24, ...)`; `dailyLaborCycle` charges them to a single operator (`labor-system.ts:609-613`), and the published `HAND_HARVEST_LABOUR` cut-flower profile is 4 crew / 12 h/ac (`scheduler.md:49`). A large field's cut labour therefore truncates at 24 h on one hand regardless of crew size, with no split hint — the clamp appears silently in the posting data.
- **Exact fix:** in `src/farmbench/engine/labor.ts#flowerCutHoursForAcres` and `#flowerCutBookedHours`, stop truncating at 24 for the *booking*: return the true hours, and expose a bounded `splitAcrossCrew` count derived from `HAND_HARVEST_LABOUR['cut_flowers'].crewSize` and the 24 h physical-day cap. In `src/farmbench/engine/labor-system.ts#dailyLaborCycle`, distribute the cut hours across the bound crew (or split the work order) up to `FLOWER_CUT_HOURS_PER_ACRE * acres`, and surface `excessHoursIgnored` to observation.
- **Positive regression:** a 5-acre cut reports the full hours and a crew-split hint; per-worker daily caps still hold.
- **Negative regression:** a 1-acre cut reports exact hours with no split; the 24 h physical-day clamp on any single worker's seam is retained.

## FLC-06 — `manage_workforce` under-advertises `flower_cutter`; observation reports an unreachable `cut_flowers` qualification (Low)

- **Evidence:** the `manage_workforce` description (`src/farmbench/tools/registry/workforce.ts:41-42`) names `spray_hand` and `machine_operator` but not `flower_cutter`, though `setWorkerSpecialty` accepts it. `get_observation.readiness.crew[].qualifiedOperations` (`observe-views.ts:4744-4746`) lists `cut_flowers` for a cutter — an operation no tool books (see FLC-01), so an agent can be misled into believing it can staff a cut with that qualification.
- **Exact fix:** name `flower_cutter` in `src/farmbench/tools/registry/workforce.ts#workforceToolEntries` description; in `src/farmbench/engine/observe-views.ts#buildCrewReadiness`, derive `qualifiedOperations` from the operations actually creatable by the current tool surface (or remove `cut_flowers` until FLC-01 lands), and add a `flowerCutQualified` boolean plus enabling hint on the crew row.
- **Positive regression:** an agent reading crew status can choose a cutter and a tool that actually books the cut.
- **Negative regression:** other specialties' `qualifiedOperations` readouts are unchanged.

---

## Resolved since prior audit (do not re-report as open)

These were open or framed differently in the prior/historical report or the matching audit; current source shows them addressed:

- **FLC-A1 / FCC-01 qualification seam partially built:** `WORKER_SPECIALTIES.flower_cutter` (`workforce.ts:44`), `SPECIALTY_FOR_OPERATION.cut_flowers='flower_cutter'` (`scheduler/index.ts:265`) and the `cut_flowers` implement scope (`equipment.json:766-767`) now exist. The *reachability* defect that remains is tracked as FLC-01, not re-reported as "no specialty exists".
- **FCC-03 refusal blocks completion:** `applyFlowerHarvestCompletion` now refuses and emits a coded notice without minting a lot when the posting fails and no owner fallback applies (`crop-completion.ts:1505-1541`).
- **NEW-01 field-scoped posting key:** `postFlowerCutLabour` accepts a `scope`, and callers pass `field.id` / `field:zone` (`crop-completion.ts:1503`, `crop-zone-commit.ts:715`).
- **FCC-09 posting-seam invariant:** `assertExtendedSubSeams` validates `flowerCutLabour.postings` entry-by-entry (`invariants-extra.ts:3248-3277`), so the seam is no longer invariant-free. (The prompt's "remaining caveat" listed this as open; current source resolves it.)
- **Per-cut hours are live, not notice-only:** `dailyLaborCycle` books `flowerCutBookedHours` for flower `harvest_crop` orders (`labor-system.ts:595-613`) and `postFlowerCutLabour` books hours through `updateWorkerDay` (`labor.ts:319-329`). The prior "hours only as a notice" framing is obsolete.
- **Owner labour is costed:** the no-worker path posts a state-derived `cutLabourCents` debit to `labor`/credit to `cash` (`crop-completion.ts:1645-1705`); the cut is not free. (`ownerLaborCostCents` itself still returns 0 by design.)
- **Misspelled hiring path:** no current `lat.md/` doc cites `src/farmbench/engine/labor-management.ts`; the live authority is `labour-management.ts` only. There is no current documentation-drift finding to report on this point.

## Not re-reported as findings (advertised-but-advisory, out of scope or correct)

- PPE/filings/safety Night paths are live and consequential (`ppeHazardFactor`, `safetyIncidentRate`, `fileLabourFiling`, `payrollPenaltyNight`) — not cosmetic; the gap is the *synchronous cut* roll (FLC-03).
- `postFlowerCutLabour` refusing an unavailable hand is a real blocker; the gap is that it currently does *not* check availability (FLC-02), not that refusals are non-actionable.
- Generic reference profitability / seed-1 results are explicitly not used as evidence for crew economics.
