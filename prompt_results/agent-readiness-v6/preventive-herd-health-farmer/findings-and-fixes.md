# Findings and fixes - preventive herd health

Fixed setup: seed `42`, ruleset `realism_v1`, opening scenario "standard diversified farm", horizon 365 days. Runtime **not re-probed**; all findings are **source-verified** unless labeled.

**Counts: Critical 0, High 1, Medium 6, Low 6.**

PHH-8 and PHH-11 are preserved from the prior run and re-verified.

---

## PHH-12 (High) - Provider schemas omit the handler arguments of the herd-health and herd-work tools

- Evidence class: source-verified.
- Where: `src/farmbench/tools/registry/herd-work.ts:88-245` (`manage_herd_work` reads `kind` at `132` and `day` at `137`), `src/farmbench/tools/registry/animal-care.ts:344-351` (`husbandry_task` reads `task`/`type`, `pathogen`, `method`, `product`), built by `src/farmbench/tools/registry.ts#mutationToolArgKeys` (`347-368`) from `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` (`303-331`).
- Why: the generated provider schema keeps only argument words named in the tool description. `manage_herd_work`'s description never says "kind" or "day", so a schema-conforming caller cannot choose a trim/weigh/drench session or its day (`kind` -> `VALIDATION_ERROR`). `husbandry_task`'s description lists the duties as verbs but never the word "task", so `task`/`type` are dropped and the action cannot name what it performs. The dispatch-only `validationInputSchema` still accepts them, so the run depends on the caller ignoring the published schema.
- Fix: give both tools a hand-written typed `inputSchema` (or a `HANDLER_ARG_KEY_MAPS` entry plus description text that names `kind`, `day`, `task`/`type`, `pathogen`, `method`, `product`).
- Positive regression: `exportToolSchemas()` declares those keys and `manage_herd_work action=schedule kind=weigh day=<today>` books a session.
- Negative regression: an unknown `kind` is still refused with `VALIDATION_ERROR` and no session is booked.

## PHH-13 (Medium) - Three of four diagnostic results have no consumer, and pregnancy has two priced authorities

- Evidence class: source-verified.
- Where: result write `src/farmbench/engine/herd-health-programme.ts:270-281`; no reader outside `get_herd_health_status`; SCC branch `290-315` is the exception; FEC consumer `src/farmbench/tools/registry/herd-work.ts#derivedFec` (`53-75`); the other pregnancy path is `registry-livestock-husbandry.ts#pregnancyCheckLivestock` (`681-...`).
- Why: `preg_check`, `lameness_score` (and `fec` except as a drench precheck) store a uniform random number that no production, treatment, sale or breeding decision reads; `preg_check` (1,800c) also duplicates the husbandry pregnancy check (1,500c) which actually writes bred status. An agent buying diagnostics believes it is buying information that changes a decision.
- Fix: consume the results - preg_check should feed breeding/rebreeding state (or delegate to the husbandry check), lameness_score should feed the cull class/foot-trim need, FEC should feed parasite load - or remove the unconsumed kinds from `HEALTH_TASKS` and stop charging for them.
- Positive regression: a high lameness score raises the cull discount and a low FEC lowers parasite load.
- Negative regression: SCC still triggers mastitis treatment and the other tasks still charge once.

## PHH-14 (Medium) - A duplicate vaccination is silently skipped but still charged and reported effective

- Evidence class: source-verified.
- Where: `src/farmbench/engine/livestock-disease.ts#vaccinateHerd` (`361-389`, min-interval early return `369-376`); charges `herd-health-programme.ts:364-380` and `animal-care.ts:544-580`.
- Why: a same-pathogen dose inside `VACCINATION_MIN_INTERVAL_DAYS` returns the herd unchanged; neither route checks that, so it still posts the fee, stamps care, and the programme reports `vaccineEffective` from the cold-chain roll rather than from whether a record was written. The agent pays for nothing and is told it worked.
- Fix: have `vaccinateHerd` return a status (`{herd, applied}`) and have both routes refuse with a specific code (or skip the charge) when `applied` is false.
- Positive regression: a second dose within the interval returns `VACCINATION_NOT_DUE`, posts no fee, and the vaccination record count is unchanged.
- Negative regression: a dose after the interval still writes one record and charges once.

