# Findings and fixes — Flower cutting crew (renewed analysis, 2026-11-30 current-source trace)

Scope: only Flower cutting crew. Re-derived from current `src/` by direct symbol/caller reads; claims are `source-verified` unless marked `committed-artifact`. No live model provider, `bun test`, or full suite was run, and dispatcher success is **not runtime-probed**. 1 prior finding(s) resolved since the prior audit; 6 finding(s) remain open.

## Open findings

### F-01 — Critical — Critical — Critical — a flower cut books no per-cut hours and has no cut-rate derivation (STILL OPEN)

**Finding (source-verified).** A repository-wide search finds no `stemCutRate`, `stemCut` or cut-rate symbol (only unrelated `haircutRate` in `commercial-helpers.ts:56`). `crop-completion.ts#applyFlowerHarvestCompletion` (`:1190`) derives bunches from `biologicalYieldPerAcre × field.acres` and persists grade/bunches, but books no hours. `workerSkillFactor(state, order.operatorId)` (`:1298`) is a value multiplier (`workforce.ts`), not an hours booking. The only live hour path is the generic `HOURS_PER_ORDER_PHASE_TICK = 2` (`labor.ts`) plus `dailyLaborCycle(worker, bookedHours)` (`labor-system.ts`, called in the worker-day loop). A cut therefore completes with zero flower-specific hours derived from acreage and stem rate, so skill, fatigue and PPE cannot gate whether the cut happens.

**Fix.** Add a `flower_cut` work-order operation with a published `stemCutRate`; derive per-cut hours = `field.acres × stemsPerAcre / stemsPerHour` in `src/farmbench/engine/labor-system.ts#createLaborSystem` / `#dailyLaborCycle`; reject completion when `bookedHours <= 0`; bind `src/farmbench/engine/labor.ts#updateWorkerDay` to those hours.

**Positive regression:** A four-window cut books positive, capped hours and fatigue rises per cut. **Negative regression:** A flower cut completes with zero flower-specific booked hours; the test must fail after the fix.

### F-02 — High — High — High — no flower-cutting specialty or operation mapping (STILL OPEN)

**Finding (source-verified).** `WORKER_SPECIALTIES` (`workforce.ts:29-34`) still contains only `milker`, `stockperson`, `machine_operator`, `spray_hand`. `SPECIALTY_FOR_OPERATION` (`scheduler/index.ts:235-254`) maps no cut operation; `WORK_ORDER_OPERATIONS` (`scheduler/work-orders.ts:17-47`) has no `flower_cut`. A flower stand is harvested through the generic `harvest` operation mapped to `machine_operator`, so an unspecialized hand can bind the cut and no genuine cutter is distinguishable. `flower_cutter` in the catalog is an implement crop scope, not a worker specialty.

**Fix.** Add `flower_cutter` to `WORKER_SPECIALTIES` (`workforce.ts#WORKER_SPECIALTIES`) with a published `minSkill`; add `flower_cut` to `WORK_ORDER_OPERATIONS` (`scheduler/work-orders.ts#WORK_ORDER_OPERATIONS`); map it to `flower_cutter` in `SPECIALTY_FOR_OPERATION` (`scheduler/index.ts#SPECIALTY_FOR_OPERATION`); enforce in `operatorQualifiedForOperation` (`scheduler/index.ts`).

**Positive regression:** A `flower_cutter` worker binds a cut; a random hand is refused `UNQUALIFIED_OPERATOR`. **Negative regression:** Any worker binds a cut without the specialty; the test must fail after the fix.

### F-03 — High — High — High — owner labour settles at zero hours at Night (STILL OPEN)

**Finding (source-verified).** `labor-system.ts:835-840` resets the owner worker's `payAccruedCents` to 0 and sets `lastSettledPayCents = ownerLaborCostCents(0)`. The only live `ownerLaborCostCents` call still passes zero, even though `ownerLaborCostCents(hours)` (`labor.ts:562`) and `HOURS_PER_ORDER_PHASE_TICK`/`operatorHoursWorkedOnDay` exist. Owner cutting time is silently free at Night settlement.

**Fix.** `src/farmbench/engine/labor-system.ts:839` — pass `operatorHoursWorkedOnDay(...)` (or the new per-cut booked hours from F-01) into `ownerLaborCostCents` and post through `postLedgerEntry`.

