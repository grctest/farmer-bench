# Incident-command responder - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/113-incident-command-responder-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Farm Office Security tab now renders a bounded Incidents card (kind, status, deadline in days, nominal cash at risk per day, step-share response percent, remaining action ids, flood-protected counts and an empty state) fed by a real `desks.incidents` projection, but the responder surface itself - playbook step detail with costs, per-action controls, a containment gauge, the charged-versus-estimated overdue split, a post-incident report, repair links, crew contention and drills - is still absent.

## What the prompt asks for

- Respond to real incidents: only documented event kinds open a case, and the case shows its cause, location, spread and deadline.
- Use a real playbook: each incident kind has distinct actions with distinct costs - no generic "fix it" button.
- Act once: each playbook step is consumed once and the remaining-action count falls correctly.
- Contain the loss: containment bounds the damage, and an overdue day charges the published amount once.
- Keep evidence honest: a response grade is advisory unless a matching ledger or state change proves it.
- Recover: close the incident, read the report, and repair what the incident damaged.
- Guided surfaces: an Incident board on the farmstead map with active-incident card, playbook drawer, crew strip, containment gauge, deadline countdown and post-incident report; urgent suggestion cards; journal and inbox entries per action and overdue charge.
- Manual: events and emergency-response tool groups - open, respond, assign hands, read the report - with incident and resource pickers instead of free-text ids.
- AI cockpit: an incident view of each response call, the playbook step consumed, containment before and after, and every rejected call with its code.
- Warnings: deadline today, containment stalled, not enough qualified hands, a second incident open at once.
- Never hide that the grade is advisory, that the loss is an estimate until Night settles it, or which asset the incident damaged.
- Always separate the published overdue charge from the estimated compounding loss.
- Progression: a drill, then a fire, then a second kind and an overdue day, then two incidents at once and a repair backlog.
- Accessibility: the alarm is never sound-only, severity is a word plus a number, the deadline is text, units everywhere, reduced motion, 8th-grade copy with playbook, containment and overdue explained.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Incident case list: kind, status, deadline, remaining steps | partial | no | no | `IncidentsCard` (`security-desk.tsx:102-184`, rendered `:405-409`); no location, severity or spread in the slice (`protocol.ts:948-961`) |
| Playbook drawer with step labels, costs and completion state | no | partial | no | Playbooks with labels and costs exist (`emergency-response.ts:40-155`); the card shows bare action ids as chips (`security-desk.tsx:158-169`); the generic form accepts `action` as text (`registry/emergency-response.ts:47-52`) |
| Respond once per step, remaining count updates | partial | yes | no | Engine enforces one settlement per step (`emergency-response.ts:457-465`); no respond control exists on the card |
| Containment gauge | no | no | partial | Per-incident containment is never projected; the read tool returns a farm-wide share of contained incidents (`registry/emergency-response.ts:113`, `emergency-response.ts:762-770`) |
| Deadline countdown and overdue consequence | partial | no | partial | Day-count text `security-desk.tsx:144-149`; Night charge (`emergency-response.ts:619-731`) |
| Overdue panel separating charged from estimated | no | no | no | No component; the card shows only the nominal rate (`security-desk.tsx:150-152`) |
| Crew strip: qualified hands, hours, fatigue | no | partial | no | Generic `assign_task` (`action-catalog.ts:476`); no incident crew view |
| Post-incident report with advisory grade | no | no | partial | Grade only in the respond result (`registry/emergency-response.ts:84-93`); no report card |
| Repair damaged assets from the report | partial | partial | no | `repair_machine` mapped (`action-catalog.ts:536`); `repair_structure` only as a holdings shortcut when available (`holdings-card.tsx:140-155`); no incident damages list |
| Drills for safe practice | no | no | no | No drill tool or entry point anywhere |
| Urgent suggestion card for an alarm | partial | partial | no | Generic alert suggestion without an action id (`suggestions.ts:291-305`), so no Open button (`suggestions-panel.tsx:37-47`) |
| Journal/inbox entry per action and charge | partial | partial | partial | Alert rows (`journal-panel.tsx:376-407`, limit `:374`); inbox entries (`protocol.ts:1203-1213`); the Security log filters out incident notes (`security-desk.tsx:204-206`) |
| Severity as a word plus a number, not colour | partial | partial | partial | Every incident alert is hard-coded `severity: 'high'` (`emergency-response.ts:754`); the card shows a raw status badge (`security-desk.tsx:135-143`) |
| Rejected call with a code and next action | yes | yes | partial | `OutcomeBanner` (`outcome-banner.tsx:212-256`); `PRECONDITION_FAILED` and `RECORD_CAP_EXCEEDED` fall back to generic text (`language.ts:44-50`) |
| Flood-protection evidence | yes | partial | no | Machines and structures counts (`security-desk.tsx:175-180`) from `floodSafe` and `floodProtected` (`observe-views.ts:1750-1758`) |
| Season comparison of incident losses | no | no | no | No history surface; incidents are capped at 12 and never archived (`emergency-response.ts:161`) |