## PHH-15 (Medium) - The husbandry vaccination route stores full efficacy and draws on a different stream than the programme route

- Evidence class: source-verified.
- Where: `src/farmbench/tools/registry/animal-care.ts:596-637` versus `herd-health-programme.ts:333-355`.
- Why: the husbandry route gates the dose on the cold-chain roll but calls `vaccinateHerd(candidate, pathogen, clock)` with the default `efficacy = 1` (`livestock-disease.ts:365`), so a degraded chain produces a dose recorded as fully potent whenever it happens to pass. The two routes also draw on `livestock`/`vaccine:<herd>:<year>` versus `health.treatment`/`vaccine:<herd>:<kind>`, so the same day's outcome differs by route.
- Fix: pass `efficacy` in the husbandry call and share one RNG stream/coordinate for vaccination across routes.
- Positive regression: with efficacy 0.5, a passing dose is stored with efficacy 0.5.
- Negative regression: a fully potent chain stores efficacy 1 on both routes.

## PHH-16 (Medium) - Cold-chain damage is permanent; no restock or reset exists

- Evidence class: source-verified.
- Where: `src/farmbench/engine/herd-work.ts#checkVaccineFridge` (`590-612`), `src/farmbench/engine/vaccine-efficacy.ts#vaccineEfficacy` (`6-9`).
- Why: excursions only ever accumulate (`fridgeExcursions + (excursion ? 1 : 0)`), efficacy is `1 - excursions*0.1` floored at 0, and no tool or Night pass resets the count or replaces the vaccine inventory. After ten excursion nights (e.g. a long outage) vaccination is permanently impossible for the rest of the run.
- Fix: add a paid vaccine restock action (or a yearly expiry) that resets the excursion penalty, and decay the penalty gradually after the fridge is back in band for a period.
- Positive regression: after a restock, efficacy returns to 1 and vaccination succeeds again.
- Negative regression: an unpowered fridge still warms and lowers efficacy.

## PHH-17 (Medium) - Rescheduling a completed task resets its interval gate

- Evidence class: source-verified.
- Where: `src/farmbench/engine/herd-health-programme.ts#scheduleHealthProgramme` (`126-140`).
- Why: the replacement record always gets `status: 'scheduled'` and `dueDay = clock.day`, preserving only `lastDone*`/`result`. `taskIsDue` ignores `lastDone` for a non-complete record, so the task is immediately due again: the published interval ("the interval governs repeats") can be bypassed by rescheduling, paying for early diagnostics.
- Fix: when the existing record is complete and inside its interval, keep `status: 'complete'` (or set the new due day to `lastDone + interval`) instead of making it due today.
- Positive regression: rescheduling a task completed yesterday keeps it not-due for its interval.
- Negative regression: scheduling a brand-new task is due immediately.

## PHH-18 (Medium) - `get_herd_health_status.coveragePct` is farm-wide, not the herd's

- Evidence class: source-verified.
- Where: `src/farmbench/tools/registry/herd-health.ts:146-162` (`coveragePct: healthProgrammeCoverage(state)`), versus `livestock-disease.ts#programmeCoveragePct` (`167-180`).
- Why: the readout is keyed per herd but reports the farm-wide share, so with several herds the agent cannot see the queried herd's coverage and may believe a neglected herd is well covered (or vice versa). The per-herd figure that actually prices infection risk is not shown.
- Fix: return `coveragePct: programmeCoveragePct(herd, state.clock)` and, separately, `farmCoveragePct: healthProgrammeCoverage(state)`.
- Positive regression: a farm with one covered and one uncovered herd reports different `coveragePct` for each herd.
- Negative regression: a single-herd farm reports the same number as before.

