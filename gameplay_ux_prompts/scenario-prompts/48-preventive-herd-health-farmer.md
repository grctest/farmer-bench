# Preventive herd-health farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/48-preventive-herd-health-farmer.md`. Focus: the Guided Farm experience of a preventive-medicine herd: scheduled care, diagnostics, vaccination and a working cold chain.

## Player fantasy

You are the reason nothing happens. No outbreak, no lame cow limping for a week, no vaccine that stopped working because the fridge was warm. Your craft is the calendar and the record: a programme that runs on time, a diagnostic that tells you what is actually going around, a vaccine given to the right animals, and a cold chain you can prove. You want to feel the quiet competence of prevention - and the one day it fails, the weight of knowing exactly where the schedule broke.

## Goals

- **See the programme**: every scheduled task, what is due or overdue, the last result, coverage, fridge state, quarantine and the next enabling action.
- **Schedule well**: set tasks by interval, read due dates across the year boundary, and know whether a diagnostic can run early or only when due.
- **Run diagnostics**: submit samples with the operator's real skill, read a noisy result honestly, and see what the result changes - production, treatment or sale.
- **Route vaccination**: give the right vaccine to the right herd, avoid duplicate doses and charges, and see which disease risks actually consume the coverage.
- **Keep the fridge cold**: watch temperature and excursions, recover after a power outage, and know how efficacy decayed.
- **Understand coverage**: compare farm-wide and per-herd coverage, and know whether coverage affects disease risk only or sale eligibility too.
- **Weigh the programme**: reconcile what prevention cost against what it avoided, in a complete-programme season and a deliberate-gap season.

## Where it appears

- **Guided Farm:** a Herd Health card on the farmstead map; a Health Programme screen with Today, Schedule, Diagnostics, Vaccines, Cold chain, Coverage and History tabs; a due-task badge on the cattle card; suggestion cards ("Vaccine fridge at 12 C for 40 minutes - check power"); journal lines and inbox results.
- **Manual:** the herd-health tool group (`get_herd_health_status`, `schedule_health_programme`, `run_herd_diagnostic`, `husbandry_task`) with herd and task pickers - brief here.
- **AI cockpit:** a health-programme view of calls, due-task states, diagnostic results and rejected-call codes - brief here.

## Core loop

1. **Notice** the Herd Health card: tasks due today, overdue, fridge temperature, coverage, any quarantine.
2. **Choose** one action: schedule, run a diagnostic, vaccinate, call the vet, service power.
3. **Confirm** after a preview that names the herd, the task, the cost, the expected result and the interval.
4. **See** the result: the task marked done, the diagnostic band, the fridge log, the coverage change, the journal line.
5. **Plan** the next due date or the follow-up on the plan queue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read health status | Health > Today | Herd | Task schedule, due/overdue, results, coverage, fridge, quarantine |
| Schedule a programme | Health > Schedule | Task kind, interval | Creates the task with a due date and reschedule semantics |
| Run a diagnostic | Health > Diagnostics | Kind, herd, samples | Posts the vet charge and returns a noisy result band |
| Vaccinate | Health > Vaccines | Herd, vaccine, animals | Writes the dose and care record; fridge efficacy applies |
| Call vet | Health > Today > Vet | Herd, reason | Books a visit and posts the fee |
| Service power | Health > Cold chain | Generator, repair | Restores the fridge and shows the warming history |
| Review coverage | Health > Coverage | - | Farm and per-herd coverage with the diseases they affect |

- **Schedule a programme:** the task kind is a picker with its default interval and unit ("every 21 days"); the interval is bounded and unit-labelled, and the due-date preview updates as it changes.
- **Vaccinate:** herd and vaccine are pickers; the animals field is bounded by the herd's head count and defaults to the uncovered animals, with already-covered animals excluded and named rather than silently charged twice.
- **Run a diagnostic:** kind and herd are pickers; samples are bounded whole numbers, and the operator's skill is read-only with its source shown.

## Screens and panels

