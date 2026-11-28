# Flower cutting crew — findings and fixes

Ranked by severity; every finding has an exact file/symbol fix and positive/negative regression scenarios. Status re-derived from current source. The prompt's stated expectation (no flower-cutting specialty, no per-cut crew booking) is confirmed.

### F-01 — Critical — A flower cut books no per-cut hours and has no cut-rate derivation (STILL OPEN)

Repository-wide search finds no `stemCutRate` or cut-rate symbol. `crop-completion.ts#applyFlowerHarvestCompletion:1250-1429` derives bunches from `biologicalYieldPerAcre × field.acres` (`:1339-1347`) and persists grade/bunches, but books no hours. `workerSkillFactor(state, order.operatorId)` (`:1363`) is a value multiplier (`workforce.ts:1114`), not an hours booking. The only live hour path is the generic `HOURS_PER_ORDER_PHASE_TICK=2` (`labor.ts:295`, used at `labor-system.ts:746`) plus `dailyLaborCycle(worker, bookedHours)` (`:134-158`, called `:882-893`). A cut therefore completes without any flower-specific hours derived from acreage and stem rate, so skill/fatigue/PPE cannot gate whether the cut happens.

**Fix:** Add a `flower_cut` work-order operation with a published `stemCutRate`; derive per-cut hours = `field.acres × stemsPerAcre / stemsPerHour` in `src/farmbench/engine/labor-system.ts#createLaborSystem` / `#dailyLaborCycle`, reject completion when `bookedHours <= 0`, and bind `src/farmbench/engine/labor.ts#updateWorkerDay` to those hours.

**Positive regression:** A four-window cut books positive, capped hours and fatigue rises per cut.

**Negative regression:** A flower cut completes with zero flower-specific booked hours; the test must fail after the fix.

### F-02 — High — No flower-cutting specialty or operation mapping (STILL OPEN)

`WORKER_SPECIALTIES` at `workforce.ts:29-34` contains only `milker`, `stockperson`, `machine_operator`, `spray_hand`. `SPECIALTY_FOR_OPERATION` (`scheduler/index.ts:234-254`) maps no cut operation, and `WORK_ORDER_OPERATIONS` (`scheduler/work-orders.ts:16-45`) has no `flower_cut`. A flower stand is harvested through the generic `harvest` operation mapped to `machine_operator` (`scheduler/index.ts:241`), so an unspecialized hand can bind the cut and no genuine cutter can be distinguished. `flower_cutter` in `catalog/data/equipment.json:741` is an implement crop scope, not a worker specialty.

**Fix:** Add `flower_cutter` to `WORKER_SPECIALTIES` (`workforce.ts#WORKER_SPECIALTIES`) with a published `minSkill`; add `flower_cut` to `WORK_ORDER_OPERATIONS` (`scheduler/work-orders.ts`) and map it to `flower_cutter` in `SPECIALTY_FOR_OPERATION` (`scheduler/index.ts`); enforce in `operatorQualifiedForOperation` (`scheduler/index.ts:270`).

**Positive regression:** A `flower_cutter` worker binds a cut; a random hand is refused `UNQUALIFIED_OPERATOR`.

**Negative regression:** Any worker binds a cut without the specialty; the test must fail after the fix.

### F-03 — High — Owner labour settles at zero hours at Night (STILL OPEN)

`labor-system.ts:835-840` resets the owner worker's `payAccruedCents` to 0 and sets `lastSettledPayCents = ownerLaborCostCents(0)`. The only live `ownerLaborCostCents` call passes zero, even though `ownerLaborCostCents(hours)` (`labor.ts:414`) and `HOURS_PER_ORDER_PHASE_TICK` / `operatorHoursWorkedOnDay` (`:295`, `:883-889`) exist. Owner cutting time is silently free at Night settlement.

**Fix:** `src/farmbench/engine/labor-system.ts:839` — pass `operatorHoursWorkedOnDay(...)` (or the new per-cut booked hours) into `ownerLaborCostCents` and post through `postLedgerEntry`.

**Positive regression:** An owner-only flower cut produces a positive owner-labour cost in the ledger and net margin.

**Negative regression:** Owner cut hours produce zero cost; the test must fail after the fix.

### F-04 — High — No standing-duty or task kind for a flower cut (STILL OPEN)

`setStandingDuty` (`workforce.ts:296`) accepts a `CareTask`; `TASK_KIND_SPECS` (`task-assignments.ts:55-130`) has `harvest_support` (`:121`) and `forage_cut_check` but no flower-cut kind. `buildObservation` therefore cannot surface a crewed cutting duty, its hours and its enabling tool as a cut-specific assignment.

**Fix:** Add `flower_cut_round` to `TASK_KIND_SPECS` (`task-assignments.ts`) and to the duty vocabulary in `workforce.ts#setStandingDuty`; expose it through `manage_workforce action=roster` and `assign_task`.

**Positive regression:** A posted cut duty appears in observation with hours and an enabling tool.

**Negative regression:** A flower-cut assignment is invisible to duty/assignment tools; the test must fail after the fix.

### F-05 — Medium — PPE and heat safety live but not flower-cut specific (STILL OPEN)

`PPE_PROFILES` (`labour-compliance.ts:132-152`) are chemical/applicator oriented (`respirator`, `gloves` chemical, `goggles`, `hearing`); no `cut_gloves`. Safety is not cosmetic — `rollInjury` uses `safetyIncidentRate(...) × ppeHazardFactor(state)` (`labor-system.ts:218-220,335-360`) and `heatInjuryFactor` reads nightly `tMaxC` (`safety-system.ts:73`), and `buyPPE`/`fileLabourFiling`/`advanceLabourComplianceNight` are live (`labour-compliance.ts:441,234,342`). But no cut-resistant PPE or bloom-window heat gate is bound to a flower cut.

**Fix:** Add a `cut_gloves` profile to `PPE_PROFILES` (`labour-compliance.ts`) and require it plus `heatInjuryFactor` in the new `flower_cut` activation gate (`scheduler/index.ts`).

**Positive regression:** A cutter without `cut_gloves` in dangerous heat is refused with an actionable enabling tool.

**Negative regression:** PPE/heat change nothing for a cut; the test must fail after the fix.

### F-06 — Low — Skill is a value multiplier, not a shared hours source (STILL OPEN)

`applyFlowerHarvestCompletion:1358-1365` uses `workerSkillFactor` so fatigue/skill change bunch value, but not booked hours (see F-01). After F-01 lands, derive the cut-value factor from the same per-cut hours used by `dailyLaborCycle`.

**Fix:** `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion:1363` — source the value multiplier from the per-cut hours authority.

**Positive regression:** A fatigued crew slows the cut and lowers value through one shared hours source.

**Negative regression:** Fatigue changes value but not booked hours; the test must fail after the fix.

## Resolved / not repeated from the stale audit

- **Flower crop lifecycle is implemented** — `flower-contract.ts`, `crop-completion.ts#applyFlowerHarvestCompletion:1250-1429`, catalog `cutting` plans; persists cut counters, grade and bunches. [source-verified]
- **Generic labor/fatigue/PPE/filing/no-show/reliability/delegation systems are live** — see stage evidence matrices; the gap is cut-specific binding, not absent systems. [source-verified]
- **Hiring authority path** — `engine/labour-management.ts` (British spelling) is correct; the misspelled `labor-management.ts` citation is not used here. [source-verified]