Legend: yes = a dedicated, complete surface exists; partial = the capability exists but only through generic forms, records or a fragment; no = nothing in the dashboard.

## Gaps

- No playbook drawer: the card lists ids only, while `INCIDENT_PLAYBOOKS` already carries each step's label and cost (`emergency-response.ts:40-155`); no projection publishes them, so the player cannot see what `sandbag` costs before committing.
- No per-action control: the remaining-step chips are plain spans (`security-desk.tsx:158-169`), and the Security desk's quick-action filter (`:15,219-230`) does not match `respond_to_incident`, so the only route is More tools (`GameScreen.tsx:1074-1082`) with a free-text action field.
- No containment gauge: the slice has no containment field (`protocol.ts:949-957`), and the read tool's `containmentPct` is the share of incidents already contained (`emergency-response.ts:762-770`), not the per-incident loss containment used at Night (`:176-185,684-686`).
- No overdue panel: `lossPosted`, `lastLossDay` and `lossCount` exist on state (`emergency-response.ts:313-316`) but are not projected; the posted charge is `lossPerDayCents x (1 - containment x 0.75) x compoundFactor` (`:684-686`) while the card prints the nominal rate (`security-desk.tsx:150-152`).
- Deadline disagreement: the respond result returns `clock.day + deadlineDays` (`emergency-response.ts:550`), while the card, the alert and the Night charge use `openedDay + deadlineDays` (`observe-views.ts:1743`, `emergency-response.ts:643-647,757`); the card's number can differ from the one that costs money.
- Year rollover: days left is `deadlineDay - today` (`security-desk.tsx:127`) with no year index in the slice, while the engine deliberately works in absolute days (`emergency-response.ts:643`).
- Response percent is not the grade: the card shows done/total (`observe-views.ts:1745-1747`), while the advisory grade is computed per call with `responseBasis: 'ADVISORY_ONLY'` when no event is linked (`registry/emergency-response.ts:84-93`); the label `response N%` never says which it is (`security-desk.tsx:153-157`).
- No severity: `IncidentState.severity` (`emergency-response.ts:319`) is dropped by the projection, and the alert is always high (`:754`).
- No report, damage list or repair link: nothing records which asset an incident damaged, and the card has no verb.
- No crew contention: hands, hours and fatigue are not engine fields for incidents at all, so "1 of 2 hands available" cannot be shown honestly yet.
- Empty state offers nothing: `No open incidents...` (`security-desk.tsx:119-123`) with no drill button behind it.
- Contained incidents remain listed while the empty state speaks of "open incidents" (`security-desk.tsx:121`), and the hazard count filters them out (`observe-views.ts:1714`).
- No season comparison of incident losses; the ledger lines `Unmitigated incident loss: ...` and `Incident response: ...` (`emergency-response.ts:505,691`) have no surface outside replay (`protocol.ts:212`).
- Glossary has no `playbook`, `containment` or `overdue` entry, so the card's key words are undefined for a new player.
- The card's test fixture uses `diesel_spill` and `responding` (`security-desk.test.ts:122-123`), neither of which the engine can emit (`emergency-response.ts:41-154,311`), so the tests do not prove real payloads render.

## Proposed UX

- **Incident board** (own Farm Office tab, not buried under Security): open cases first - kind icon, status word, severity word and number, deadline in days, steps left - then a drill row and a collapsed history.
- **Incident card** (selected case): `Barn or structure fire · serious 2 · 1 day to deadline`, a containment bar whose percent is also text, `Steps left: 2 of 3`, and the next step as a button.
- **Playbook drawer**: one checklist per kind from the playbook - `Evacuate people and animals ($40, done)`, `Call fire service ($20)`, `Isolate power and fuel ($15)` - with cost, done strike-through and the loss if the step waits.
- **Response preview**: cost now (including the 1.5x late multiplier when escalated, `emergency-response.ts:473`), the containment gain, the next-day charge with and without this step, and a confirm.
- **Overdue panel**: two columns - `Charged: $450 (1 day)` and `Estimated next day: $337` - with `Night settlement reconciles the estimate` and a link to the once-keyed posting.
- **Report card** after resolution: action timeline, cash costs, damage list with repair buttons, containment achieved, and the grade labelled `advisory - not a cash result` unless a ledger line matches.
- **Crew strip**: `1 of 2 hands available` only once the engine publishes hands; until then an explicit `unavailable - the engine does not model incident hands`.
- **Drills**: the empty state offers `Practise a fire drill - free, no damage`.
- Primary flow: alarm -> incident board -> case -> read deadline -> step -> preview -> confirm -> gauge rises -> resolve -> report -> repair.

