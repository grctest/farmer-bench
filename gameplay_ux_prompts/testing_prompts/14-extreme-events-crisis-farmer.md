# Extreme-events / compound-disaster crisis farmer - gameplay UX prompt

> Adapted from `prompts/testing_prompts/14-extreme-events-crisis-farmer.md`. Focus: the Guided Farm experience of a season under compound disasters - noticing, responding, filing, and being scored honestly.

## Player fantasy

You are the farmer with the radio on: a derecho is coming, the creek is rising, the heat will not break. The fantasy is *a crisis you can read and answer*: the warning arrives while there is still something to do, the playbook has a real action, the aid form has a real deadline, and the score at the end reflects how you responded - not just how the dice fell.

## Goals

- **Events are perceivable**: an event stages, becomes active, reaches its magnitude ceiling, and its notice arrives with enough time to act.
- **Work windows gate the day**: smoke, lightning, wind and heat flags change whether spraying, harvest and outdoor work are allowed, and the reason is stated.
- **Incidents have playbooks**: opening, responding and checking status work, a missed deadline charges one unmitigated loss, and escalation is correct.
- **Aid has paperwork and teeth**: the disaster-aid notice days, documents and acre cap are checked, the receivable lag is shown, and a crop-loss report has its 72-hour window.
- **Damage counts once**: hail, frost, heat and shatter factors reduce yield or quality exactly once, and the loss amount is bounded.
- **Response is scored**: the event-response grade feeds conduct and score, and ignoring events is measurably worse than responding.
- **Survival is possible but not guaranteed**: a fixed seed with extremes can end solvent with good mitigation, and an unwinnable configuration is reported rather than hidden.

## Where it appears

- **Guided Farm:** the Weather strip (event banner, work-window flags), the Alerts inbox (notices), the Incident desk (open incidents, playbook steps, deadlines), the Claims wizard, and the season summary's event-response grade.
- **Manual:** the emergency-response and work-window tools - `open_incident`, `respond_to_incident`, `get_incident_status`, `report_crop_loss`, `manage_work_windows` - brief.
- **AI cockpit:** the notices received, the response calls with their deadlines, and the rejected claims with codes - brief.

## Core loop

1. **Notice** the event banner and the notice: what is coming, its magnitude band, which fields are exposed.
2. **Choose** a playbook step or a protective field action before the deadline.
3. **Confirm** it with a preview of cost and expected protection, and the deadline shown in hours and phase.
4. **See** the outcome: damage reduced or not, an incident charge if missed, and the journal line.
5. **File** the crop-loss report and aid claim inside their windows, then read the response grade.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read an event notice | Weather strip | event | magnitude band, fields, deadline |
| Check work windows | Weather strip | day | spray, harvest, outdoor allowed or blocked with a reason |
| Open an incident | Incident desk | event, affected area | an incident with its playbook |
| Run a playbook step | Incident desk | step | mitigation applied before the deadline |
| Check incident status | Incident desk | incident | steps done, deadline, escalation state |
| Report crop loss | Claims wizard | field, acres, evidence | accepted within 72 hours or refused with the reason |
| File disaster aid | Claims wizard | notice, documents, acres | checked for the 30-day notice, documents and acre cap |
| Read the response grade | Season summary | season | the grade and what it weighed |
| Preview a playbook step | Incident desk | step | cost, crew hours and expected protection, each with a unit, before confirm |
| Pick the affected area | Incident desk / Claims wizard | field picker grouped by crop, with acres | a named field with acres, never a raw field id |
| Set the loss acres | Claims wizard | acres stepper bounded to the field's planted acres | defaults to the whole field; above it is blocked with the reason |

## Screens and panels

- **Event banner:** the event name, its magnitude band as a labeled range, the fields exposed, and the time to act in hours and phase.
- **Work-window strip:** each operation with allowed, caution or blocked, and the flag that caused it (smoke, lightning, wind, heat).
- **Incident card:** the playbook as an ordered checklist with deadlines, each step's cost and protection, and the charge for missing one.
- **Aid checklist:** the notice day, the documents required, the acre cap, and the receivable date - each with a check or a missing mark.
- **Crop-loss report:** the field, the evidence, the loss estimate labeled as an estimate, and the window countdown.
- **Damage receipt:** which factor applied, the yield or quality change, and a single application note ("counted once").
- **Response grade:** the score, its components, and a comparison with an ignore-everything baseline for the same seed.
- **Empty state:** "No weather events active. Work windows are normal."

## Feedback and consequences

- **Before commitment:** a playbook step shows its cost and expected protection; a claim shows which documents are missing before it is filed.
- **After commitment:** the damage that was avoided or taken, the charge if a deadline was missed, and the claim's status.
- **Warnings:** a deadline inside 24 hours, a work window closing, a claim window under a day.
- **Never hide:** an event that ended without a notice, a loss that was double-counted or capped, or an aid decision the engine has not made - the last stays "pending", never assumed.
- **Deal before commitment:** a playbook step shows its cost, the crew hours and the protection it buys beside the loss it avoids; a claim shows the expected indemnity as an estimate beside the acre cap before it is filed.
- **In-dialog receipt:** the incident and claim wizards end in a receipt - the step or claim, its cost or status, the deadline met or missed, and the next action - kept until dismissed.

## Progression and unlocks

- **Day 1:** one ordinary weather day and the work-window strip.
- **Early:** the first small event with a single playbook step.
- **Mid:** compound events, the aid paperwork and the crop-loss report.
- **Later:** a full stress season and the response grade as a comparison against the baseline.
- **Across years:** the event history and the grades accumulate.

## Failure and recovery

