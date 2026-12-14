# Observation, alerts and agent accountability - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/cross-system/12-observation-alerts-and-agent-accountability.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine already ranks alerts by severity and attaches enabling tools, deadlines and affected ids, and several desks surface them, but the Guided Farm Journal is a flat ten-line text list with no alert detail, no enabling action, no truncation footer, no dedupe group and no deadline wall.

## What the prompt asks for

- Every alert is complete: cause, severity, affected ids, progression, deadline and an enabling action.
- The enabling tool resolves: no hint names a tool the player cannot actually call.
- Ranking is honest: the most severe and nearest-deadline alerts lead, and truncation never silently drops a critical one.
- No duplicates: the same notice on the same tick appears once.
- Refusals read as rules with a retry path, never as a broken game.
- Observability is a setting: reduced detail hides noise, not the critical floor.
- Ignored warnings still settle the same consequence on the record.
- Warnings and deadlines carry across the year boundary until they resolve.
- An Inbox row with severity icon, plain title, entity chip, deadline countdown and enabling action.
- An Alert detail with cause, progression since the first day, all affected ids, the deadline, the action and what happens if nothing is done.
- A Deadline wall, a tool hint chip with availability, a truncation footer, a dedupe group, an observability card and a year-boundary card.
- Duplicate copy: "This notice already exists for this event today; no second fine was posted."

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Alert with severity, ids, deadline and action | no | partial | partial | `journal-panel.tsx:346-362` prints only `summaryOf(alert)`; `observe.ts:1692-1730` carries severity, `enablingTool`, `deadlineDay`, `data` and `lossPerDayCents`; `decision-trace.ts:166` groups cockpit decisions |
| Enabling tool resolves to a usable action | no | partial | no | `suggestions.ts:291-308` splits `enablingTool` and checks `availableTool`, but adds no `actionId`; `makeSuggestion` (`suggestions.ts:50-62`) only emits one when supplied |
| Ranking is honest | partial | partial | partial | `observe-alerts.ts:4065-4075` `alertPriority`; ranked slice `:4038-4040`; the Journal renders the array order but shows no rank or deadline |
| Truncation never drops a critical alert | no | no | no | `journal-panel.tsx:352` and `:370` `slice(0, 10)` with no footer or critical floor; `office-dialog.tsx:375-376` slices to six |
| Dedupe | no | no | no | No dedupe grouping in `journal-panel.tsx`; repeated rows are keyed by message and index at `:355` |
| Refusal is a rule, not a crash | partial | partial | partial | `language.ts:32-38` `explainCode`; `CODE_TEXT` `:3-30`; `journal-panel.tsx:281-343` Inbox shows `refused` badge and code |
| Observability setting | no | no | partial | `AIScreen.tsx:617` and `SettingsScreen.tsx:84` expose provider observability; no farm-journal detail setting |
| Ignored warning still settles | partial | partial | partial | Consequence posts through the engine; the UI has no "you were warned" row (`journal-panel.tsx:364-387` drops enabling tool and severity) |
| Deadlines carry across the year | partial | partial | partial | `DeadlineObservation` (`observe.ts:1759-1780`) has `dueYearIndex`, `affectedIds`, `severity`; `journal-panel.tsx:380-382` shows kind, days and amount only |
| Inbox row with entity chip and action | no | no | no | `journal-panel.tsx:281-343` shows tool badge, done/refused badge, code and text; entity links come from `office-links` text matching at `:313-329` |
| Alert detail drawer | no | no | no | No detail component; `office-dialog.tsx:609-627` is a short overview list |
| Deadline wall | no | no | no | `journal-panel.tsx:364-387` is a flat list; `finance-desk.tsx:1021-1040` lists finance deadlines only |
| Empty state | partial | no | no | "No alerts." / "No deadlines." (`journal-panel.tsx:347-348`, `:365-366`) with no calm framing |

Legend: yes = shipped and reachable; partial = a readout or one path exists but the flow is incomplete; no = absent from the dashboard.

## Gaps

