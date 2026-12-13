# Incident-command responder - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/113-incident-command-responder-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported - the engine ships incident kinds with explicit playbooks, per-day losses and deadlines, but the dashboard has no incident surface at all: only an alert line, a generic specialist form and a generic outcome banner stand between the player and a fire.

## What the prompt asks for

- Respond to real incidents: only documented event kinds open a case, and the case shows cause, location, spread and deadline.
- Use a real playbook: each incident kind has distinct actions with distinct costs - no generic "fix it" button.
- Act once: each playbook step is consumed once and the remaining-action count falls correctly.
- Contain the loss: containment bounds damage, and an overdue day charges the published amount once.
- Keep evidence honest: a response grade is advisory unless a matching ledger or state change proves it.
- Recover: close the incident, read the report, repair what it damaged.
- Guided surfaces: Incident board on the farmstead map with active-incident card, playbook drawer, crew strip, containment gauge, deadline countdown and post-incident report; urgent suggestion cards; journal and inbox entries for every action and overdue charge.
- Manual: events and emergency-response tool groups - open, respond, assign hands, read the report - with incident and resource pickers.
- AI cockpit: an incident view of each response call, the playbook step consumed, containment before and after, and rejected calls with codes.
- Warnings: deadline today, containment stalled, not enough qualified hands, a second incident open at once.
- Never hide that the grade is advisory, that the loss is an estimate until Night settles it, or which asset the incident damaged.
- Always separate the published overdue charge from the estimated compounding loss.
- Progression: a drill, then a fire, then a second kind and an overdue day, then two incidents at once.
- Accessibility: the alarm is never sound-only, severity is a word plus a number, the deadline is text, units, reduced motion, 8th-grade copy with playbook, containment and overdue explained.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Incident board with active cases | no | no | no | No component or `DeskViews` slice (`protocol.ts:931-962`); incidents live in `state.extendedSystems.incidents` (`emergency-response.ts:107-116`) |
| Open an incident | partial | yes | no | `open_incident` (`emergency-response.ts:23-42`) is an unmapped specialist row (`action-catalog.ts:1250-1264`) |
| Playbook drawer with distinct steps and costs | no | partial | no | Playbooks exist in the engine (`emergency-response.ts:40-158`) but only the raw `remainingActions` string is returned by `get_incident_status` (`:100-118`) |
| Respond once per step, remaining count updates | partial | yes | no | `respond_to_incident` (`emergency-response.ts:47-95`); engine enforces one settlement per step (`engine/emergency-response.ts:439-470`) |
| Containment gauge | no | no | partial | `containmentPct` is returned (`emergency-response.ts:113`) but never rendered |
| Deadline countdown and overdue charge | no | no | partial | `deadlineDay` returned (`emergency-response.ts:415,758`); charge posted at deadline (`engine/emergency-response.ts:607-620`); nothing in the UI |
| Overdue panel separating charged from estimated | no | no | no | No component |
| Crew strip: qualified hands, hours, fatigue | no | partial | no | No incident crew view; `assign_task` (`action-catalog.ts:460-465`) and `workforce-panel.tsx:36-146` cover general crew |
| Post-incident report with advisory grade | no | no | partial | `responseBasis: 'ADVISORY_ONLY'` / `responseScore` in the tool result (`emergency-response.ts:84-93`); no report card |
| Repair damaged assets from the report | partial | partial | no | `repair-machine` mapped (`action-catalog.ts:520-525`); `repair_structure` (`machinery-repair.ts:500`) unmapped; no link from an incident |
| Drills for safe practice | no | no | no | No drill entry point; empty-state text in the prompt is unbuilt |
| Urgent suggestion card for an alarm | partial | partial | no | Alert-derived suggestions (`suggestions.ts:291-305`) only when `enablingTool` is in `availableTool` |
| Journal/inbox entry for each action and charge | partial | partial | partial | Alerts tab (`journal-panel.tsx:346-363`), inbox entries (`protocol.ts:1179-1189`); no incident-specific summary |
| Severity as word plus number, not color | partial | partial | partial | Alert message text carries status and remaining actions (`engine/emergency-response.ts:753`); no severity label |
| Rejected call with code and next action | yes | yes | partial | `outcome-banner.tsx`; `language.ts:3-38` |

Legend: yes = a dedicated, complete surface exists; partial = the capability exists but only through generic forms, records or a fragment; no = nothing in the dashboard.

## Gaps

- No incident desk, board or card anywhere: the Office tabs (`office-dialog.tsx:53-189`) have no incident entry, and `DeskViews` has no incident slice (`protocol.ts:931-962`).
- Incidents are not projected as records, so the generic record browser cannot show them; `get_incident_status` (`emergency-response.ts:100-118`) is the only read path and it is a specialist tool.
- No playbook drawer: the distinct actions and costs in `INCIDENT_PLAYBOOKS` (`engine/emergency-response.ts:40-158`) are flattened into a comma list by `remainingPlaybookActions` (`:289-292`).
- No containment gauge or deadline countdown even though `containmentPct` and `deadlineDay` are on the tool payload (`emergency-response.ts:113,415`).
- No overdue panel: the per-day charge is posted once at the deadline (`engine/emergency-response.ts:607-620`) but the UI never separates `charged` from `estimated compounding`.
- No crew strip: qualified hands, hours and fatigue are not shown against an incident, and `assign_task` is a generic form.
- No report card: the advisory grade is a raw field in the tool result (`emergency-response.ts:84-93`), with no `advisory - not a cash result` label and no damage list.
- No repair link: `repair_structure` is unmapped (`machinery-repair.ts:500`) and no incident names the asset it damaged.
- No drills and no empty state (`No active incidents. Drills are available...`).
- The alarm is only an alert line: the journal alerts tab (`journal-panel.tsx:346-363`) and the overview alert list (`office-dialog.tsx:615-627`) show `summaryOf(alert)` text with no severity, deadline or verb.
- No incident suggestion card unless the enabling tool happens to be available (`suggestions.ts:291-305`).