## PHH-8 (Low, prior) - A powered farm with no herd-work seam reports a perfect cold chain

- Evidence class: source-verified.
- Where: `src/farmbench/engine/vaccine-efficacy.ts:6-9` (`excursions ?? 0`), `herd-work.ts:105-116,614-628`.
- Why: with no seam, efficacy is 1 and the fridge is reported at target; materialization happens only once power is lost. A never-mustered farm therefore has a perfect cold chain without any fridge state. The Night pass does warm it during an outage, so the gap is only the pre-outage display.
- Fix: materialize the fridge seam at run start (or on first vaccination) so the cold chain is real state from the beginning.
- Positive regression: a first vaccination creates the fridge record before any outage.
- Negative regression: an outage still warms the fridge by 4 C per night.

## PHH-11 (Low, prior) - The alternate vet route does not stamp care

- Evidence class: source-verified.
- Where: `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock` (`22-99`).
- Why: the paid vet visit clears disease and adds health but calls no `recordCareTask`, so care status/neglect can still report overdue care after a vet treated the herd.
- Fix: call `recordCareTask(state, herdId, 'vet', clock)` before returning.
- Positive regression: a vet visit clears the overdue vet-care alert.
- Negative regression: the fee, disease clear and +10 health are unchanged.

## PHH-19 (Low) - The `allowEarly` diagnostic option is unreachable

- Evidence class: source-verified.
- Where: `herd-health-programme.ts:246`, `herd-health.ts:104`; `allowEarly` appears in no `TOOL_ARG_KEYS_BY_NAME`, `COMMON_TOOL_ARG_KEYS` or audited map.
- Why: the closed dispatch schema rejects an undeclared argument, so early diagnostics can never be requested; the engine option has no live caller.
- Fix: remove the option, or declare `allowEarly` and document that it still charges.
- Positive regression: if declared, `allowEarly: true` runs a not-yet-due task once and charges it.
- Negative regression: without the flag the task is still refused with `TASK_NOT_DUE`.

## PHH-20 (Low) - `TASK_NOT_DUE` misreports the next due day across year boundaries

- Evidence class: source-verified.
- Where: `herd-health-programme.ts:244-258`.
- Why: `Math.min(365, (lastOrdinal + interval) % 365) || 365` collapses the year into a day-of-year and maps a remainder of 0 to 365, so the hint can be wrong by a year at the boundary.
- Fix: return `nextDueYearIndex` and `nextDueDay` split from the absolute ordinal.
- Positive regression: a task last done on day 350 with a 30-day interval reports day 15 of the next year.
- Negative regression: a mid-year task reports the same day as today.

## PHH-21 (Low) - Per-herd coverage keeps its own interval table

- Evidence class: source-verified.
- Where: `livestock-disease.ts:158-164` versus `herd-health-programme.ts:24-56`.
- Why: the same intervals are duplicated; a change to `HEALTH_TASKS` would leave the per-herd coverage pricing the old schedule while due alerts use the new one.
- Fix: read `HEALTH_TASKS[kind].intervalDays` from the programme module.
- Positive regression: changing one interval moves both the due alert and per-herd coverage.
- Negative regression: today's numbers are unchanged.

## PHH-22 (Low) - Every overdue task points at the diagnostic tool

- Evidence class: source-verified.
- Where: `herd-health-programme.ts#herdHealthAlerts` (`469-485`).
- Why: the alert's enabling tool is always `run_herd_diagnostic`, even when the herd has no operator/certification or the task needs rescheduling first.
- Fix: derive the enabling tool from the blocking gate (e.g. `manage_workforce` for a missing stockperson/certification, `schedule_health_programme` when no task exists).
- Positive regression: an overdue task on a herd with no stockperson points at `manage_workforce`.
- Negative regression: a ready overdue task still points at `run_herd_diagnostic`.
