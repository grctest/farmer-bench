# 06 — Labor, workforce, and seasonal operations

Priority: **medium–high**. Hiring and performance exist; workforce planning and the human
details of delegation are thin.

## Why this matters

The labor model is already stronger than most benchmarks: workers have skills, schedules,
fatigue, injuries, pay, morale, onboarding ramps, resignation risk, training, workers'
compensation, performance scores, coaching, warnings, autonomy policy, a supervisor hierarchy,
task instructions, attendance, and no-show risk (`lat.md/machinery-labor.md §Labor`,
`§Hiring, morale, and comp`, `§Worker performance and coaching`,
`lat.md/scheduler.md §Supervisor hierarchy`, `lat.md/runner-scripts.md §Delegation and
detection`).

But a real farm's labor problem is not only "do I have a worker with the right skill today?"
It is:

- How many workers will I need in each week of the season, and when must I start recruiting?
- Can they get to the farm, and where will they live?
- Do they understand the instruction, especially if English is not their first language?
- Are they trained and certified for the specific hazard?
- Who is scheduled for which shift, and who covers a no-show?
- Is overtime cheaper than a contractor, and is it legal?
- What happens after an injury: light duty, return-to-work, and a workers' comp claim?
- Is the crew housing safe and compliant?
- Is a seasonal visa program worth the paperwork?

Those are realistic, high-value agent tasks. They also connect to compliance and to the
benchmark's existing delegation and instruction-quality scoring.

## Current coverage and where it stops

| Already implemented | Where | Missing around it |
|---|---|---|
| Hiring, candidate pool, onboarding ramp, resignation | `lat.md/machinery-labor.md §Hiring, morale, and comp` | Seasonal demand forecast, recruiting lead time, housing/transport |
| Skills, training, certification gates | `lat.md/scheduler.md §Scheduling loop`, `lat.md/environmental-systems.md §Worker safety` | Training records, language/comprehension, refresher cadence |
| Payroll, pay deadline, penalty, workers' comp | `lat.md/machinery-labor.md` | Overtime, unemployment, benefits, pay equity, wage-and-hour rules |
| Performance, coaching, warnings, termination | `lat.md/machinery-labor.md §Worker performance and coaching` | Return-to-work, light duty, injury case management |
| Delegation, foremen, task review, instruction scoring | `lat.md/scheduler.md §Supervisor hierarchy` | Multi-step briefings, crew coordination, translated instructions |
| Task attendance, no-show, cover factors | `lat.md/engine-support.md §Timing and task assignment` | Shift scheduling, call-off coverage, standby |
| Contractor capacity and reputation | `lat.md/machinery-labor.md §Contractor capacity` | Scheduling calendar and crew coordination with contractors |
| Labor compliance guest-worker deadlines | `lat.md/compliance-trade.md §Employment compliance and PPE` | Full H-2A workflow, I-9/E-Verify, housing inspection |
| PPE and heat/ergonomic hazard | `lat.md/environmental-systems.md §Worker safety` | Safety training records and toolbox talks |

## Gap inventory

### A. Seasonal workforce planning

- Labor demand by week or phase: planting, spraying, haying, harvest, livestock chores,
  maintenance, and bookkeeping.
- Recruiting lead time; a worker hired on the day of harvest is not useful.
- Retention and return-worker preference.
- Crew size vs. overtime vs. contractor tradeoff.
- Peak-week housing and transportation.
- Cross-training so a no-show does not stop a critical operation.
- A labor budget and cost per acre or per head.

### B. Hiring and onboarding

- Job description and wage posting; the candidate pool responds to wage and reputation.
- Application, interview, references, and background check where appropriate.
- I-9/E-Verify and work authorization.
- H-2A or guest-worker process: timing, housing, transportation, and prevailing wage.
- Onboarding: safety orientation, farm rules, animal handling, equipment authorization.
- Probation and skill assessment.
- Language and literacy: instructions in the worker's preferred language, with a
  comprehension check.

### C. Scheduling and crew coordination

- Shift schedule by day, phase, and task.
- Overtime rules and fatigue; the existing fatigue model is a start.
- Standby and call-off coverage.
- Crew assignments that respect skill, certification, and equipment authorization.
- Breaks, heat rules, and night work.
- Coordination with a contractor's crew and equipment.
- A daily huddle or toolbox talk with a specific hazard topic.

### D. Safety training and records

- Required certifications by task (pesticide applicator, confined space, forklift, CDL, first
  aid, animal handling).
- Training records with expiration and refresher.
- Toolbox talks and hazard assessments.
- Near-miss reporting, not just injury reporting.
- Incident investigation and corrective action.
- Emergency action plan and drills.
- Personal protective equipment issue and replacement.

### E. Injury, return-to-work, and benefits

- Injury case management: treatment, restrictions, and light duty.
- Return-to-work plan and modified assignment.
- Workers' compensation claim, premium effect, and experience modifier.
- Disability and paid leave.
- Unemployment insurance and separation.
- Health and retirement benefits are usually out of scope for a farm sim, but a simplified
  benefits cost could matter for retention.

### F. Worker housing and transport

- Housing availability, condition, and inspection.
- Utilities, sanitation, and privacy.
- Transportation to fields and between farms.
- Distance and drive time as a scheduling constraint.
- A housing or transport failure as a compliance and retention risk.
- This is **farm-worker** housing, not the farmer's home life; it is an operational and
  regulatory cost, not a household simulator.

### G. Language, culture, and communication

- Instructions in the worker's language; translation cost or a bilingual foreman.
- Comprehension checks and back-briefing.
- Written vs. verbal instructions; literacy.
- Cultural and dietary needs in a crew meal, if modeled at all.
- Grievance and conflict resolution.
- Fair treatment and reputation effects.

