# Observation, alerts and agent accountability - gameplay UX prompt

> Adapted from `prompts/consequences/cross-system/12-observation-alerts-and-agent-accountability.md`. Focus: whether a player can see what is going wrong, how bad it is, where, by when and what they can do - before it is too late.

## Player fantasy

You want a farm journal that tells you the truth at the right moment. Not a wall of red, not a silent disaster: one ranked line per problem - what happened, where, how bad, how long you have and the exact button that helps. And when you ignore it, you want the game to remember that you were warned, without rubbing it in.

## Goals

- **Every alert is complete:** cause, severity, affected ids, progression, deadline and an enabling action.
- **The enabling tool resolves:** no hint names a tool the player cannot actually call.
- **Ranking is honest:** the most severe and nearest-deadline alerts lead, and truncation never silently drops a critical one.
- **No duplicates:** the same notice on the same tick appears once.
- **Refusals are not crashes:** a domain refusal reads as a rule with a retry path, never as a broken game.
- **Observability is a setting, not an excuse:** reduced detail hides noise, not the critical floor.
- **Ignored warnings still settle:** the consequence prices the same whether or not the player looked.
- **Warnings carry across the year:** a deadline and its action survive the boundary until they resolve.

## Where it appears

- **Guided Farm:** the Journal and Inbox, the alert bell, entity badges, the deadline wall and the alert detail drawer.
- **Manual:** the read tools that mirror engine truth, each labelled with its basis - brief.
- **AI cockpit:** the day prompt slice, the ranked alerts, the calls made, and the rejected codes - brief.

## Core loop

1. **Notice** a badge, a bell count or a journal line.
2. **Choose** the alert by severity and deadline, not by which is loudest.
3. **Confirm** what it wants: open the entity, read the cause, check the action.
4. **See** the alert resolve only when the underlying state changes.
5. **Review** the digest at the end of the day to catch what was folded.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open alert | Bell, badge, inbox | Alert id | Cause, severity, ids, deadline and action |
| Jump to entity | Alert detail | Entity link | Opens the herd, field, lot or machine |
| Run enabling action | Alert detail | Listed tool | Starts the same action as the desk |
| Filter | Inbox | Desk, severity, resolved | Narrows the list without hiding critical alerts |
| Mark read | Inbox row | None | Keeps the alert until it resolves |
| Open deadline wall | Journal tab | None | All named deadlines in date order |
| Read folded alerts | Digest footer | Day | The full list that was truncated in the slice |
| Review ignored path | Resolved alert | None | Shows the consequence that settled after the warning |
| Open enabling action | Alert detail | Tool picker when several tools qualify, each with its availability | Runs the same action as the desk; an unavailable tool is grouped with its reason |
| Set observability | Settings | Level picker (full / noisy / delayed / missing) | Describes what changes at each level; the critical floor stays on every level |

## Screens and panels

- **Inbox row:** severity icon, plain title, entity chip, deadline countdown and the enabling action.
- **Alert detail:** cause, progression since the first day, all affected ids, the deadline, the action and what happens if nothing is done.
- **Deadline wall:** named deadlines in date order with their entity and their action.
- **Tool hint chip:** the enabling action with its availability state - available, needs a prerequisite, or expired.
- **Truncation footer:** "3 more alerts were folded today" with a link to the full list, never silence.
- **Dedupe group:** repeated notices for one event collapsed under one parent with a count.
- **Observability setting:** full, noisy, delayed or missing, each with a plain description of what changes.
- **Year-boundary card:** deadlines and warnings carried into the new year.
- **Empty state:** "No alerts. The farm is quiet; the bell stays ready."

## Feedback and consequences

- **Before commitment:** the alert names what the action will and will not fix.
- **After commitment:** the alert moves to resolved only if its condition cleared, and the journal records the action.
- **Never hide:** a severity ranking, a folded alert, an expired action or a refusal code.
- **Refusal copy:** "This is a rule, not a crash: the buyer will not take the lot until the hold expires."
- **Duplicate attempts:** "This notice already exists for this event today; no second fine was posted."
- **Unavailable numbers:** an alert without a published severity says "severity not reported" rather than inventing one.
- **The deal before you commit:** the alert detail states what the action will and will not fix, what it costs and what happens if the deadline passes - all before the action button.
- **Receipt in the dialog:** when the action runs, the alert shows the outcome, the day, the state that changed and whether it resolved or remains, with the journal entry; it does not vanish into the inbox.

## Progression and unlocks

- **New player:** one alert, one action, one resolution.
- **Mid game:** several categories, the deadline wall and the first folded alert.
- **Later:** reduced observability, a dead-hint report and a carried deadline.
- **Mastery:** the player triages by deadline and trusts that nothing critical was hidden.

## Failure and recovery