- The Journal drops every structured field except a message string: `summaryOf` (`format.ts:7-14`) returns `message`/`title`/`summary`/`label`/`kind`/`id`, so severity, enabling tool, deadline and affected ids are lost before rendering (`journal-panel.tsx:346-362`).
- No alert-to-entity jump: the Inbox guesses links from text (`office-links` at `journal-panel.tsx:313-329`) instead of using `data` ids that `AlertObservation` already carries (`observe.ts:1706-1707`).
- No enabling action on an alert row: `suggestions.ts:291-308` validates the tool but the suggestion carries no `actionId`, so `SuggestionsPanel` has no Open button for it.
- No critical floor or truncation footer at `journal-panel.tsx:352`; a critical alert can be eleventh and vanish silently.
- No dedupe: the same event repeated across a phase renders as separate rows keyed by `${summaryOf(alert)}-${index}` (`journal-panel.tsx:355`).
- The deadline tab discards `enablingTool`, `severity` and `affectedIds` and prints only kind, days and amount (`journal-panel.tsx:370-382`).
- No observability card in the farm journal; the existing setting is provider-facing (`AIScreen.tsx:617`), not a farm-journal detail level.
- No year-boundary card; carried deadlines are mixed into the same flat list.
- Desk-local alert lists are inconsistent: `animals-desk.tsx:460-480` prints alert lines, `storage-desk.tsx:367-373` prints `code: message` and drops `enablingTool` (`protocol.ts:860-865`), `crop-desk.tsx:1148-1177` prints loss lines, while `manure-desk.tsx:420-426` and `integrity-desk.tsx:219-230` at least join deadlines and alerts.
- No "warned and settled" record: the consequence exists, but the UI never pairs the warning with its settlement.

## Proposed UX

- **Alert bell in the HUD** (`farm-summary.tsx:25-93` currently has no alert affordance): a count badge by severity, keyboard reachable, opening the Inbox on the alerts tab.
- **Inbox row:** severity icon (critical/high/medium), plain 8th-grade title, entity chip (`field F-12`, `machine T-75`, `herd H-3`), deadline countdown ("4 days", "today", "overdue 2 days"), enabling-action button, and a rank number on hover/focus.
- **Alert detail drawer:** cause, first day, progression ("loss 12 bu/ac since day 140"), every affected id as a chip, deadline with date plus day count, the enabling action with availability state, and a plain "if you do nothing" line with the engine's `lossPerDayCents` if published.
- **Deadline wall:** a tab sorted by due date, each row with entity, kind, days, amount and action; year-boundary rows grouped under a "Carried from last year" heading.
- **Truncation footer:** "3 more alerts were folded today - open the full inbox", never silence; critical alerts are never folded.
- **Dedupe group:** repeated notices collapse under one parent with a count and the earliest day.
- **Observability card:** full / compact / critical-only, each with a plain description of what changes; the critical floor is stated as unchangeable.
- **Year-boundary card:** carried warnings and deadlines with their actions.
- **Flow:** badge -> inbox -> detail -> run enabling action -> alert resolves only when the state changes -> digest review at day end.
- **AI cockpit:** one line per alert with the call that produced it and any rejected code (`decision-trace.ts:166-200`); no celebration.

## Data and server needs

- `TurnContext.alerts` and `.deadlines` are `unknown[]` (`protocol.ts:1197-1198`); they should be typed views of `AlertObservation` (`observe.ts:1692-1730`) and `DeadlineObservation` (`observe.ts:1759-1780`) so the UI does not parse messages.
- The tool-availability predicate used by `suggestions.ts:291-308` (`availableTool`) should be exposed on the alert so the hint chip can say available / needs a prerequisite / expired.
- A dedupe key (`eventId` plus tick) is needed from the engine; the UI cannot safely guess duplicates from message text.
- The critical floor needs an engine-published severity, already present (`alertPriority`, `observe-alerts.ts:4065-4075`), plus a bounded slice that guarantees critical rows.
- Storage alerts already carry `enablingTool` (`protocol.ts:860-865`) and should render it rather than drop it at `storage-desk.tsx:367-373`.
- Observability levels are engine configuration (`runner/observability.ts`); the settings card should describe them, not invent them.
- No UI recomputation of fines, NAV or settlement.

## Accessibility

