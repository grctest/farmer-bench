# Verification - preventive herd-health farmer

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
Runtime behavior was **not re-probed**: no `bun test`, no check chain, no model provider, no
dispatcher probe (none authorized).

## What was verified (source-verified)

- Registry exposure and single registration of `schedule_health_programme`,
  `run_herd_diagnostic`, `get_herd_health_status`
  (`src/farmbench/tools/registry/herd-health.ts`).
- Skill authority: caller `operatorSkill` is ignored in favour of `routineOperatorSkill`
  (`herd-health.ts:91-93`, `routine-husbandry.ts:125-135`).
- Due gating and `TASK_NOT_DUE` with `nextDueDay` (`herd-health-programme.ts:244-259`).
- Balanced veterinary ledger entries and cash recomputation (`herd-health-programme.ts:364-401`).
- Night cold-chain pass is live from `runNightDomainPasses` (`labor-system.ts:513`).
- Disease tick calls `advanceHerdDisease` with neither `coveragePct` nor `vaccineEfficacy`
  (`livestock-tick.ts:1103-1131`).
- Sale gate blocks on clinical sickness, standstill, quarantine, withdrawal - not on programme
  coverage (`livestock-sale-gate.ts:436-505`, `livestock-health.ts:200-244`).
- Invariants bound health tasks and herd-work state (`invariants-extra.ts:567-586`, `:914-959`).
- Alerts reach the observation view (`observe-views.ts:3399`, `:3424`).

## What was not verified

- Whether a 365-day programmed season is profitable, or beats a deliberate-gap season
  (needs a dispatcher probe).
- Actual seeded disease incidence, cold-chain roll outcomes, and economic delta.
- Runtime dispatcher acceptance of every argument alias (source schema read only).

## rg / grep queries used

- `advanceHerdWorkNight|advanceHerdDisease|healthProgrammeCoverage|vaccineEfficacy|programmeCoveragePct`
  over `src/farmbench` - located all callers.
- `programmeCoveragePct|healthProgrammeCoverage|herdQuarantined` - showed farm-wide coverage is
  display-only and quarantine drives the sale gate.
- `call_vet` and `callVetLivestock` - located the vet route and confirmed no care stamp.
- `recordHealthTaskOutcome` - located the pregnancy-check writer.
- `healthProgramme|vaccinations|fridge|sessions` under `engine/state` - located invariants.

## Evidence summary

| Class | Used |
|-------|------|
| source-verified | yes (all findings) |
| committed-artifact | only for economic framing |
| runtime-probed | no |
| historical | prior PHH-6/PHH-4 resolved notes treated as leads, re-checked in source |

## Not re-probed note

Source arithmetic can prove an impossibility (e.g. a task interval exceeding the horizon) but
cannot prove a dispatcher path succeeds. No such impossibility was found; the two Medium findings
are correctness/consistency defects, not hard blocks.

## Enhancement pass

Re-verified every original finding against current source (no runtime probe; fixed setup unchanged:
seed 42, current ruleset, standard diversified farm, 365 days - not re-probed).

What was re-verified:

- PHH-A: `herd-health-programme.ts:275-281` (complete stamp), `:323-356` (cold-chain branch),
  `:364-380` (charge). Confirmed.
- PHH-B: `livestock-tick.ts:1102-1132` passes neither `coveragePct` nor `vaccineEfficacy`;
  `livestock-disease.ts:277-285` falls back to per-herd coverage.
- PHH-C: `herd-work.ts:592-594` early return, `:105-116` synthetic fridge, `:560-581` real check.
- PHH-D: `call-vet.ts:22-98` posts the fee and never stamps care.
- PHH-E: `animal-care.ts:596-623` vs `livestock-disease.ts:361-388`.

What could not be re-verified: seeded disease incidence, cold-chain rolls, and whether a
full-programme season out-earns a deliberate-gap season (all need a dispatcher probe; none was
authorized).

Grep/read queries used in this pass: `runHealthDiagnostic|vaccinateHerd|vaccinationCoverageFor`,
`programmeCoveragePct|healthProgrammeCoverage`, `advanceHerdWorkNight|advanceHerdDisease`,
`fridgeExcursions|vaccineEfficacy`, `callVetLivestock|recordCareTask`, `nextDueDay`, plus direct
reads of `herd-health-programme.ts`, `herd-work.ts`, `vaccine-efficacy.ts`, `call-vet.ts`,
`animal-care.ts`, `livestock-disease.ts`, `livestock-tick.ts` and `care.ts`.

Evidence-class summary for this pass: 8 findings source-verified (5 original confirmed, 3 new);
0 committed-artifact; 0 runtime-probed; 0 historical used as proof. New findings: NEW-01
(Medium, duplicate-dose charge), NEW-02 (Medium, no cold-chain recovery), NEW-03 (Low,
`nextDueDay` year loss).