- "This alert's action is no longer available. It is kept as expired with the last day it could act." -> Open the entity.
- "The tool named here is not installed. The hint is suppressed and the gap is reported." -> Use the desk action.
- "This refusal is a rule, not a crash. You can retry when the hold expires." -> Wait or release.
- "Some alerts were folded today. Open the full inbox to see all of them." -> Open the digest.
- "This warning was ignored. The consequence settled on day 214 and is on the record." -> Review the record.
- "This deadline carried from last year and still applies." -> Open the carried row.
- Every message keeps the alert selected and names the next valid action.

## Workers and automation

- Automation raises the same alerts as a manual action, with the worker or job that caused it.
- A paused job leaves a named blocker alert rather than a silent gap.
- AI-driven days show their alerts in the cockpit with the call that produced each one.

## Accessibility and comfort

- Keyboard path: bell -> inbox -> alert -> action; the inbox keeps a stable severity order.
- Severity, deadline and resolution are icon plus text plus number, never color alone.
- Deadlines read as both a date and a day count; numbers are tabular.
- Reduced motion: alert arrival is a static row, not a shake or a pulse.
- Plain 8th-grade titles with the technical code one layer down in the detail.
- At 360 px an inbox row wraps title, entity chip and countdown without horizontal scroll, and the deadline wall is one column.
- Alert rows and their action buttons are at least 44 px, and axe reports no serious or critical violations on the inbox and the alert detail.

## Player mental model and learnability

- **Prerequisites:** a warning is information, not a fix, and a consequence can arrive after the warning.
- **Likely misconception:** "No alert means no problem, and dismissing an alert fixes it." The correction: the bell only reports what the engine knows, and an alert resolves only when the state does.
- **First success:** acting on one alert early and watching it clear.
- **Teaching order:** one alert -> deadline -> folded list -> refusal versus crash -> reduced observability -> carried deadline.
- **Safe practice:** practice mode with reduced stakes and the full inbox always available.

## Usability risks

- **Alert fatigue** - prevention: rank by severity and deadline, group duplicates and fold non-critical items with a visible count; recovery: the digest and filters.
- **A critical alert is truncated** - prevention: a critical floor that survives the slice; recovery: the truncation footer links to the full list.
- **A dead tool hint** - prevention: the hint resolves against the installed registry and is suppressed or flagged when it does not; recovery: the desk action.
- **Trust risk: a warning arrives with no possible action** - prevention: an alert without a reachable action is marked as a gap, not dressed as advice; recovery: the detail says what is missing.
- **A resolved alert is dismissed before its consequence is read** - prevention: resolved rows keep their outcome line until reviewed; recovery: the ignored-path view shows what settled.
- **The action button is present but blocked by a prerequisite** - prevention: it states the prerequisite ("needs the vet booked") instead of failing later; recovery: the prerequisite links to its own action.

## Emotional experience and pacing

- **Before:** calm watchfulness.
- **During:** focused triage, with the deadline doing the prioritizing.
- **After:** relief when an alert clears; respect when the system admits a warning it could not make actionable.
- **Peak and ending:** the peak is one clear alert that saves something real; the ending is a quiet digest with nothing critical hidden. Remove the feeling of being nagged or blindsided.

## Juice and feedback moments

- **Alert lands** (level 2): the row enters the inbox in rank order with its countdown; reduced motion: static row; sound: one soft bell for critical, none for minor, opt-in.
- **Deadline approaches** (level 2): the countdown tightens to its final day and the row moves up; reduced motion: number updates only; sound: none.
- **Critical survives truncation** (level 1): the critical row stays visible while the footer counts the folded ones; reduced motion: same layout; sound: none.
- **Alert resolves** (level 2): the row settles to resolved with the action and day; reduced motion: instant state; sound: one quiet chime, opt-in.

## Open questions

- What ranking formula keeps a student's attention on the right alert without hiding a slow-burning one?
- How much should reduced observability change the fiction versus only the detail?
- Should a player ever be able to mute a critical alert, and what should happen if they do?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every alert names cause, severity, affected ids, deadline and an enabling action.
- [ ] The enabling action resolves to a tool the player can actually use.
- [ ] Truncation never silently drops a critical alert.
- [ ] Duplicate notices for one event appear once.
- [ ] A domain refusal reads as a rule with a retry path, not a crash.
- [ ] An ignored warning still settles the same consequence on the record.
- [ ] Deadlines and warnings survive the year boundary until resolved.
- [ ] No raw alert code, tool name or entity id appears on the inbox row; the technical code lives one layer down in the detail.
- [ ] The enabling action is a picker when several tools qualify, and an unavailable tool shows its reason instead of disappearing.
- [ ] The alert detail states cost and consequence of inaction before the action, and the journal records the outcome after.
- [ ] Dismissing an alert does not clear it; it resolves only when the underlying state changes.
- [ ] The inbox and deadline wall fit 360 px without horizontal overflow; axe reports no serious or critical violations.

## Core dependencies (out of scope)

- Alert construction, severity ranking and the prompt slice are engine and provider truth; the UI displays them.
- The tool registry and its availability predicates decide which enabling actions exist.
- Observability levels and validity gates are engine configuration; the settings card describes them.
- Settlement and NAV are engine postings; the alert shows the outcome but never recomputes it.
