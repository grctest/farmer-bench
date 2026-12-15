# Incident-command responder farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/113-incident-command-responder-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Security desk's Incidents card already lists each case with severity, deadline, loss per day and playbook buttons that carry their cost, and the Disaster desk keeps an advisory response recap, but there is no containment gauge, no response preview, no crew strip, no charged-versus-estimated overdue panel, no report card with a repair list and no drill.

## What the prompt asks for

- Only documented incident kinds open a case, and the case shows its cause, location, spread and deadline.
- Each incident kind has distinct playbook actions with distinct costs - no generic "fix it" button.
- Each step is consumed once, and the remaining-action count falls correctly.
- Containment bounds the damage, and an overdue day charges the published amount once.
- A response grade is advisory unless a matching ledger or state change proves it.
- Close the incident, read the report, and repair what it damaged.
- An Incident board with an active-incident card, a playbook drawer, a crew strip, a containment gauge, a deadline countdown and a post-incident report, plus urgent suggestion cards and journal/inbox entries.
- A preview before Confirm: cost, hands, time, expected containment gain (an estimate) and the loss if the step waits a day.
- An in-dialog receipt: each response struck through with its posted ledger line, and closure keeping the report card with timeline, costs, damage, containment and the advisory grade, plus the repair list.
- Warnings for deadline today, stalled containment, not enough qualified hands, and a second incident open.
- Never hide that the grade is advisory, that the loss is an estimate until Night settles it, or which asset was damaged.
- Always separate the published overdue charge from the estimated compounding loss.
- Every refusal in the journal with a plain code and the next valid action.
- Accessibility: the alarm never sound-only, severity as word plus number, deadline as text, units, reduced motion, 8th-grade explanations of playbook, containment and overdue.
- Manual: events and emergency-response groups with incident and resource pickers. AI cockpit: each response call, the step it consumed, containment before and after, and rejected calls with codes.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Incident card with kind, severity, deadline, loss per day | yes | partial | no | `IncidentsCard` (`security-desk.tsx:118-300`); severity badge `:208-222`, deadline and days left `:224-238`, loss per day `:240-252` |
| Distinct playbook steps with costs | yes | partial | no | Option buttons named by action with cost (`security-desk.tsx:255-286`); engine profiles per kind (`emergency-response.ts:38-145`) |
| Step consumed once and remaining count | partial | partial | no | Struck-through list is not rendered; `remainingActions` from `protocol.ts:2381`; duplicate guard in `emergency-response.ts:466-470` |
| Containment gauge | no | no | no | Farm-wide `containmentPct` exists (`emergency-response.ts:117-137`) but is not shown; per-incident score is a percentage text (`security-desk.tsx:242-248`) |
| Deadline countdown as text | yes | partial | no | "deadline day N · N days left · overdue" (`security-desk.tsx:226-235`) |
| Overdue charge separated from estimate | partial | no | no | "unmitigated loss posts each Night past the deadline" (`security-desk.tsx:250-254`); the Night charge is engine-side only (`emergency-response.ts:621-689`) |
| Response preview before Confirm | no | partial | no | Buttons open the generic action form; no dry-run of containment, hands or next-day loss |
| Crew strip: qualified, assigned, hours, fatigue | no | partial | no | Workforce panel lists workers (`workforce-panel.tsx:44-174`); no incident assignment |
| Post-incident report card and repair list | partial | partial | no | Response recap is advisory and lists score/cost/loss (`disaster-desk.tsx:157-223`); no timeline, damage or repair list |
| Advisory grade labelled | yes | no | no | "advisory - no payment and no loss removed" (`disaster-desk.tsx:164-169`); grade itself "not published" (`:172-177`) |
| Repair damaged asset | no | partial | no | No repair entry from an incident; asset repair lives in generic actions |
| Drill entry | no | no | no | No drill tool in the catalog; empty state does not mention one (`security-desk.tsx:161-166`) |
| Suggestion card for an urgent incident | no | no | no | `buildSuggestions` (`suggestions.ts:100`) has no incident branch |
| Journal line per action and overdue charge | partial | partial | partial | Generic outcome banner and Night notices; no incident-specific reconciliation |

Legend: yes = a dedicated, complete surface exists; partial = the capability exists but only through generic records, forms or a fragment; no = nothing in the dashboard.

## Gaps

- No containment gauge: the engine computes a containment fraction per incident (`emergency-response.ts:180-190`) and a farm-wide rate (`:117-137`), but the desk shows only a response score percentage (`security-desk.tsx:242-248`).
- No response preview: the playbook button jumps straight to a generic form, so hands, time, containment gain and the next-day loss are unknown before spending.
- No crew strip: qualified hands, hours left and fatigue are not resolved for the incident; the response relies on a hidden work order.
- No overdue panel: the published per-day charge and the estimated compounding loss are not shown as separate lines, and the Night charge is only a journal notice.
- No report card with a timeline, damage list and repairs; the advisory recap is a different (disaster-aid) surface (`disaster-desk.tsx:157-223`).
- No strike-through of completed steps; a repeated action is prevented only by a generic error.
- No drill, even though drills are the safest teaching tool and the empty state points at nothing (`security-desk.tsx:161-166`).
- No urgent suggestion card, and the alarm is an ordinary list item, not a moment.
- The incident's location is only the id and event id; "Barn fire - hay loft" style naming is absent.

