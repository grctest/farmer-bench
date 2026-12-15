# Incident-command responder farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/113-incident-command-responder-farmer.md`. Focus: the Guided Farm experience of opening and mitigating fire, flood, spill and outage incidents under deadlines, paying playbook costs once and avoiding compounding losses.

## Player fantasy

You are the calm voice in the emergency. The alarm goes off, the situation is ugly, and you are the one who reads it, picks the playbook, spends the money once, and contains it before the deadline. You want to feel competent under pressure - not button-mashing, but decisive triage - and you want the aftermath to tell you honestly what you saved and what you lost.

## Goals

- **Respond to real incidents**: only documented event kinds open a case, and the case shows its cause, location, spread and deadline.
- **Use a real playbook**: each incident kind has distinct actions with distinct costs - no generic "fix it" button.
- **Act once**: each playbook step is consumed once and the remaining-action count falls correctly.
- **Contain the loss**: containment bounds the damage, and an overdue day charges the published amount once.
- **Keep evidence honest**: a response grade is advisory unless a matching ledger or state change proves it.
- **Recover**: close the incident, read the report, and repair what the incident damaged.

## Where it appears

- **Guided Farm:** an Incident board on the farmstead map with an active-incident card, a playbook drawer, a crew strip, a containment gauge, a deadline countdown and a post-incident report; urgent suggestion cards; journal and inbox entries for every action and overdue charge.
- **Manual:** the events and emergency-response tool groups - open the incident, respond with a playbook action, assign hands, read the report - with incident and resource pickers instead of free-text ids; brief here.
- **AI cockpit:** an incident view listing each response call, the playbook step it consumed, containment before and after, and every rejected call with its code; brief here.

## Core loop

1. **Notice** the alarm and the incident card: kind, location, severity, deadline and remaining actions.
2. **Choose** a playbook step that fits the hands and the budget you have.
3. **Confirm** the preview: cost, hands, time, expected containment gain (an estimate) and the loss if you wait.
4. **See** containment rise, the action strike through, and the cash or inventory effect post.
5. **Plan** the next step or declare the incident resolved, then read the report and repair the damage.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open an incident | Alarm or Incident board | - | Shows the case with kind, location, deadline and steps |
| Read the playbook | Playbook drawer | Incident kind | Lists the distinct actions and costs for this kind |
| Respond | Playbook step > Respond | Hands, equipment | Applies the action once and raises containment |
| Assign hands | Crew strip | Worker, hours | Commits qualified people to the response |
| Declare resolved | Incident card > Resolve | - | Closes the case when containment is complete |
| Read the report | Report card | - | Cause, losses, costs, containment and an advisory grade |
| Repair damage | Report card > Repair | Asset | Opens the repair or replant action |
| Pay an overdue charge | Incident card | - | Posts the published amount once and shows the next day |

- **Playbook controls:** each step is a named action row showing hands required, time, cost and containment gain - never a generic "Fix it" button; assign hands is a picker of qualified workers grouped by availability with hours bounded to their remaining shift, and a repair asset is a picker from the damaged list.

## Screens and panels

- **Incident card:** kind, location, severity, a containment bar with a percentage, the deadline countdown in hours or days, remaining steps and the next enabling action.
- **Playbook drawer:** a checklist per incident kind - action, cost, hands, time, containment gain and whether it is done; no step is hidden until it is available.
- **Crew strip:** who is qualified, who is assigned, hours left and fatigue, with a clear "1 of 2 hands available" line.
- **Overdue panel:** the published per-day charge, days overdue and the compounding loss estimate, separated into "charged" and "estimated".
- **Report card:** timeline of actions, cash and inventory costs, damage, containment achieved, and a grade labelled "advisory - not a cash result" unless a ledger line matches.
- **Empty state:** "No active incidents. Drills are available from the Incident board if you want to practise a playbook."

## Feedback and consequences

- **Before commitment:** cost, hands, time, containment gain (an estimate) and the loss if this step waits a day.
- **After commitment:** containment percentage, the ledger posting and any inventory or structure effect.
- **Warnings:** deadline today, containment stalled, not enough qualified hands, a second incident open at once.
- **Never hide:** that the grade is advisory, that the loss is an estimate until Night settles it, or which asset the incident damaged.
- **Always separate:** the published overdue charge from the estimated compounding loss.

- **Deal before commitment:** the response preview shows cost, hands, time, estimated containment gain and the loss if this step waits a day, with "estimated" distinguished from the published overdue charge.
- **In-dialog receipt:** each response stays as a struck-through step with its posted ledger line, and closure keeps the report card in the dialog - timeline, costs, damage, containment and the advisory grade - plus the repair list.

## Progression and unlocks

- **New player:** a drill with one incident kind and one step.
- **First incident:** a fire with a two-step playbook and a clear containment gain.
- **Mid game:** a second kind (spill or flood), a deadline, and an overdue day.
- **Late game:** two incidents at once, limited hands, and a repair backlog.
- **Complexity grows by incident kind and contention, not by new UI:** the same board handles all kinds.

## Failure and recovery