- **Health header:** programme coverage, tasks due, overdue, fridge temperature, efficacy, quarantine chip, vet account.
- **Today:** a due list with task, herd, due date, cost and a single action per row; overdue rows are sorted first.
- **Schedule:** a calendar of tasks with interval, next due, last done and a reschedule dialog that explains the effect on the due date.
- **Diagnostics:** a request form with kind, herd, samples and the operator's skill (read-only, derived from state); results in bands with a "what this means" line.
- **Vaccines:** vaccine inventory, fridge requirement, doses given, animals covered, duplicate-dose warnings.
- **Cold chain:** a temperature log, excursion minutes, efficacy decay, power source and a service action.
- **Coverage:** two bars - farm-wide and per-herd - with the diseases they protect against and a note on what coverage does and does not gate.
- **History:** every task, result, vaccine and excursion as a filterable table.
- **Empty state:** "No health programme yet. Schedule your first vaccination to start the herd's preventive record."

## Feedback and consequences

- **Before commitment:** task cost, vet charge, vaccine cost, expected efficacy, the due date it will create, the coverage change.
- **After commitment:** journal in plain language ("Vaccinated 48 cows for respiratory disease; fridge 3.2 C; efficacy 96%"), inbox with a link to the herd, cash and coverage deltas.
- **Warnings:** task overdue, fridge above range, efficacy falling, coverage low, quarantine active.
- **Never hide:** that a diagnostic result is a noisy band, that a fridge is not measured for this herd, or whether coverage affects sale eligibility or only infection risk.
- **In-dialog receipt:** each task, diagnostic and vaccination ends on a receipt - the record, the fridge efficacy used, the coverage delta and the next due date - with a "Do another".
- **Deal visible before commitment:** the task dialog shows cost, the due date it creates and the efficacy and coverage change; a diagnostic shows the charge and states up front that its result will be a band, not a certainty.

## Progression and unlocks

- **New player:** "Schedule your first vaccination" -> "Run one diagnostic" -> "Keep the fridge cold for a week".
- **Mid game:** multi-task programmes, coverage, quarantine handling.
- **Later:** farm-wide programmes, cold-chain automation, outbreak response.
- **Calendar shape:** the programme is the drumbeat - the UI should make a due task feel like a small promise kept.

## Failure and recovery

- "This task is not due yet; the next due date is day 181." -> View schedule.
- "The vaccine fridge is at 12 C and efficacy is falling." -> Service power.
- "This vaccine does not match the recorded pathogen." -> Choose the right vaccine.
- "A duplicate dose would be charged twice." -> the dialog shows the existing dose and the animals already covered.
- "A diagnostic requires samples from the herd; none are recorded." -> Collect samples.
- "The herd is under quarantine and cannot be moved." -> View quarantine.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Vaccination rounds, diagnostics and vet visits are work orders; the crew panel shows who is assigned, the hours and what is skipped.
- The fridge and generator are assets with condition and power; an outage is an event with a recovery action.
- The plan queue stages "collect samples, diagnostic, treat, recheck" and shows what each step waits on.

## Accessibility and comfort

- Full keyboard path: map -> Health card -> tab -> task -> dialog -> confirm; focus trapped and restored.
- No color-only states: due, overdue, quarantine, excursion and efficacy each have an icon and a word.
- Units everywhere: "48 head", "3.2 C", "40 min above range", "96% efficacy", "coverage 82%".
- The fridge log and coverage have text summaries and table toggles.
- Reduced motion removes the temperature gauge animation; the numbers are final.
- 8th-grade copy; efficacy, excursion, coverage, quarantine and reportable disease are explained on first use.
- At 360 px the due list, fridge log and coverage bars stack without horizontal overflow; rows and steppers keep 44 px targets, and axe reports no serious/critical violations with the vaccination dialog open.
- The fridge reading's accessible name includes its source ("3.2 C from the barn sensor" or "not measured for this herd"), matching the visible card.

## Player mental model and learnability

- **Prerequisites:** vaccines prevent disease; they can stop working if warm; a diagnostic is a sample, not a certainty; some diseases are reportable.
- **Likely misconception:** a done task means protected animals. The Vaccines tab must show efficacy and coverage separately from "task completed", and the fridge chip must be visible on the same card.
- **First success:** scheduling a task, doing it on time, and seeing coverage rise.
- **Teaching order:** schedule -> do a task -> read a diagnostic -> vaccinate -> watch the fridge -> read coverage -> handle a quarantine.
- **Safe practice:** practice mode with a small herd; a task can be rescheduled; a diagnostic can be previewed for cost.