## Data and server needs

- Extend `DeskViews.incidents` (`protocol.ts:948-961`) with `openedDay`, `openedYearIndex`, `severity`, `containmentPct`, `steps: {id, label, costCents, done}[]`, `overdue: {chargedCents, estimatedNextDayCents, lossCount}`, `grade: {score, basis}`, `damagedAssetIds` and `report` - all from `IncidentState` (`emergency-response.ts:305-324`), which already holds most of it.
- Publish the playbook labels and costs (`emergency-response.ts:40-155`) through `projectExternalities` (`observe-views.ts:1729-1749`) instead of ids only.
- Return `costCents` from `respond_to_incident`; the result today omits the charged amount (`registry/emergency-response.ts:84-93`), so no preview or receipt can show it.
- Settle one deadline source: `openedDay + deadlineDays` everywhere, fixing the tool result (`emergency-response.ts:550`).
- Map `open_incident`, `respond_to_incident` and `get_incident_status` into `action-catalog.ts` with incident and playbook-step pickers and previews; today they are only auto-generated specialist rows (`action-catalog.ts:1262-1277`).
- Project incidents into records with `enablingTool`, so `liveMetricsFor` (`record-context.ts:37-64`) and the record browser can show them; they are reachable only as raw ids now (`records.ts:190-249`).
- Add `playbook`, `containment` and `overdue` to the glossary, and a `deadlineDay`/`yearIndex` pair to the card's comparison.
- Link the damage list to `repair_machine` and `repair_structure` (`machinery-repair.ts:500`).

## Accessibility

- The alarm is never sound-only: today the only signal is a text alert row (`journal-panel.tsx:376-407`) with a risk badge from `SEVERITY_LEVEL` (`game-ui.tsx:45-50`); no audio channel exists, so sound opt-in is a future addition, not a setting.
- Severity must be a word plus a number; the alert's hard-coded `high` (`emergency-response.ts:754`) makes the badge meaningless until real severity is projected.
- The deadline reads as text (`security-desk.tsx:144-149`), but hours are not an engine unit - show `unavailable` rather than inventing hours.
- Money and response figures already use `tabular-nums` (`security-desk.tsx:150-157`); days-left text should match, and cents should render as dollars with units everywhere.
- Reduced motion is global (`global.css:216`); the card has no motion to remove, so any added gauge easing must honour it.
- Keyboard: alert -> incident row -> step -> preview -> confirm, with the action dialog's focus trap; the card itself has no focusable control today.
- 8th-grade copy with `playbook`, `containment` and `overdue` defined on first use.

## Player mental model and learnability

- **Prerequisites:** a fire spreads, a spill travels, water damages things, and an emergency has a limited window.
- **Likely misconception:** that any action helps, or that one click resolves an incident; the checklist and the gauge must show that steps are specific and partial.
- **First success:** containing a small fire with two correct steps and seeing containment reach 100%.
- **Teaching order:** a drill, then a real incident, then hands contention, then the overdue day, then the report and repair.
- **Safe practice:** drills are free and never damage the farm; a real incident can be paused in practice mode.

## Usability risks

- **The deadline is read as a soft target, or read wrong** - prevention: one deadline source and a warning before it lapses; recovery: the overdue panel shows the charge and the remaining steps stay open.
- **A completed action is repeated** - prevention: steps strike through and the button disables; the engine already refuses it with `PRECONDITION_FAILED` (`emergency-response.ts:457`), but `explainCode` has no sentence for that code (`language.ts:44-50`); recovery: the journal shows the duplicate attempt and the cost that was not charged.
- **The grade is mistaken for money** - prevention: the grade is labelled advisory until a ledger line matches (`registry/emergency-response.ts:84-93`); recovery: the report shows both the grade and the posted costs.
- **Trust risk: the nominal rate is read as the charge** - prevention: `at risk (nominal)` versus `charged` versus `estimated`, visually distinct; recovery: Night settlement reconciles them and the once-keyed posting is inspectable.
- **Trust risk: the tool's `containmentPct` is read as damage containment** - prevention: rename it to `incidents contained` or publish per-incident containment; recovery: the report shows both.

## Emotional experience and pacing

- **Before:** a jolt of alarm, then the calm of a checklist.
- **During:** focused triage - cost, deadline and steps competing.
- **After:** relief when contained; a sober report when not.
- **Peak and ending:** the peak is containment hitting 100% before the deadline; the ending is the report card with the repair list. Remove panic from the numbers: every loss has a cause and a next action.

## Juice and feedback moments