- Keyboard path: bell -> inbox -> alert detail -> enabling action -> back to the same row; stable severity order while focused.
- Severity, deadline and resolution are icon plus text plus number, never colour alone; critical rows use weight and a glyph, not a red flash.
- Deadlines read as both a date and a day count; all numbers tabular.
- Reduced motion: alert arrival is a static row with no shake or pulse; the bell badge updates as a number.
- The digest is a list, not a metaphor; screen-reader announcements are polite for routine alerts and assertive only for a critical one.

## Player mental model and learnability

- **Prerequisites:** a warning is information, not a fix; a consequence can arrive after the warning; dismissing an alert does not clear it.
- **Likely misconception:** "No alert means no problem, and dismissing fixes it." The correction: the bell reports only what the engine knows, and a row resolves only when the state does.
- **First success:** acting on one alert early and watching it clear while the journal records the action.
- **Teaching order:** one alert -> deadline -> folded list -> refusal versus crash -> reduced observability -> carried deadline.
- **Safe practice:** practice mode with reduced stakes, the full inbox always reachable, and no alert muted by default.

## Usability risks

- **Alert fatigue** - prevention: rank by severity and deadline, group duplicates and fold non-critical items with a visible count; recovery: the digest and filters.
- **A critical alert is truncated** - prevention: a critical floor that survives the slice; recovery: the truncation footer links to the full list.
- **A dead tool hint** - prevention: the hint resolves against the installed registry and is suppressed or flagged when it does not; recovery: the desk action.
- **Trust risk: a warning arrives with no possible action** - prevention: an alert without a reachable action is marked as a gap, not dressed as advice; recovery: the detail says what is missing.

## Emotional experience and pacing

- **Before:** calm watchfulness; the farm is quiet and the bell is ready.
- **During:** focused triage, with the deadline doing the prioritising rather than the loudest row.
- **After:** relief when an alert clears; respect when the system admits a warning it could not make actionable.
- **Peak and ending:** the peak is one clear alert that saves something real; the ending is a quiet digest with nothing critical hidden. Remove the feeling of being nagged or blindsided.

## Juice and feedback moments

- **Alert lands** (level 2): the row enters in rank order with its countdown; reduced motion: static row; sound: one soft bell for critical, none for minor, opt-in.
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

## Core dependencies (out of scope)

- Alert construction, severity ranking and the prompt slice are engine and provider truth; the UI displays them.
- The tool registry and its availability predicates decide which enabling actions exist.
- Observability levels and validity gates are engine configuration; the settings card describes them.
- Settlement and NAV are engine postings; the alert shows the outcome but never recomputes it.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - The Journal drops every structured field except a message string: `summaryOf` (`format.ts:7-14`) returns `message`/`title`/`summary`/`label`/`kind`/`id`, so severity, enabling tool, deadline and affected ids are lost before rendering (`journal-panel.tsx:346-362`).
  - No alert-to-entity jump: the Inbox guesses links from text (`office-links` at `journal-panel.tsx:313-329`) instead of using `data` ids that `AlertObservation` already carries (`observe.ts:1706-1707`).
  - No enabling action on an alert row: `suggestions.ts:291-308` validates the tool but the suggestion carries no `actionId`, so `SuggestionsPanel` has no Open button for it.
  - No critical floor or truncation footer at `journal-panel.tsx:352`; a critical alert can be eleventh and vanish silently.
  - No dedupe: the same event repeated across a phase renders as separate rows keyed by `${summaryOf(alert)}-${index}` (`journal-panel.tsx:355`).
  - The deadline tab discards `enablingTool`, `severity` and `affectedIds` and prints only kind, days and amount (`journal-panel.tsx:370-382`).
  - No observability card in the farm journal; the existing setting is provider-facing (`AIScreen.tsx:617`), not a farm-journal detail level.
  - No year-boundary card; carried deadlines are mixed into the same flat list.
  - Desk-local alert lists are inconsistent: `animals-desk.tsx:460-480` prints alert lines, `storage-desk.tsx:367-373` prints `code: message` and drops `enablingTool` (`protocol.ts:860-865`), `crop-desk.tsx:1148-1177` prints loss lines, while `manure-desk.tsx:420-426` and `integrity-desk.tsx:219-230` at least join deadlines and alerts.
  - No "warned and settled" record: the consequence exists, but the UI never pairs the warning with its settlement.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
