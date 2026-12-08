# Verification - milker

## Evidence setup

- Seed `42`, current ruleset, opening scenario `standard diversified farm`, horizon `365` days.
- Runtime **not re-probed** (no harness run authorized).

## Verified from source

- `WORKER_SPECIALTIES.milker` label and `minSkill 0.5`; specialty (not role) assignment and floor.
- `SPECIALTY_FOR_OPERATION.milking = 'milker'` and the scheduler's specialty + floor gate.
- Parlor collect binding, stall/session capacity, parlor-hours sizing (2.5 h/40 cows x cadence).
- 2/3x cadence, missed-milking accounting into mastitis/SCC pressure and yield.
- Bulk-tank temperature, SCC dump, antibiotic-withdrawal and alternate-outlet gates.
- Milk grade/component pricing from persisted truth plus `workerSkillFactor`.
- No separate milker wage band; pay from the hired role band.
- Observation of milkings due/done/missed, tank temp, SCC, withdrawal and qualified crew.

## Not verified

- Any 365-day run, milk revenue, or second-season persistence.
- Generated fallback schema parity for the livestock/workforce tools (minified JSON table not
  inspectable without a shell) - unconfirmed, not found missing.
- Runtime success of any dispatcher path.

## Queries used

- `grep`: `milker|stockperson|WORKER_SPECIALTIES|SPECIALTY_FOR_OPERATION|minSkill`,
  `withdrawal|bulk|scc|mastitis|parlor|milking`, `milkingsToday|missedMilkings|milkingsPerDay`,
  `parlorMilkingHours|parlorHoursForState`.
- `glob`: engine and registry TypeScript lists, labour catalogue.
- `lat_search` returned no results, so `lat.md/machinery-labor.md`, `lat.md/livestock.md`,
  `lat.md/livestock-systems.md` and `lat.md/scheduler.md` were read directly alongside source.

## Evidence-class summary

- source-verified: all matrix rows and all three findings.
- committed-artifact: none relied on.
- runtime-probed: none.
- historical: none relied on.

## Enhancement pass

Re-verified against current source (fixed setup unchanged: seed 42, current ruleset, "standard
diversified farm", 365 days; runtime not re-probed):

- MK-01: `SPECIALTY_TASK_REQUIREMENTS.milking = 'milker'` (`task-assignments.ts:464`) while the
  enforcement at `:856-870` only handles `stockperson`. **Confirmed, scope corrected**: the same
  bypass applies to `harvest_support` and `ditch_mowing` (`machine_operator`, `:462-463`).
- MK-02: `TASK_KINDS` contains `milking` (`foundation-seams.ts:79-98`); the chore path does not milk.
  **Confirmed.**
- MK-03: default operator selection at `registry-livestock.ts:1393-1415`. **Confirmed.**
- Parlour mechanics spot-checked: `PARLOR_HOURS_PER_40_COWS = 2.5` (`machinery.ts:390-405`) and
  `workerSkillFactor` in milk pricing (`registry-livestock.ts:1714`).

What could not be re-verified: runtime behaviour of any path, a 365-day economics run, and the
generated fallback schemas (minified JSON not readable without a shell). Queries used:
`SPECIALTY_TASK_REQUIREMENTS`, `TASK_KINDS`, `isTaskKind`, `PARLOR_HOURS_PER_40_COWS`,
`WORKER_SPECIALTIES`, `setWorkerSpecialty`, `parlorMilkingHours`, plus direct reads of
`task-assignments.ts`, `foundation-seams.ts`, `tools/livestock/registry-livestock.ts` and
`machinery.ts`.

Evidence-class summary for this pass: source-verified - 2 confirmed, 1 corrected, 0 invalidated,
0 new; no committed-artifact, runtime-probed or historical claims relied on.