- **Alarm opens** (level 2): the incident row appears with severity and kind once; reduced motion: static row; sound: one urgent tone, opt-in - not implemented.
- **Containment crosses a threshold** (level 2): the gauge advances and the next step unlocks; reduced motion: final percentage; sound: a short rising note, opt-in.
- **Incident resolved** (level 3): the card closes into the report and the damage list appears; reduced motion: final report; sound: a held breath released, opt-in.
- **Overdue charge** (level 1): the ledger line posts with the amount and a link; reduced motion: same; sound: none.

## Open questions

- Does the Incidents card belong on the Security desk, or does that placement teach players to look for fires under a lock icon?
- Should contained incidents stay in the list, given the empty state speaks only of open ones?
- Is `response N%` worth showing before there is a grade whose basis is labelled, or does it teach a number that means nothing?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Only documented incident kinds open a case, and each kind has distinct playbook steps and costs.
- [ ] Each playbook step is consumed once and the remaining count updates.
- [ ] The deadline and its consequence are visible before it lapses, and the card's deadline equals the one Night charges.
- [ ] An overdue day posts the published charge once.
- [ ] Containment changes a real loss or damage value, not only a label.
- [ ] The advisory grade is labelled as such unless a matching ledger line exists.
- [ ] Any value the engine does not publish shows `unavailable`, never a guess.
- [ ] The Incidents card names each remaining step with its cost and opens the response form prefilled with the incident and the step.

## Core dependencies (out of scope)

- Incident generation, spread, location and deadlines are engine event rules; the UI displays the case it is given.
- Playbook actions and costs are engine and catalog authority; the UI renders them and never invents a step.
- Hands, hours, fatigue and containment gain per step are not modelled for incidents today; the engine must publish them before the crew strip or a gain estimate is honest.
- Containment and per-day losses are engine models; the UI separates charged amounts from estimates.
- Night settlement, the ledger and repairs are engine authority; the UI shows posted values.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-03-observability-operations-spatial.md`): Night desk.
- **Still open:**
  - No playbook drawer: the card lists ids only, while `INCIDENT_PLAYBOOKS` already carries each step's label and cost (`emergency-response.ts:40-155`); no projection publishes them, so the player cannot see what `sandbag` costs before committing.
  - No per-action control: the remaining-step chips are plain spans (`security-desk.tsx:158-169`), and the Security desk's quick-action filter (`:15,219-230`) does not match `respond_to_incident`, so the only route is More tools (`GameScreen.tsx:1074-1082`) with a free-text action field.
  - No containment gauge: the slice has no containment field (`protocol.ts:949-957`), and the read tool's `containmentPct` is the share of incidents already contained (`emergency-response.ts:762-770`), not the per-incident loss containment used at Night (`:176-185,684-686`).
  - No overdue panel: `lossPosted`, `lastLossDay` and `lossCount` exist on state (`emergency-response.ts:313-316`) but are not projected; the posted charge is `lossPerDayCents x (1 - containment x 0.75) x compoundFactor` (`:684-686`) while the card prints the nominal rate (`security-desk.tsx:150-152`).
  - Deadline disagreement: the respond result returns `clock.day + deadlineDays` (`emergency-response.ts:550`), while the card, the alert and the Night charge use `openedDay + deadlineDays` (`observe-views.ts:1743`, `emergency-response.ts:643-647,757`); the card's number can differ from the one that costs money.
  - Year rollover: days left is `deadlineDay - today` (`security-desk.tsx:127`) with no year index in the slice, while the engine deliberately works in absolute days (`emergency-response.ts:643`).
  - Response percent is not the grade: the card shows done/total (`observe-views.ts:1745-1747`), while the advisory grade is computed per call with `responseBasis: 'ADVISORY_ONLY'` when no event is linked (`registry/emergency-response.ts:84-93`); the label `response N%` never says which it is (`security-desk.tsx:153-157`).
  - No severity: `IncidentState.severity` (`emergency-response.ts:319`) is dropped by the projection, and the alert is always high (`:754`).
  - No report, damage list or repair link: nothing records which asset an incident damaged, and the card has no verb.
  - No crew contention: hands, hours and fatigue are not engine fields for incidents at all, so "1 of 2 hands available" cannot be shown honestly yet.
  - Empty state offers nothing: `No open incidents...` (`security-desk.tsx:119-123`) with no drill button behind it.
  - Contained incidents remain listed while the empty state speaks of "open incidents" (`security-desk.tsx:121`), and the hazard count filters them out (`observe-views.ts:1714`).
  - No season comparison of incident losses; the ledger lines `Unmitigated incident loss: ...` and `Incident response: ...` (`emergency-response.ts:505,691`) have no surface outside replay (`protocol.ts:212`).
  - Glossary has no `playbook`, `containment` or `overdue` entry, so the card's key words are undefined for a new player.
  - The card's test fixture uses `diesel_spill` and `responding` (`security-desk.test.ts:122-123`), neither of which the engine can emit (`emergency-response.ts:41-154,311`), so the tests do not prove real payloads render.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