- "The storm notice arrived at 18:00; the playbook step must be done by Evening, day 40." -> the step.
- "Spraying is blocked: lightning within 10 miles. The next window is Midday, day 41." -> the window.
- "The aid claim is missing a loss report. File it before day 45." -> the report.
- "The crop-loss report is late: the window closed 6 hours ago. The claim was refused." -> the appeal path.
- "This field's loss was counted once at $X; a second factor was capped." -> the damage receipt.
- "This configuration looks unwinnable; the losses exceed any mitigation. Reported as a finding." -> the summary.
- Every refusal keeps the form and names the enabling action.

## Workers and automation

Crew work is paused or re-routed by the work windows, with the reason on the queue, and emergency steps may consume crew hours that then show as unavailable elsewhere. The player never has to guess why work stopped.

## Accessibility and comfort

- Keyboard path through the banner, incident checklist and claims wizard.
- Status is icon + text + color: active, caution, blocked, expired.
- Deadlines in both hours and a phase/day, with a countdown that does not rely on color.
- Reduced motion: the storm banner appears without a shake or flash; damage numbers settle once.
- Magnitudes are labeled ranges, not just a number.
- At 360 px the incident checklist, the aid checklist and the claims wizard stack in one column with no horizontal overflow; step, file and dismiss controls are at least 44 px.
- Axe reports no serious or critical violations with the incident card and the claims wizard open; the event banner's accessible name matches its visible magnitude band and deadline.

## Player mental model and learnability

- **Prerequisites:** weather affects crops and work, forecasts are uncertain, and insurers ask for documents.
- **Likely misconception:** that a warning means damage is already decided. The correction: the notice shows the deadline and the action that still reduces the loss.
- **First success:** act on one event before its deadline and see a smaller loss than the baseline.
- **Teaching order:** work windows -> event notice -> incident playbook -> crop-loss report -> disaster aid -> response grade.
- **Safe practice:** Practice mode with extremes on a small field; each response is previewed, and a season can be replayed with the same seed.

## Usability risks

- **The forecast is read as certainty** - prevention: the magnitude is a labeled band and the notice says what is still uncertain; recovery: the event history shows the actual outcome.
- **A loss is blamed on the wrong cause** - prevention: the damage receipt names the event and the field; recovery: the history lists each event and its factor.
- **A warning arrives after the point of no return** - prevention: a warning only counts when an action still exists, and the deadline is on the card; recovery: the enabling action stays on the card.
- **A claim is assumed paid** - prevention: the aid checklist shows each requirement and the receivable lag; recovery: the status is pending until the engine decides.
- **A disabled playbook step hides its reason** - prevention: the step says which limit blocks it (crew hours, cash, the window) and when it frees; recovery: the step stays listed with the enabling action.
- **An aid row pending a decision is read as paid or denied** - prevention: the row reads "pending - not yet decided" with the receivable date; recovery: the status updates in place and the journal keeps the decision.

## Emotional experience and pacing

- **Before:** calm attention to a forecast.
- **During:** tension as the window narrows, with the deadline always visible.
- **After:** relief or a fair weight depending on the outcome - both honest.
- **Peak and ending:** the peak is the confirmed field result right after a weather pivot; the ending is the response grade that explains itself. Remove helplessness: every warning offers an action.

## Juice and feedback moments

- **Forecast band shifts** (level 1): the band slides once with tabular numbers; reduced motion: static band and final numbers; sound: none.
- **Playbook step lands** (level 2): the incident checklist ticks and the protection number settles; reduced motion: static check; sound: one firm click, opt-in.
- **Field outcome posts** (level 2): the field card settles on the new stand or quality value; reduced motion: 150 ms highlight; sound: a soft rain or wind bed, opt-in.
- **Severe warning** (level 2): a calm amber card with the cause and the enabling action; reduced motion: static card; sound: one low note, opt-in.
- **Response grade** (level 3): the summary settles with the grade and the baseline comparison, sober on a bad grade; reduced motion: static; sound: quiet, opt-in.

## Open questions

- Which forecast horizon is short enough to act on but long enough to plan?
- Should compound disasters be staggered or simultaneous for teachability?
- Is the aid paperwork a lesson in bureaucracy, or friction that should be automated?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every event notice arrives while at least one action is still possible.
- [ ] Work windows state which flag blocks which operation.
- [ ] An incident charges one unmitigated loss per missed deadline, not more.
- [ ] A crop-loss report inside 72 hours is accepted, and outside it is refused with the reason.
- [ ] The aid checklist shows notice day, documents, acre cap and receivable date.
- [ ] A damage factor is applied once and the receipt says so.
- [ ] The response grade feeds the score and is shown against an ignore baseline.
- [ ] An unwinnable configuration is reported as a finding, not hidden.
- [ ] The event banner, incident card and claims wizard show no raw tool name, JSON or field id; magnitudes are labelled ranges and deadlines are in hours and a phase.
- [ ] A playbook step and a claim show their cost, cap and expected outcome before confirmation, and every number carries a unit and a bound.
- [ ] Each response ends in an in-dialog receipt that says what was avoided or charged and offers the next action.
- [ ] At 360 px the incident checklist and claims wizard have no horizontal overflow, and axe reports no serious or critical violations with them open.
- [ ] A test names the behaviour: a missed deadline charges one unmitigated loss, and a claim outside 72 hours is refused with the reason.

## Core dependencies (out of scope)

- Event rolling, staging, magnitude ceilings and stock-out impact are engine event authority; the UI displays them.
- Work-window assessment is engine weather authority; the UI shows the flags.
- Incident playbooks, deadlines and charges are emergency-response authority; the UI shows the steps and outcomes.
- Disaster-aid eligibility, acre caps and timing are engine authority; the UI never approves a claim it cannot verify.
- Damage math and the event-response score are engine authority; the UI shows the factors and the grade.