## Proposed UX

- **Incident board** (a new Office tab): a compact list of open cases first - kind icon, location, severity word and number, containment percent, deadline in hours, remaining steps - then a drill row and a history of closed cases.
- **Incident card** (selected case): `Barn fire · serious 2 · 8 hours to deadline`, a containment bar with `45%` as text, `Steps left: 2 of 3`, and the next enabling action as a button.
- **Playbook drawer**: one checklist per kind - `Evacuate people and animals ($40, 1 hand, done)`, `Call fire service ($20, 30 min)`, `Isolate power and fuel ($15, 1 hand)` - each with cost, hands, time, containment gain and a strike-through when done.
- **Crew strip**: `1 of 2 qualified hands available`, with worker, hours and fatigue; an `Assign hands` verb opens the crew picker.
- **Overdue panel**: two columns - `Charged: $450 (1 day)` and `Estimated next day: $450` - with `Night settlement reconciles the estimate` as a footnote.
- **Report card** after resolution: a timeline of actions, cash and inventory costs, damage list with repair buttons, containment achieved, and the grade labelled `advisory - not a cash result` unless a ledger line matches.
- **Drills**: the empty state offers `Practise a fire drill - free, no damage`.
- Primary flow: alarm -> Incident board -> case -> read deadline -> playbook step -> preview (cost, hands, time, expected containment, loss if it waits) -> confirm -> gauge rises -> resolve -> report -> repair.

## Data and server needs

- A typed `IncidentDeskView` in `protocol.ts`: `incidents[] {id, kind, label, status, locationId, severity, containmentPct, openedDay, deadlineDay, remainingActions[{id, label, costCents, hands, minutes, containmentGain, done}], damagedAssetIds[]}`, `containmentPct`, `overdue {chargedCents, estimatedNextDayCents}`, `reports[] {incidentId, grade, gradeBasis, costsCents, damage[]}`, `drillsAvailable`.
- Map `open_incident`, `respond_to_incident` and `get_incident_status` (`emergency-response.ts:23,47,100`) into `action-catalog.ts` with incident and action pickers and previews.
- `PreviewResult.details`: cost, hands, time, containment gain (labelled estimate) and the loss if the step waits a day.
- Project incidents into `records` or a desk slice so the generic record browser and `liveMetricsFor` can find them; today they only exist in `extendedSystems`.
- Expose the per-day charge and the next day's estimate separately; the charge is a posted ledger amount, the estimate is not.
- Link the damage list to repair tools (`repair_machine` mapped; `repair_structure` needs mapping).

## Accessibility

- The alarm is never sound-only: a text banner and icon appear in the journal tab and the board, and sound is opt-in.
- No color-only severity: each incident carries a word (`minor`, `serious`, `critical`) and a number.
- The deadline reads as text (`6 hours to deadline`), not only a shrinking bar.
- Units everywhere: dollars, hours, hands, acres, quantity, with `tabular-nums`.
- Reduced motion removes the alarm pulse and gauge easing; the card stays urgent through copy and position.
- Keyboard: alert banner -> board row -> playbook step -> confirm; focus trapped in the dialog.
- 8th-grade copy; playbook, containment and overdue added to `glossary.ts`.

## Player mental model and learnability

- **Prerequisites:** a fire spreads, a spill travels, water damages things, and an emergency has a limited window.
- **Likely misconception:** that any action helps, or that one click resolves an incident. The playbook checklist and containment gauge correct both: steps are specific and partial.
- **First success:** containing a small fire with two correct steps and seeing the gauge reach 100%.
- **Teaching order:** a drill, then a real incident, then hands contention, then the overdue day, then the report and repair.
- **Safe practice:** drills are free or cheap and never damage the farm; a real incident can be paused in practice mode.

## Usability risks

- **The deadline is read as a soft target** - prevention: countdown on the card plus a warning before it lapses; recovery: the overdue charge is shown and the remaining steps stay open.
- **A completed action is repeated** - prevention: steps strike through and the button is disabled; recovery: the journal shows the duplicate attempt and the cost that was not charged.
- **The grade is mistaken for money** - prevention: the grade is labelled advisory until a ledger line matches; recovery: the report shows both the grade and the posted costs.
- **Trust risk: the loss number is an estimate shown like a settled charge** - prevention: `estimated` versus `charged` are visually distinct with separate columns; recovery: Night settlement reconciles them in the journal.

## Emotional experience and pacing

- **Before:** a jolt of alarm, then the calm of a checklist.
- **During:** focused triage - hands, cost and time competing.
- **After:** relief when contained; a sober report when not.
- **Peak and ending:** the peak is containment hitting 100% before the deadline (level 3); the ending is the report card with the repair list. Remove panic from the numbers: every loss has a cause and a next action.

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
- [ ] Any value the engine does not publish shows `unavailable`, never a guess.

## Core dependencies (out of scope)

- Incident generation, spread and deadlines are engine event rules; the UI displays the case it is given.
- Playbook actions and costs are engine and catalog authority; the UI renders them and never invents a step.
- Containment and per-day losses are engine models; the UI separates charged amounts from estimates.
- Night settlement, the ledger and repairs are engine authority; the UI shows posted values.
