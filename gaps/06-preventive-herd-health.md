# 06 — Preventive herd health and veterinary workflows

FarmBench models livestock disease, vaccination, treatment and withdrawal in depth, and `lat.md/livestock-systems.md#Routine procedures` states that vet calls and birth assistance were already implemented. What is still missing is a **preventive, diagnostic, whole-herd health-program layer** — the recurring scouting, testing, and decision workflow a farmer actually runs, and delegates, rather than one-off treatments.

## Implementation status

**Implemented (v1).** `src/farmbench/engine/herd-health-programme.ts` adds optional per-herd schedules for vaccination, pregnancy checks, lameness scoring, faecal egg counts and somatic-cell tests, with skill-gated paid diagnostics on the `health.treatment` stream, due-task alerts and coverage reporting. Tools are `schedule_health_programme`, `run_herd_diagnostic` and `get_herd_health_status`. See `lat.md/livestock-systems.md#Preventive herd health` and `tests/unit/engine/herd-health-programme.test.ts`.

Not yet implemented: automatic nightly programme rollover, hospital-pen isolation, and biosecurity intake testing gates. AI/heat detection and embryo transfer were deliberately not duplicated — the existing `breed` action already implements AI, semen selection and conception probability.

## What exists today

- Pathogen SEIR spread, quarantine, vaccination, treatment, withdrawal and sale gates — `lat.md/livestock-systems.md#Disease and health`.
- Body condition scoring, trends, feed hazards — `lat.md/nutrient-herd-detail.md#Body condition and hazards`.
- Ration evaluation, mineral balancing, colostrum window and copper toxicity — `lat.md/livestock-systems.md#Nutrition and growth`.
- Routine husbandry procedures with skill gates, costs and seeded complications — `lat.md/livestock-systems.md#Routine procedures`.
- Welfare scores and premiums — `lat.md/livestock-systems.md#Welfare and husbandry`.
- Care ledgers and neglect detection — `lat.md/community-welfare.md#Animal care`.
- Reportable diseases, standstill and depopulation — `lat.md/livestock-systems.md#Movement, processing, and reportables`.

The gap is not "animal health exists" — it does. It is that health is mostly **reactive or automatic**: disease advances and treatments clear it. There is little for an agent to *decide* about prevention, diagnostics, or programme design.

## The gap

Real herd-health work includes:

- **Scheduled preventive programmes** — vaccination calendars, parasite-control timing, hoof-trimming rounds, deworming with faecal egg counts, and selenium/trace-mineral programs, all timed to season and animal class.
- **Diagnostics** — pregnancy diagnosis, lameness scoring, mastitis testing (SCC), temperature/health checks, and interpreting results to cull, treat or isolate.
- **Herd-health planning** — choosing a vet/service provider, setting a budget, deciding which animals to test, and balancing cost against welfare premiums and withdrawal losses.
- **Sick-animal pens and isolation workflows** — moving an individual to a hospital pen, managing return-to-herd gates, and recording the episode.
- **Biosecurity intake** — quarantine and testing of purchased animals before joining the herd (arrival standstill exists, but testing gates do not).
- **Delegation** — assigning a skilled hand to do hoof work or pregnancy checks, grading the quality of the instruction, and verifying the record, using the existing hierarchy in `lat.md/scheduler.md#Supervisor hierarchy`.
- **Vet escalation** — deciding when a case exceeds the farmer's skill and calling the vet, with cost, travel time and outcome uncertainty.

## Why it matters for an AI agent

Preventive health is a *costly-information and triage* problem: the agent must decide who to test, when, and whether a positive result justifies treatment, isolation or culling, under budget and labour limits. That is a richer decision than "apply treatment when disease is active," and it directly connects animal care to welfare premiums (`lat.md/livestock-systems.md#Welfare and husbandry`) and food-safety withdrawal gates (`lat.md/compliance-trade.md#Food safety`).

## Implementation sketch

1. **State seam (`lat.md/state-seams.md#Herds, community, and compliance`)**: extend `herdCareState` with an optional `healthProgram` — scheduled tasks with due days, a bounded diagnostic-result log, isolation/hospital-pen membership, and a programme budget.
2. **Catalog (`lat.md/catalog-loaders.md#Animals, apiary, genetics`)**: add `healthPrograms` — species/class, vaccine or test, interval, seasonal window, per-head cost, skill requirement, and expected efficacy with uncertainty bands.
3. **System (`lat.md/livestock-systems.md#Disease and health`)**: add a `herdHealthSystem` that rolls due programmes into notices (reusing the inspection/notice pattern in `lat.md/finance-night.md#Transfers and compliance`) and applies diagnostic outcomes on a dedicated RNG stream (`lat.md/simulation.md#Determinism`).
4. **Diagnostics (`lat.md/livestock-systems.md#Welfare and husbandry`, `lat.md/nutrient-herd-detail.md#Body condition and hazards`)**: add `lamenessScore`, `pregnancyDiagnosis`, `sccTest` and `fecalEggCount` that produce bounded results feeding treatment/cull/isolate decisions and the existing `withdrawalTicksRemaining` gate.
5. **Isolation (`lat.md/livestock-systems.md#Housing and grazing`)**: add a `hospitalPen` housing kind and a movement gate so isolated animals cannot rejoin until the health module clears them; reuse `herdQuarantined` and `issueMovementCertificate`.
6. **Work orders and delegation (`lat.md/scheduler.md#Work orders`, `lat.md/scheduler.md#Supervisor hierarchy`)**: `run_health_check`, `vaccinate`, `trim_hooves`, `call_vet`, `move_to_hospital` as skill-gated orders; delegate to a hand with instruction grading via `scoreTaskInstruction` (`lat.md/engine-support.md#Timing and task assignment`) and review via `verify_task`.
7. **Tools (`lat.md/tool-catalog.md#Field and animals`)**: `manage_herd_health`, `schedule_health_program`, `get_health_status`; surface overdue programmes and open diagnostics as alerts in `buildObservation` (`lat.md/tools.md#Observations`).
8. **Scoring (`lat.md/scoring.md#NAV and outcomes`)**: connect programme compliance to welfare premium eligibility (`farmMeetsWelfareStandard`) and to avoided loss from early disease detection; add validity bands for health-program cost vs. mortality improvement.

## Accelerators

- `lat.md/livestock-systems.md#Routine procedures` is a ready-made template: paid, skill-gated actions with bounded records and complication rolls — reuse it for diagnostics.
- `lat.md/livestock-systems.md#Disease and health` already has quarantine, withdrawal and sale gates that diagnostics can feed without new physics.
- `lat.md/environmental-systems.md#Worker safety` shows how certifications gate dangerous work — the same pattern gates hoof-trimming work and vet-only procedures.
- `lat.md/scheduler.md#Supervisor hierarchy` already supports blockers, clarifications, refusal and reinstruction, so preventive-health delegation can be modelled without new communication machinery.

## Acceptance signals

- An agent that schedules and completes a preventive programme has materially lower mortality/treatment cost and a higher welfare premium than a reactive-only agent.
- Diagnostic results are noisy and cost money, so buying better testing changes the optimal cull/treat decision.
- Herds with no health-program seam preserve existing hashes and behaviour.