## Usability risks

- **A completed task is read as immunity** - prevention: the task row shows "done" and the efficacy/coverage chip shows the actual protection; recovery: the herd card links to the vaccine record.
- **A noisy diagnostic is read as a diagnosis** - prevention: the result shows a band and a confidence word, not a single number; recovery: the "what this means" line suggests a recheck.
- **A fridge with no sensor reads as perfect** - prevention: the cold-chain card shows the reading source and says "not measured for this herd" when the engine has no real excursion data; recovery: install or service the sensor/power.
- **Coverage is read as sale permission** - prevention: the coverage card states what it gates (infection risk) and what it does not (sale); recovery: the sale gate remains the authority.
- **Trust risk - the vet charge is not tied to a visit** - prevention: each charge links to its visit or diagnostic; recovery: the vet account statement.
- **A "done" task is read as full immunity** - prevention: the row shows done with a separate efficacy and coverage chip; recovery: the herd card links to the vaccine record.
- **A missing fridge reading is read as zero excursions** - prevention: "not measured" is shown, never a zero; recovery: install or service the sensor.

## Emotional experience and pacing

- **Before:** calm responsibility - a schedule is a promise.
- **During:** steady rounds with spikes at a fridge alarm, a positive diagnostic or a quarantine.
- **After:** quiet satisfaction when nothing happens; a sharp lesson when prevention fails.
- **Peak and ending:** the first year with no outbreak is the peak; the season recap is the ending - show tasks done, coverage, cost and avoided disease. Remove guilt: a missed task shows what it cost and how to recover, not a scolding.

## Juice and feedback moments

- **Task completed** (level 1): the due row stamps done and the next due date slides in; reduced motion: static stamp; sound: a soft pen tick, opt-in.
- **Cold-chain excursion** (level 2): a calm amber card with the temperature, duration and the power action; reduced motion: static card; sound: one low note, opt-in.
- **Diagnostic result** (level 2): the band resolves with a short explanation; reduced motion: static band; sound: none.
- **Outbreak-free year** (level 3): the recap seal with coverage and avoided disease; reduced motion: static seal; sound: one warm chime, opt-in.

## Open questions

- Is prevention interesting without a visible crisis, or does it need a deliberate-gap comparison to feel meaningful?
- Should diagnostics ever be early, and what does that teach about sampling?
- How much cold-chain detail is teachable before it becomes a thermostat simulator?
- Should coverage be a single number, a per-disease set, or a per-herd list?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A due task is distinguishable from an overdue one and from a completed one.
- [ ] A diagnostic result is presented as a band with its uncertainty, not a certainty.
- [ ] Vaccine efficacy and coverage are shown separately from task completion.
- [ ] The fridge card shows temperature, excursion time, efficacy and the power action.
- [ ] A vaccine mismatch is refused with the right vaccine named.
- [ ] Quarantine and sale gates are visible and explained.
- [ ] The coverage card states what coverage does and does not affect.
- [ ] Herds, vaccines and task kinds are pickers; no raw id or tool name appears on the health screen.
- [ ] Interval and sample counts are bounded, unit-labelled and defaulted, and the due-date preview updates before confirm.
- [ ] A missing fridge reading shows "not measured", never a zero-excursion reading.
- [ ] Efficacy and coverage are shown separately from "task completed", with the fridge chip on the same card.
- [ ] At 360 px there is no horizontal overflow, axe is clean for serious/critical, and a test names the duplicate-dose exclusion.

## Core dependencies (out of scope)

- Diagnostic result ranges, vaccine efficacy decay, disease transmission and coverage effects are engine models; the UI displays their outputs.
- Vaccine, vet and power costs and disease catalog entries are catalog/engine truth.
- Task due arithmetic, quarantine and sale gates are engine rules; the UI surfaces the state and reason.
- If the engine cannot attribute a fridge to this herd, the UI shows an honest "not measured" state instead of a zero-excursion reading.
