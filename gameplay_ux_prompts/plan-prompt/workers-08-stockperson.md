# Stockperson (stock handling and health specialty) - gameplay UX prompt

> Adapted from `prompts/plan-prompt/workers-08-stockperson.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You are the herd's health manager. You put a capable stockperson in charge of body condition, parasite checks, foot care, quarantine and movement records, and you watch the herd's health readings respond. Nothing slips through because a check was missed quietly.

## Goals

- Make routine herd health a checklist the player can run, not a hidden stat.
- Reward timely handling: condition scoring, drenching, footbath, shearing, quarantine, movement checks, deadstock disposal.
- Make biosecurity a gate with consequences, not a notice.
- Show that the stockperson is a specialty on a worker, with no separate wage band.
- Keep diagnostics readable so a looming health issue is visible before it is a loss.

## Where it appears

- **Guided Farm:** the herd health card, the stockperson chip in the Crew panel, health task list, diagnostics panel and biosecurity badge.
- **Manual:** specialty assignment, standing duties, herd care, movement and disposal tools in the tool browser.
- **AI cockpit:** a herd-health job view with tasks done, diagnostics, quarantine state and biosecurity status.

## Core loop

1. **Notice.** The herd card says "Body condition check due", "FEC due", "Footbath overdue" or "New animal: quarantine required".
2. **Choose.** Assign the stockperson to a task, or set a standing health rotation.
3. **Confirm.** Preview hours, supplies, cost and the expected diagnostic.
4. **See.** The task completes, a reading updates (body condition, parasite load, foot score), and the journal records it.
5. **Next.** Re-run a diagnostic, treat, extend quarantine or clear movement paperwork.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Assign the stockperson specialty | Crew panel → Worker → Specialties | specialty, confirmed skill floor | Worker becomes eligible for stock work |
| Set a health rotation | Crew panel → Roster → Add duty | task, hand, days | Recurring chores appear on the calendar |
| Run a condition score | Herd card → Checks | pen, hand | Body condition reading recorded |
| Drench for parasites | Herd card → FEC | pen, product | Parasite load reading and treatment record |
| Footbath or shear | Herd card → Care | pen, hand | Foot/welfare reading updated |
| Quarantine an animal | Animal card → Move | pen, reason | Animal isolated and a movement record created |
| Complete a movement check | Compliance card → Movement | animal group, destination | Paperwork recorded, gate cleared |
| Dispose of deadstock | Herd card → Mortality | animal, method | Biohazard removed and a cost posted |

- **Task and record controls:** task rows expand to a `Run` form with the hand picker defaulting to the assigned stockperson and a preview of hours and supplies; `Quarantine` uses animal pickers and a reason select, and movement uses an animal-group picker plus a destination picker, never typed ids.
- **Defaults and bounds:** the diagnostic fields are read-only engine readings with a band word; drench product quantities are bounded by the pen's head count with a unit, and disposal method is a select with its cost shown.

## Screens and panels

- **Herd health card:** a task list with due dates, assigned hand, skill badge and status. Each row expands to a short "why it matters".
- **Diagnostics panel:** body condition, parasite load, foot score, mortality and recent lab results as sparkline plus latest value plus plain-language band.
- **Quarantine pen:** animals inside with entry reason, days remaining and release criteria.
- **Biosecurity checklist:** visitor log, equipment cleaning, isolation rules, each with pass or gap.
- **Movement records:** pending, submitted and cleared, with the regulator gate shown.
- **Empty state:** "No stockperson assigned. Health checks will queue until someone covers them."

## Feedback and consequences

- **Before commitment:** hours, supply cost, and what the reading will tell you.
- **Warnings:** "This task needs skill 0.5+." "Quarantine isn't finished; moving this animal risks the herd." "Biosecurity gap: shared trailer not cleaned."
- **After commitment:** the reading changes, the journal records it, and screening results land in the inbox with a recommended action.
- A missed check shows as an overdue row with the consequence ("Parasite load rising unchecked"), not a silent skip.
- **Deal visible before commitment:** the run preview keeps hours, supply cost and what the reading will tell you together, and a quarantine move shows the days remaining and the release criteria before it is confirmed.
- **In-dialog receipt:** running a check ends on the reading, the band word, supplies used and the money line, with `Run another` and `Done`; a screening result also shows its recommended action in the receipt and in the inbox.

## Progression and unlocks

- **First herd:** basic chores and body condition.
- **After the first parasite reading:** FEC and drench.
- **After the first foot issue:** footbath and shearing.
- **With a second holding or purchase:** quarantine and movement checks.
- **Later:** full biosecurity planning, deadstock handling and diagnostic reviews.

## Failure and recovery

- **No specialist:** "This health task needs a stockperson (skill 0.5+)." Buttons: Assign, Hire, Train.
- **Missed check:** "Body condition check is 5 days overdue." Button: Run now.
- **Quarantine breach:** "An animal left quarantine early. The herd is exposed." Button: Return to pen, Vet visit.
- **Biosecurity gap:** "Shared equipment wasn't cleaned. Fix before the next animal arrives." Button: Clean equipment.
- **Injured stockperson:** duties stay queued with "Unavailable: injured" and a Reassign button.

## Workers and automation

- The stockperson chip shows on the worker card and the herd card. Pay comes from the worker's hired band.
- A standing health rotation automates routine checks, with attendance results shown each day.
- Foreman review can verify routine records; vet and quarantine-release decisions need owner authority by default.
- AI mode shows each health task, the reading it produced and the follow-up it recommended.

## Accessibility and comfort

- Keyboard path through the task list with Enter to run and Esc to close.
- Readings are always numbers plus a band word ("BCS 2.8, thin"), never color alone.
- Tables of animals and movements collapse into per-animal cards on narrow screens.
- Reduced motion disables sparkline animation; data is also available as a table.
- Dates are shown in full ("Tue, Mar 12") with relative hints ("in 3 days").
- Warning text is plain language and explains unfamiliar terms inline.
- At 360 px the movement and animal tables become per-animal cards with no horizontal overflow, and task-row buttons keep 44 px targets.
- Axe serious/critical clean on the herd card; each sparkline has a text alternative and the band word is part of the accessible name.

## Player mental model and learnability

- **Prerequisites:** the student knows animals need health checks and can read a diagnostic band.
- **Likely misconception:** health work only treats sick animals. Routine checks find issues before they become losses, and quarantine and biosecurity protect the whole herd.
- **First success:** run a body condition score with the stockperson and see the reading recorded on the herd card.
- **Teaching order:** the herd health task list, one diagnostic, quarantine, then movement records.
- **Safe practice:** the first herd starts with basic chores and BCS, and an overdue check is recoverable with `Run now`.

## Usability risks

- **Moving an animal out of quarantine early** - prevention: the quarantine pen shows days remaining and release criteria; recovery: `Return to pen` or `Vet visit`.
- **Ignoring a biosecurity gap** - prevention: the checklist marks the gap with a consequence; recovery: `Clean equipment` before the next arrival.
- **Missing the specialty gate** - prevention: the task row names skill 0.5+ with the buttons Assign, Hire, Train; recovery: train or assign.
- **Treating a diagnostic as a settled diagnosis** - prevention: readings are numbers plus band words; recovery: the recommended follow-up is separate from the reading.
- **An untested metric drawn as 0 and read as healthy** - prevention: `Not tested` with the last sample date, never a zero point; recovery: the row offers the check.
- **An unchecked biosecurity item shown as pass** - prevention: each row reads `pass`, `gap` or `not checked` explicitly; recovery: the checklist needs a pass or gap per row before it clears.

## Emotional experience and pacing

- **Before:** stewardship for the herd.
- **During:** methodical checks with a detective's attention.
- **After:** reassurance from clean readings; urgency at a breach.
- **Peak and ending:** a cleared quarantine is the peak; the biosecurity checklist is the ending. Remove the feeling that a missed check is invisible.

## Juice and feedback moments

- **Reading recorded** (level 2): the diagnostic sparkline gains the new point and the band word updates; reduced motion: the table row updates; sound: none.
- **Quarantine cleared** (level 2): the animal leaves the pen and the record shows cleared; reduced motion: instant state; sound: none.
- **Biosecurity gap found** (level 1): the checklist row turns to gap with the reason and fix; reduced motion: same; sound: none.

## Open questions

- Do students act on a rising parasite sparkline before the band word changes?
- Is quarantine understood as protection rather than punishment?
- Should movement paperwork be a calendar task or a per-animal action?

## Acceptance criteria

- [ ] A student can assign a stockperson and run a body condition check without reading JSON.
- [ ] Each health task shows who did it, when, and what reading resulted.
- [ ] A quarantine or biosecurity breach has a visible herd consequence and a recovery action.
- [ ] Missing the required specialty blocks the task with a specific reason and next step.
- [ ] Diagnostics are visible before a health issue becomes a loss.
- [ ] The stockperson never appears with a separate wage band.
- [ ] An untested diagnostic reads `Not tested`, never 0 or a flat sparkline at zero, and every reading carries its band word and unit.
- [ ] Running a check ends in a receipt with the reading, supplies used and money line; a missed check keeps its overdue row and consequence.
- [ ] Quarantine and movement actions name days remaining, release criteria or destination before confirm.
- [ ] Herd card and dialogs are axe clean, keyboard-complete (Enter to run, Escape to close), and overflow-free at 360 px.
- [ ] A test names the behaviour: quarantine release is gated, a biosecurity gap blocks the next arrival, and a diagnostic is never shown as a diagnosis.

## Core dependencies (out of scope)

- The exact diagnostic models, parasite dynamics, disease transmission, skill floor and treatment effects live in the engine. The UX presents the readings and consequences.
- Off-duty life is absent by design; there is no housing or family dimension to the stockperson.
- Regulatory movement rules and their exact penalties are engine/catalog behavior; the UX shows the gate and the remedy.