## Proposed UX

- **Incident board** (Security desk, above the yard): the active card - kind and place ("Barn fire - hay loft"), severity as word plus number, a containment bar with a text percentage, the deadline countdown as a sentence, remaining steps and the next enabling action. One card per incident, newest first.
- **Playbook drawer** beside the card: a checklist per kind - action, cost, hands, time, containment gain and a done strike-through. A disabled step says why on the row ("needs 2 qualified hands - 1 available").
- **Crew strip**: qualified, assigned, hours left and fatigue, with "1 of 2 hands available" and an `Assign hands` control that commits hours without leaving the incident.
- **Response preview**: before Confirm, show cost, hands, time, the estimated containment gain and the loss if the step waits a day. "Estimated gain" and "loss if it waits" are visually distinct from the posted overdue charge.
- **Overdue panel**: "Charged: $450 for 1 overdue day" and "Estimated next day: $600 if unmitigated", with the reason for the difference (containment).
- **Report card** after closure: timeline of actions, cash and inventory costs, damage, containment achieved, and a grade labelled "advisory - not a cash result" unless a ledger line matches. The repair list follows, each item linking to the repair action.
- **Drill** entry on an empty board: one incident kind, one step, no damage.
- **Progressive disclosure**: card, then playbook, then crew, then report - one drawer at a time. Never all incidents fully expanded.
- Keep the flood-protection and yard-asset block, but move it under the flood incident rather than beside every incident.

## Data and server needs

- Per-incident containment percentage and the farm-wide rate from `get_incident_status` (`emergency-response.ts:117-137`) in the incident projection (`protocol.ts:2375-2402`).
- Playbook steps need hands required, time, containment gain and a dry-run cost; `remainingActionOptions` today carries only id, label and cost (`protocol.ts:2385-2389`).
- A charged-versus-estimated split for overdue days: the posted charge from the Night settlement (`emergency-response.ts:621-689`) and the model's next-day estimate, both labelled.
- A post-incident report record: actions, costs, damaged assets, containment achieved, advisory grade and its basis, plus the repair options.
- Qualified-hands availability and hours from the worker state, consumed by the incident work order.
- An `open_incident` drill path in the catalog (`emergency-response.ts:23-45`) with a zero-damage drill kind.
- Journal and inbox entries must carry the incident id and the ledger marker so the receipt can reconcile.

## Accessibility

- The alarm is never sound-only: a text banner and an icon, with sound opt-in.
- Severity is a word ("minor", "serious", "critical") plus a number, never colour alone.
- The deadline reads as text ("6 hours to deadline"), not only a shrinking bar.
- Units everywhere: dollars, hours, hands, acres, quantity, with tabular figures.
- Reduced motion removes the alarm pulse; the card stays static and urgent.
- At 360 px the card, playbook and crew strip stack without horizontal overflow; the containment bar carries a text percentage and step, assign and resolve controls are 44 px.
- Axe: the Incident board and playbook are clean, and each step button is named by its action ("Apply foam blanket"), not "Do it".

## Player mental model and learnability

- **Prerequisites:** a fire spreads, a spill travels and water damages things, and an emergency has a limited window.
- **Likely misconception:** that any action helps, or that one click resolves an incident. The checklist and the containment gauge correct both - steps are specific and partial.
- **First success:** containing a small fire with two correct steps and seeing the gauge reach 100%.
- **Teaching order:** a drill, then a real incident, then hands contention, then the overdue day, then the report and repair.
- **Safe practice:** drills are free or cheap and never damage the farm; a real incident can be paused in practice mode.

## Usability risks

- **The deadline is read as a soft target** - prevention: countdown on the card and a warning before it lapses; recovery: the overdue charge is shown and the remaining steps stay open.
- **A completed action is repeated** - prevention: steps strike through and the button disables; recovery: the journal shows the duplicate attempt and the cost that was not charged.
- **The grade is mistaken for money** - prevention: the grade is labelled advisory until a ledger line matches; recovery: the report shows both the grade and the posted costs.
- **Trust risk: the loss number is an estimate shown like a settled charge** - prevention: "estimated" and "charged" are visually distinct; recovery: Night settlement reconciles them in the journal.
- **A playbook step is disabled with no visible reason** - prevention: "needs 2 qualified hands - 1 available" on the row; recovery: hands can be assigned from the crew strip without leaving the incident.
- **Containment at 100% is read as all damage prevented** - prevention: the report separates contained loss from actual damage and lists repairs; recovery: the repair list itemises each damaged asset.

## Emotional experience and pacing

- **Before:** a jolt of alarm, then the calm of a checklist.
- **During:** focused triage - hands, cost and time competing.
- **After:** relief when contained; a sober report when not.
- **Peak and ending:** the peak is containment hitting 100% before the deadline; the ending is the report card with the repair list. Remove panic from the numbers - every loss has a cause and a next action.

## Juice and feedback moments

- **Alarm opens** (level 2): the incident card rises once with severity and location; reduced motion: static card; sound: one urgent but not harsh tone, opt-in.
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