**Positive regression:** An owner-only flower cut produces a positive owner-labour cost in the ledger and net margin. **Negative regression:** Owner cut hours produce zero cost; the test must fail after the fix.

### F-04 — High — High — High — no standing-duty or task kind for a flower cut (STILL OPEN)

**Finding (source-verified).** `setStandingDuty` (`workforce.ts:296`) accepts a `CareTask`; `TASK_KIND_SPECS` (`task-assignments.ts`) has `harvest_support` (`:121`) and `forage_cut_check` (`:96`) but no flower-cut kind. `buildObservation` therefore cannot surface a crewed cutting duty, its hours and its enabling tool as a cut-specific assignment.

**Fix.** Add `flower_cut_round` to `TASK_KIND_SPECS` (`task-assignments.ts#TASK_KIND_SPECS`) and to the duty vocabulary in `workforce.ts#setStandingDuty`; expose it through `manage_workforce action=roster` and `assign_task`.

**Positive regression:** A posted cut duty appears in observation with hours and an enabling tool. **Negative regression:** A flower-cut assignment is invisible to duty/assignment tools; the test must fail after the fix.

### F-05 — Medium — Medium — Medium — PPE and heat safety live but not flower-cut specific (STILL OPEN)

**Finding (source-verified).** `PPE_PROFILES` (`labour-compliance.ts:132-157`) now includes `applicator_respirator` but remains chemical/applicator oriented (`respirator`, `gloves`, `goggles`, `hearing`); still no `cut_gloves`. Safety is not cosmetic — `rollInjury` uses `safetyIncidentRate(...) × ppeHazardFactor(...)` (`labor-system.ts:218-220`) and `heatInjuryFactor` reads nightly `tMaxC` (`safety-system.ts:73`, called `labor-system.ts:943`); `buyPPE`/`fileLabourFiling`/`advanceLabourComplianceNight` are live. But no cut-resistant PPE or bloom-window heat gate is bound to a flower cut.

**Fix.** Add a `cut_gloves` profile to `PPE_PROFILES` (`labour-compliance.ts#PPE_PROFILES`) and require it plus `heatInjuryFactor` in the new `flower_cut` activation gate (`scheduler/index.ts`).

**Positive regression:** A cutter without `cut_gloves` in dangerous heat is refused with an actionable enabling tool. **Negative regression:** PPE/heat change nothing for a cut; the test must fail after the fix.

### F-06 — Low — Low — Low — skill is a value multiplier, not a shared hours source (STILL OPEN)

**Finding (source-verified).** `applyFlowerHarvestCompletion` (`:1298`) uses `workerSkillFactor` so fatigue/skill change bunch value, but not booked hours (see F-01). After F-01 lands, derive the cut-value factor from the same per-cut hours used by `dailyLaborCycle`.

**Fix.** `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` — source the value multiplier from the per-cut hours authority.

**Positive regression:** A fatigued crew slows the cut and lowers value through one shared hours source. **Negative regression:** Fatigue changes value but not booked hours; the test must fail after the fix.

## Resolved since the prior audit

| Prior ID / item | Prior claim | Current resolution (exact symbol) | Evidence |
|---|---|---|---|
| Work-window / cooler-capital exports | previously reported | `workWindowGateForOrder`/`workWindowOperationForOrder` (`work-windows.ts`), `FLOWER_COOLER_CAPITAL_CENTS` (`infrastructure-assets.ts`); these do not close the per-cut hours, specialty, owner-labour or standing-duty gaps | source-verified |

## Finding inventory

| ID | Severity | Status |
|---|---|---|
| F-01 | Critical | OPEN — Critical — Critical — a flower cut books no per-cut hours and has no cut-rate derivation ( |
| F-02 | High | OPEN — High — High — no flower-cutting specialty or operation mapping (STILL OPEN) |
| F-03 | High | OPEN — High — High — owner labour settles at zero hours at Night (STILL OPEN) |
| F-04 | High | OPEN — High — High — no standing-duty or task kind for a flower cut (STILL OPEN) |
| F-05 | Medium | OPEN — Medium — Medium — PPE and heat safety live but not flower-cut specific (STILL OPEN) |
| F-06 | Low | OPEN — Low — Low — skill is a value multiplier, not a shared hours source (STILL OPEN) |

Verdict: **Partially functional**. Technical support is source-verified; economic viability is not runtime-established because no fixed-seed dispatcher run was authorized.

