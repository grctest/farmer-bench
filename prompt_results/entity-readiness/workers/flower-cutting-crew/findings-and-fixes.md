# Flower cutting crew — findings and fixes



Ranked by severity. Each finding has an exact file/symbol fix and positive/negative regression scenarios.



### F-01 — Critical — A flower cut books no per-cut hours and has no cut-rate derivation

No `stemCutRate`/cut-rate symbol exists anywhere in `src/farmbench` (repository-wide search returned none). `applyFlowerHarvestCompletion` (`crop-completion.ts:1250-1427`) derives bunches from `biologicalYieldPerAcre × field.acres` and persists grade/bunches but never charges hours; the only live hour path is the generic `HOURS_PER_ORDER_PHASE_TICK=2` in `labor-system.ts:746` plus `dailyLaborCycle(worker, bookedHours)` at `:880-898`. A cut can therefore complete with zero flower-specific hours, so skill/fatigue/PPE do not govern whether the cut happens.

**Fix:** Add a `flower_cut` work-order operation with `stemCutRate` and per-cut hours = `acres × stemsPerAcre / stemsPerHour`; bind those hours into `dailyLaborCycle` in `labor-system.ts#createLaborSystem` and refuse completion when bookedHours is 0.

**Positive regression:** A four-window cut books positive, capped hours and fatigue rises per cut.

**Negative regression:** A flower cut completes with zero booked hours; the test must fail after the fix.

### F-02 — High — No flower-cutting specialty or operation mapping

`WORKER_SPECIALTIES` contains only `milker`, `stockperson`, `machine_operator`, `spray_hand` (`workforce.ts:29-34`); `SPECIALTY_FOR_OPERATION` maps no flower-cut operation (`scheduler/index.ts:234-254`) and `WORK_ORDER_OPERATIONS` has no flower-cut value (`scheduler/work-orders.ts:16-45`). `operatorQualifiedForOperation` therefore grades a cut as an unmapped field operation, so an unspecialized hand can bind it while a genuine cutter cannot be distinguished.

**Fix:** Add `flower_cutter` to `WORKER_SPECIALTIES` with a published `minSkill`; add `flower_cut` to `WORK_ORDER_OPERATIONS` and map it to `flower_cutter` in `SPECIALTY_FOR_OPERATION`.

**Positive regression:** A worker with `flower_cutter` binds a cut; a random hand is refused `UNQUALIFIED_OPERATOR`.

**Negative regression:** Any worker binds a cut without a specialty; the test must fail after the fix.

### F-03 — High — Owner labour is posted at zero hours at Night

`labor-system.ts:835-840` resets the owner worker's `payAccruedCents` to 0 and sets `lastSettledPayCents = ownerLaborCostCents(0)`. The only live call to `ownerLaborCostCents` passes zero, so owner cutting time is silently free at the Night settlement even though `ownerLaborCostCents(hours)` exists (`labor.ts:414`) and `HOURS_PER_ORDER_PHASE_TICK`/`operatorHoursWorkedOnDay` are available at `:746,883-889`.

**Fix:** Pass `operatorHoursWorkedOnDay(...)` (or the new per-cut booked hours) into `ownerLaborCostCents` at `labor-system.ts:839` and post the result through `postLedgerEntry`.

**Positive regression:** An owner-only flower cut produces a positive owner-labour cost in the ledger and net margin.

**Negative regression:** Owner cut hours produce zero cost; the test must fail after the fix.

### F-04 — High — No standing-duty or task kind for a flower cut

`setStandingDuty` accepts only a `CareTask` (`workforce.ts:296-320`), and `TASK_KIND_SPECS` has `forage_cut_check` and generic `harvest_support` but no flower-cut kind (`task-assignments.ts:55-130`). `buildObservation` therefore cannot surface a crewed cutting duty or its next enabling tool as a cut-specific assignment.

**Fix:** Add `flower_cut_round` to the duty/task-kind catalogs and expose it through `manage_workforce action=roster` and `assign_task`.

**Positive regression:** A posted cut duty appears in observation with hours and an enabling tool.

**Negative regression:** A flower cut assignment is invisible to the duty/assignment tools; the test must fail after the fix.

### F-05 — Medium — PPE and heat safety are live but not flower-cut specific

`PPE_PROFILES` (`labour-compliance.ts:132-152`) are chemical/applicator oriented; `rollInjury` does use `safetyIncidentRate(...) × heatFactor` and `ppeHazardFactor(state)` (`labor-system.ts:218-220,360`) and `heatInjuryFactor` reads the nightly `tMaxC` (`:938`), so safety is not cosmetic. However no cut-resistant PPE profile or bloom-window heat gate is bound to a flower cut, and `buyPPE`/`fileLabourFiling` are generic handlers (`registry/compliance.ts:811,842`).

**Fix:** Add a `cut_gloves` PPE profile to `PPE_PROFILES` and require it plus `heatInjuryFactor` in the new `flower_cut` activation gate.

**Positive regression:** A cutter without `cut_gloves` in dangerous heat is refused with an actionable enabling tool.

**Negative regression:** PPE and heat change nothing for a cut; the test must fail after the fix.

### F-06 — Low — Flower cut completion uses generic observation bandwidth rather than crew hours

`applyFlowerHarvestCompletion` consumes `workerSkillFactor(state, order.operatorId)` (`crop-completion.ts:1358-1365`) so fatigue/skill change bunch value, but `workerSkillFactor` is a value multiplier (`workforce.ts:1114-1132`), not a booking of hours. The cut therefore has a quality consequence without an hours consequence.

**Fix:** After F-01 lands, derive `workerSkillFactor` for cut value from the same per-cut hours used by `dailyLaborCycle`.

**Positive regression:** A fatigued crew slows the cut and lowers value through one shared hours source.

**Negative regression:** Fatigue changes value but not booked hours; the test must fail after the fix.