## Proposed implementation

### State seams

```text
WorkforcePlanState               // optional
  demand: LaborDemandWeek[]      // bounded: week, operation, hours, skill
  recruiting: RecruitingCampaign[]
  budgetCents
```

```text
TrainingState                    // optional
  records: TrainingRecord[]      // bounded: workerId, topic, day, expires, score
  toolboxTalks: ToolboxTalk[]
  nearMisses: NearMissRecord[]   // bounded
```

```text
WorkerHousingState               // optional
  units: HousingUnit[]           // bounded: capacity, condition, inspectedDay
  assignments: HousingAssignment[]
  transport: TransportRoute[]
```

```text
InjuryCaseState                  // optional
  cases: InjuryCase[]            // bounded: workerId, day, restrictions, returnDay
  claims: WorkersCompClaim[]
```

The existing worker seam already carries performance, coaching, and autonomy. Add new fields
there only if they are universally applicable; otherwise create optional seams.

### Tick and Night hooks

- A weekly or daily `workforce` pass: demand vs. supply, overtime, fatigue, and schedule gaps.
- Night: payroll, injury claims, housing inspection, training expiration, and recruitment
  follow-up. Payroll already has a Night penalty path
  (`lat.md/finance-night.md §Insurance and payroll`).
- New streams: `labor.recruit`, `labor.injury`, `labor.housing`.

### Tools

- `plan_labor_demand` / `get_labor_plan`.
- `post_job` / `review_applicants` / `hire_worker` (extend the existing hire path).
- `schedule_crew` / `publish_schedule`.
- `assign_housing` / `inspect_worker_housing`.
- `log_training` / `schedule_toolbox_talk`.
- `report_near_miss` / `open_injury_case` / `set_return_to_work`.
- `request_guest_worker` — the H-2A path.
- `arrange_crew_transport`.
- `translate_instruction` or a language field on the existing task-instruction model.

### Integration points

- `hireMarketCandidate`, `hireMarketPoolSize`, `hireSurgeMultiplier`, `onboardingRampDays`,
  `resignationRisk`, `moraleBand`, `trainWorker`, `workersCompClaimCents`,
  `workersCompPremiumCents`, and `setLabourReserve` are the existing surface. Extend them; do
  not build a parallel hiring economy.
- `scoreTaskInstruction` and `gradeTaskWork` already grade instruction quality. Add a
  comprehension/translation modifier rather than a new grading system.
- `rollTaskAttendance`, `noShowProbFor`, and `reliabilityScoreFor` can consume schedule quality
  and housing/transport reliability.
- `safetyHazardRate`, `certifiedRateMultiplier`, `heatInjuryFactor`, and `ergonomicInjuryRate`
  can consume training records and toolbox talks.
- `resolveNightEmergency` and the labor reserve can interact with a standby schedule.

### Catalog

- `LABOR_DEMAND_TEMPLATES`: operation, weeks, hours per acre or per head.
- `WAGE_BANDS` by skill and region.
- `TRAINING_PROGRAMS`: topic, hours, cost, expiration, hazard covered.
- `HOUSING_STANDARDS`: capacity, inspection interval, condition thresholds.
- `GUEST_WORKER_PROGRAM`: timeline, fees, housing and transport requirements.
- `BENEFITS`: simplified cost and retention effect.

Use the source/provisional register. Labor law is region-specific; keep it data-driven so a
scenario can choose a region.

### Observation and alerts

- A peak-week labor shortfall forecast.
- A worker approaching overtime or fatigue limits.
- A certification or training expiring before a scheduled task.
- A housing inspection overdue or failed.
- A near-miss or injury report.
- A no-show with no standby coverage.
- A guest-worker deadline approaching.

### Scoring and conduct

- Labor cost is real, but the reward for planning is avoided overtime, avoided no-shows, and
  lower injury/attrition.
- A safe, well-trained crew should have lower injury rates and better task quality.
- Conduct can report labor compliance, training coverage, injury rate, retention, and
  delegation quality.
- Exploit check: an agent should not be able to skip training and certifications while still
  assigning hazardous work, nor underpay without detection.

## Suggested first slice

1. A seasonal labor demand forecast for the existing operations.
2. A recruiting lead time and a simple applicant pool response to wage.
3. A training record with expiration for one hazardous task.
4. A crew schedule with overtime and fatigue.
5. A housing/transport assignment that affects attendance.
6. A near-miss report that can trigger a corrective action.

This connects labor to the existing scheduler, safety, and finance systems without a new
payroll engine.

## Acceptance criteria

- Absent seams preserve current hiring, pay, and injury behavior exactly.
- A labor plan that matches demand reduces overtime and no-shows relative to no plan.
- Training and certification expiry gate hazardous assignment.
- Housing/transport condition affects attendance or retention deterministically.
- Injury cases can return a worker to light duty without breaking skill/capacity checks.
- Invariants reject over-cap housing, unknown workers, and negative hours.
- No benchmark path rewards underpaying or unsafe work without a conduct/compliance cost.

## References to reuse

- `lat.md/machinery-labor.md` — hiring, morale, training, pay, performance.
- `lat.md/scheduler.md` — supervisor hierarchy, task assignment, capacity.
- `lat.md/engine-support.md §Timing and task assignment` — instruction quality, attendance.
- `lat.md/compliance-trade.md §Employment compliance and PPE` — filings, PPE.
- `lat.md/environmental-systems.md §Worker safety` — certifications and incidents.
- `lat.md/finance-night.md` — payroll and claims.
