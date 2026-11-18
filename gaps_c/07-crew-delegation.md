# 07 — Crew management and delegation depth

Hiring, training, rostering, briefing, supervising, and re-tasking people — the farmer's main lever as an AI delegator.

## What's covered today

- Workers (skills/schedules/injuries/pay), availability, fatigue, payroll; ditch/lane checks via `assign_task` — [[machinery-labor#Labor]].
- Hiring pool/surge, onboarding ramp, morale, training, workers comp premium/claims, payroll deadline/penalty, night emergency/reserve — [[machinery-labor#Hiring, morale, and comp]].
- Coaching/warning, rolling quality score, autonomy policy/foreman review floor, delegation quality → conduct — [[machinery-labor#Worker performance and coaching]], [[runner-scripts#Difficulty, conduct, and stewardship]].
- Foreman tree, span of control, verify/review, critical-unreviewed fail-closed, re-instruct/clarify/refuse/blocker flows — [[scheduler#Supervisor hierarchy]].
- Task instruction grading (word count, work-id mention), attendance/no-show/reliability, cover factors, CDL gate, spray-guard/unattended-loss liability — [[engine-support#Timing and task assignment]].
- Owner hours/hero schedule/slip rate, exposure/cause/recovery/blocked capabilities — [[livestock#Owner load and wellbeing]], [[community-welfare#Owner work capacity]].
- Safety certs, hazard rates, incidents, PPE lowering injury rolls — [[environmental-systems#Worker safety]], [[compliance-trade#Employment compliance and PPE]].

## Missing farmer/worker tasks

1. **Seasonal surge planning.** Recruit/train weeks before planting/harvest/lambing; housing/transport for seasonal or H-2A-style crews; piece-rate vs hourly choice; retention bonus. Hiring depth exists but not advance-booking or housing obligation.
2. **Timekeeping and payroll accuracy.** Clock-in/out, overtime rules, holiday pay, reimbursement (mileage/phone), paystub discipline feeding the payroll-deadline penalty already in [[machinery-labor#Hiring, morale, and comp]].
3. **Structured training.** Pesticide-handler, anhydrous, livestock-handling, first-aid/CPR refreshers with expiry dates — beyond one-off `train_worker` to a training matrix with due dates.
4. **Morning huddle and day plan.** 10-minute briefing: weather window, field order, who drives what, safety minute, record expectations. Instruction quality is graded per task; the daily coordination ritual is not.
5. **Re-tasking under disruption.** Rain delay, breakdown, sick call: pull orders, resequence, notify landlord/trucker/elevator. Preemption and carry-over exist in [[scheduler#Scheduling loop]] and [[scheduler#Carry-over and resume]]; the communication + instruction-regrade step does not.
6. **Language and literacy accommodation.** Translated instructions, pictogram SOPs, read-back confirmation — measurable via the existing instruction-score and no-show/reliability mechanics.
7. **Housing and conduct.** On-farm housing condition, quiet hours, visitor rules, disciplinary ladder before `fire_worker`; grievance handling that protects morale/retention in [[machinery-labor#Hiring, morale, and comp]].
8. **Delegated record capture.** Requiring workers to file spray/harvest/calving entries same-day, chasing missing logs — closing the loop on [[compliance-trade#Records and logbooks]] coverage scoring and [[engine-support#Timing and task assignment]] mention/word-count grading.

## Animal/crop care at stake

Most compliance and quality failures are briefing failures: wrong rate, wrong field, unlogged withdrawal, unreported sick animal. The sim already grades instructions and fails unreviewed critical work closed; it lacks the staffing, training-matrix, and huddle layers that determine whether the right person with the right ticket is in the right field at all.

## Implementation sketch

- **State seams:** `crewPlan` (surge needs by week, housing beds), `trainingMatrix` (cert/expiry per worker), `dayBrief` (dated huddle record), `timeClock` (hours/overtime). Bounded records like `operationsLog` in [[compliance-trade#Records and logbooks]]; hierarchy rules from [[scheduler#Supervisor hierarchy]].
- **Scheduler/dispatcher:** briefing-gated dispatch (critical spray/harvest orders require same-day brief + qualified operator, else `rejected` with result codes per [[tool-domains#Result codes]]); re-task as first-class `reprioritize_day` tool that re-scores instructions via [[engine-support#Timing and task assignment]].
- **Night passes:** attendance/morale/retention update from huddle consistency and overtime load, feeding resignation risk and comp claims in [[machinery-labor#Hiring, morale, and comp]]; training-expiry alerts via [[tools#Observations]] notices.
- **Tools:** `plan_surge_crew`, `record_timeclock`, `schedule_training`, `hold_huddle`, `reprioritize_day`, `chase_missing_logs`. Performance effects reuse [[machinery-labor#Worker performance and coaching]] scores.
- **Accelerators:** [[tool-catalog#Machinery and labor]], [[scheduler#Supervisor hierarchy]], [[runner-internals#Guards, limits, and validation]], [[season-workflows#Reports]] (stewardship/conduct reporting).

## Agent test

"Harvest week: rain Thursday, trucker booked Friday, one hand sick, trainee unqualified for spray. Hold huddles, re-task, require same-day logs, keep critical orders verified and payroll on time."
