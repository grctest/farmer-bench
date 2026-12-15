# Field worker - gameplay UX prompt

> Adapted from `prompts/plan-prompt/workers-04-field-worker.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You stop doing every job yourself. You hire a reliable field hand, send them to the right field with instructions that make sense, and watch real work happen: scouting, soil sampling, irrigation, harvest support. The lab answers when the lab answers, and you plan around that instead of pretending you already know.

## Goals

- Hire, afford and keep field hands whose skills match the work on your fields.
- Turn crop work into visible field progress, not paperwork: a scouted field, a sampled field, a watered field, a harvested field.
- Make the true cost of a new hand legible: slower first weeks, long-day fatigue, overtime.
- Teach patience: a soil test is a one-to-three-day investment in better decisions.
- Keep every assignment recoverable when a hand is tired, hurt, absent or gone.

## Where it appears

- **Guided Farm:** Crew card and Crew panel, field quick actions, the task board, the plan queue, inbox soil-test results, and journal lines.
- **Manual:** the workforce, field-work and payroll tools in the tool browser, with schema forms for hiring, assigning, training and paying.
- **AI cockpit:** a crew job view showing each hand's assignments, hours, onboarding progress and fatigue, plus the pending soil-test queue.

## Core loop

1. **Notice.** A field card says "Needs scouting", "Soil test pending (day 2 of 3)" or "Irrigation shortfall".
2. **Choose.** Open the task and pick a field hand. Compare skill, fatigue and onboarding status side by side.
3. **Confirm.** The preview shows hours (including the new-hand and vague-instructions multipliers), wage cost, fatigue afterwards and what will change in the field.
4. **See.** A journal line records the work, the field state changes, and a soil test stays pending until its lab day.
5. **Next.** When results arrive, read the recommendation and queue the follow-up (fertilize, irrigate, harvest support) or rest and reassign the hand.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Hire a field hand | Shop → People, or Crew panel → Hire | candidate, wage within the posted band | New hand appears with an onboarding badge |
| Assign field work | Field card action, or Task board | field, task, hand, instructions, hours | Work order enters the plan queue with an hours and cost preview |
| Write instructions | Work order dialog → Instructions | short note or checklist | Clear instructions avoid the vague-brief time penalty |
| Pull a soil test | Field card → Sample soil | field, sample area, hand | Pending result card with an expected return day |
| Read soil results | Inbox, or Soil lab tab | result item | Nutrient reading and a recommended next action |
| Train a hand | Crew panel → Worker → Train | skill program, fee | Skill rises and the onboarding ramp can end early at mastery |
| Set hours or overtime | Worker card → Schedule | hours, overtime on/off | Fatigue updates with a warning above eight hours |
| Rest or reassign | Worker card, or a blocked task | none, or a new hand | Queued work resumes and fatigue recovers overnight |

- **Work order dialog controls:** the hand picker groups available/tired/off-today/injured with the reason on each disabled row and shows skill, fatigue and onboarding; `hours` is a bounded stepper (1 to the shift cap, default from the estimate) with `h`, and instructions are an optional note with a clarity hint, not a required field.
- **Defaults and bounds:** the field and task arrive preselected from the card you opened; the sample-area field is a picker of the field's zones, and no picker asks for an id as text.

## Screens and panels

- **Crew panel → Field hands:** cards with name, skill, hourly wage, today's hours, a fatigue meter with its numeric value, onboarding progress ("Day 6 of 14") and a status chip (available, working, tired, injured, off today).
- **Worker detail drawer:** skills, a plain-language ramp explanation, recent work log, pending assignments, and Train and Schedule buttons.
- **Field detail:** soil moisture, crop stage, nutrient panel, a pending soil-test chip ("Results in 1-3 days, expected day 12") and recent field work.
- **Task board:** Queued / Today / Waiting on results / Done columns. Each card shows field, task, hand and hours.
- **Work order dialog:** task picker, hand picker with a skill/fatigue compare, an instruction field with a clarity hint, an hours stepper, a live preview and one Confirm button.
- **Soil lab tab:** samples with status (in transit, at lab, ready) and a recommendation once ready.
- **Empty state:** "No field hands yet. Hire your first hand in the Shop, or keep doing the work yourself." with a Hire button.

## Feedback and consequences

- **Before commitment:** hours with their breakdown ("6 h base × 1.25 onboarding = 7.5 h"), wage cost, fatigue afterwards ("Fatigue 42 → 57") and the field outcome ("Scouting reveals pest pressure").
- **Warnings:** "This job needs skill 0.5 or better." "Vague instructions add about half again as much time." "More than eight hours adds fatigue."
- **After commitment:** a journal line ("Ana scouted Hill Quarter, 7.5 h, $142. Found aphid pressure."), a toast when a soil test lands ("Soil test ready: River Bottom 80"), and an inbox entry with the reading.
- Never hide a soil test's expected return day behind the confirm button, and never show a result as instant.
- **Deal visible before commitment:** the confirm block keeps hours with their breakdown, wage cost, fatigue before → after and the field outcome together; the onboarding multiplier is a labelled line, not folded into the total.
- **In-dialog receipt:** after `Confirm`, the dialog shows the plan-queue entry - hand, breakdown, cost, expected outcome - with `Assign another` and `Done`; the journal line duplicates it.

## Progression and unlocks

- **First week:** hire the first field hand; scouting appears as an objective.
- **After the first soil test:** the nutrient recommendation flow opens from the inbox.
- **When a water source is on the farm:** irrigation tasks appear on field cards.
- **Harvest season:** harvest-support tasks join the board with the same hand-picking flow.
- **Later:** training, foreman delegation and multi-hand planning add depth without changing the core loop.

## Failure and recovery

- **Under-skilled hand:** "This hand isn't experienced enough for this job yet (needs skill 0.5). Try another hand or train this one." Buttons: Pick another hand, Train.
- **Fatigue:** "Too tired for another job today. They recover 12 points overnight." Button: Assign someone else.
- **No-show or injury:** the blocked task card says "No hand showed up" with Reassign and Hire buttons, and queued work stays visible.
- **Hand quits while a sample is out:** the sample stays in the Soil lab tab with its expected day, and the player is told "Your sample is still at the lab."
- **Failed review:** "The foreman sent this back: too few samples taken." Retry, or do it yourself.

## Workers and automation

- Field hands sit in the same Crew panel as every other role, and a Roster view shows who does what.
- A standing "Field work" rotation lets hands pick up due chores automatically. The panel shows which days and what will be done before it is saved.
- Foreman delegation can auto-verify work only within the foreman's review threshold; the player sees the threshold and can override.
- In AI mode, each hand-day is a job card with tasks, hours and results, and the cockpit shows the decision, the tool call and the outcome.

## Accessibility and comfort

- Full keyboard path from Crew → hand → action. Enter confirms, Esc cancels, focus is trapped in dialogs and returns to the trigger.
- Fatigue and ramp meters always carry a text value and an icon; color is never the only signal.
- Units are spelled out: hours, $/hour, bu/acre, fatigue points. Money uses thousands separators.
- Reduced motion stops meter animation, and changes are announced in a polite live region.
- Plan-queue rows have large targets, and tables reflow into cards on narrow screens.
- "Onboarding" is explained inline as "new hands take longer for their first 14 days".
- At 360 px the work order dialog stays one column with no horizontal overflow, and the hours stepper and confirm keep 44 px targets.
- Axe serious/critical clean on the dialog; each hand option's accessible name is its visible label ("Ana, skill 0.6, tired") rather than an index.

## Player mental model and learnability

- **Prerequisites:** the student can open a field card, read a task and hire from the Shop.
- **Likely misconception:** a new hand works at full speed. New hands carry an onboarding multiplier for 14 days, and vague instructions add about half again as much time.
- **First success:** hire a hand, assign scouting with clear instructions, and read the journal line with hours and findings.
- **Teaching order:** hiring and the onboarding badge, assignment with the hours preview, instructions, the soil-test wait, then training.
- **Safe practice:** the first scouting objective is cheap and reversible, and the first soil test is on a field the student can afford to wait on.

## Usability risks

- **Writing vague instructions** - prevention: the instruction field shows a clarity hint and the preview includes the multiplier; recovery: edit the note before confirm.
- **Expecting a soil test instantly** - prevention: the pending chip shows "Results in 1-3 days, expected day 12"; recovery: the Soil lab tab tracks status.
- **Assigning a tired hand** - prevention: the fatigue value and the "recover 12 points overnight" note; recovery: `Assign someone else`.
- **Losing queued work on a no-show** - prevention: the blocked task stays on the board; recovery: `Reassign` from the card.
- **A pending soil test read as zero nutrients** - prevention: the nutrient panel says `Not sampled` or `Results pending (day 2 of 3)`, never a 0 reading; recovery: the pending chip opens the Soil lab tab.
- **An unavailable hand looking selectable** - prevention: disabled hands keep their reason (`Off today`, `Fatigue 88`) in the list; recovery: the picker points at the next best hand.

## Emotional experience and pacing

- **Before:** optimism about the first hire.
- **During:** learning the rhythm of assign, wait, read.
- **After:** satisfaction at a full field log; patience during lab waits.
- **Peak and ending:** the first soil result arriving in the inbox is the peak; the evening handoff is the ending. Remove the feeling that the lab wait is a dead end.

## Juice and feedback moments

- **Soil test lands** (level 2): the inbox entry appears with the reading and the field chip clears; reduced motion: instant entry; sound: none.
- **Journal line posts** (level 1): the work line with hours and findings appears; reduced motion: same; sound: none.
- **Onboarding completes** (level 2): the ramp badge disappears from the hand card; reduced motion: instant badge removal; sound: none.

## Open questions

- Do students plan around a three-day lab wait, or do they forget the sample exists?
- Is the onboarding multiplier legible as growth rather than a penalty?
- Should instruction clarity be scored, or only hinted before the penalty?

## Acceptance criteria

- [ ] A student can hire a field hand and assign scouting without reading JSON or a tool name.
- [ ] The hours preview includes the onboarding multiplier before the player confirms.
- [ ] A soil test stays visibly pending for up to three days with an expected day, then arrives in the inbox.
- [ ] Going over eight hours shows the fatigue consequence before commitment and recovers overnight.
- [ ] A blocked assignment names the reason and offers the next valid action.
- [ ] Injured or absent hands never silently drop queued work; it stays visible and reassignable.
- [ ] The work order dialog's hand picker is a picker with disabled reasons, and hours are bounded by the shift cap with a unit and a default.
- [ ] The confirm block shows the hours breakdown (including onboarding), cost, fatigue before → after and the outcome before commitment, and ends in a receipt.
- [ ] A pending soil test reads `Results pending (day N of M)`, never 0 nutrients, and stays visible until it lands.
- [ ] The dialog is axe clean, keyboard-complete (Enter, Escape, focus return), and overflow-free at 360 px.
- [ ] A test names the behaviour: vague instructions add the multiplier, a tired hand is blocked with reassignment, and a no-show keeps the task on the board.

## Core dependencies (out of scope)

- The exact lab latency draw, ramp extension in peak seasons, the field skill floor and the fatigue formula live in the engine. The UX displays and explains them; it does not recompute them.
- Off-duty life is intentionally not simulated. Do not design housing, family or after-hours screens.
- Payroll penalties and workers' compensation math are engine-side. Show totals and plain-language reasons only.