- "This response needs 2 qualified hands and 1 is available." -> free a crew member or wait.
- "The deadline passed. $X posted for one overdue day." -> the overdue panel shows the charge and the next day.
- "This playbook step is already complete." -> the checklist shows it struck through.
- "The incident is uncontained and losses are compounding." -> the card estimates the next day and offers the cheapest effective step.
- "The barn was damaged and usable housing is reduced." -> repair from the report card.
- Every refusal stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Emergency response is a work order with qualified hands, hours and fatigue; the crew strip shows who is assigned and what is skipped.
- Regular chores can be preempted by an incident: the queue shows what was displaced and when it resumes.
- Automated alarms and shut-offs are assets with condition and a manual trigger; a failed alarm is visible before the next incident.

## Accessibility and comfort

- The alarm is never sound-only: a text banner and an icon appear, and sound is opt-in.
- No color-only severity: each incident carries a word ("minor", "serious", "critical") and a number.
- The deadline reads as text ("6 hours to deadline"), not only a shrinking bar.
- Units everywhere: dollars, hours, hands, acres and quantity, with tabular figures.
- Reduced motion removes the alarm pulse; the card is static and still urgent.
- 8th-grade copy; "playbook", "containment" and "overdue" are explained on first use.

- At 360 px the incident card, playbook drawer and crew strip stack with no horizontal overflow; the containment bar carries a text percentage, and step, assign and resolve controls are 44 px targets.
- Axe reports no serious or critical violations with the Incident board and playbook open; severity is a word plus a number, and each step button is named by its action ("Apply foam blanket"), not "Do it".

## Player mental model and learnability

- **Prerequisites:** the student knows a fire spreads, a spill travels and water damages things, and that an emergency has a limited window.
- **Likely misconception:** that any action helps, or that one click resolves an incident. The playbook checklist and the containment gauge correct both: steps are specific and partial.
- **First success:** containing a small fire with two correct steps and seeing the gauge reach 100%.
- **Teaching order:** a drill, then a real incident, then hands contention, then the overdue day, then the report and repair.
- **Safe practice:** drills are free or cheap and never damage the farm; a real incident can be paused in practice mode.

## Usability risks

- **The deadline is read as a soft target** - prevention: countdown on the card and a warning before it lapses; recovery: the overdue charge is shown and the remaining steps stay open.
- **A completed action is repeated** - prevention: steps strike through and the button is disabled; recovery: the journal shows the duplicate attempt and the cost that was not charged.
- **The grade is mistaken for money** - prevention: the grade is labelled advisory until a ledger line matches; recovery: the report shows both the grade and the posted costs.
- **Trust risk - the loss number is an estimate shown like a settled charge** - prevention: "estimated" versus "charged" are visually distinct; recovery: Night settlement reconciles them in the journal.

- **A playbook step is disabled with no visible reason** - prevention: "needs 2 qualified hands - 1 available" is written on the row; recovery: hands can be assigned from the crew strip without leaving the incident.
- **Containment at 100% is read as all damage prevented** - prevention: the report separates contained loss from actual damage and lists the repairs; recovery: the repair list itemises each damaged asset.

## Emotional experience and pacing

- **Before:** a jolt of alarm, then the calm of a checklist.
- **During:** focused triage - hands, cost and time competing.
- **After:** relief when contained; a sober report when not.
- **Peak and ending:** the peak is containment hitting 100% before the deadline; the ending is the report card with the repair list. Remove panic from the numbers: every loss has a cause and a next action.

## Juice and feedback moments

- **Alarm opens** (level 2): the incident card rises with severity and location, once; reduced motion: static card; sound: one urgent but not harsh tone, opt-in.
- **Containment crosses a threshold** (level 2): the gauge advances and the next step unlocks; reduced motion: final percentage; sound: a short rising note, opt-in.
- **Incident resolved** (level 3): the card closes into the report and the damage list appears; reduced motion: final report; sound: a held breath released, opt-in.
- **Overdue charge** (level 1): the ledger line posts with the amount; reduced motion: same; sound: none.

## Open questions

- How frequent should incidents be before they feel random rather than seasonal?
- Should the advisory grade be visible at all if it cannot influence cash?
- Does a two-incident-at-once lesson teach triage or just stress?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Only documented incident kinds open a case, and each kind has distinct playbook steps and costs.
- [ ] Each playbook step is consumed once and the remaining count updates.
- [ ] The deadline and its consequence are visible before it lapses.
- [ ] An overdue day posts the published charge once.
- [ ] Containment changes a real loss or damage value, not only a label.
- [ ] The advisory grade is labelled as such unless a matching ledger line exists.
- [ ] Any value the engine does not publish shows "unavailable", never a guess.

- [ ] No tool name, JSON or incident id on the board; the case reads "Barn fire - hay loft".
- [ ] Every number is bounded and unit-labelled: hands within those available, hours within the shift, dollars and containment %, with the cheapest effective step defaulted.
- [ ] The deal is visible before commitment: cost, hands, time, estimated containment gain and the loss if the step waits.
- [ ] Each step is consumed once and the overdue charge posts once, with the report in-dialog and the grade labelled advisory.
- [ ] 360 px has no horizontal overflow and axe is clean; a test names the duplicate-response guard.

## Core dependencies (out of scope)

- Incident generation, spread and deadlines are engine event rules; the UI displays the case it is given.
- Playbook actions and costs are engine and catalog authority; the UI renders them and never invents a step.
- Containment and per-day losses are engine models; the UI separates charged amounts from estimates.
- Night settlement, the ledger and repairs are engine authority; the UI shows posted values.
