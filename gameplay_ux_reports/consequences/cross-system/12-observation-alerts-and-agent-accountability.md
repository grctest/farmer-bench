# Observation, alerts and agent accountability - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/cross-system/12-observation-alerts-and-agent-accountability.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the inbox has a real alert row now: severity badge, stable identity, enabling tool, basis and entity-link chips, all passed from the engine record rather than flattened to a message. Ranking and truthful truncation counts also exist. But an alert still has no detail view with progression and consequence, no resolved or ignored review, no year-boundary warning card and no in-game observability picker, and the enabling-tool button can still silently do nothing.

## Since the last report

- **Partly fixed - the complete alert row.** `AlertRow` now renders a severity badge, `kind:id`, the message, the enabling tool, the basis and linked entity chips (`game-ui.tsx:64-136`), and `AlertsTab` feeds it from the record fields (`journal-panel.tsx:762-787`). It still shows no deadline or countdown, no progression and no cost or consequence of inaction.
- **Remains - the enabling tool resolves.** `useToolByName` looks the tool up in the session's action list and silently does nothing when it is absent (`GameScreen.tsx:504-507`); the journal passes that function straight through (`GameScreen.tsx:1037`, `:1088`). Engine references are validated (`observe.ts:458-459`) and the registry is asserted at boot (`dispatcher.ts:415`), so the tool exists in the registry, but availability in this run is a separate gate the row does not show. The suggestion panel does check availability (`suggestions.ts:41-42`, `:418`).
- **Partly fixed - truncation never silently drops a critical alert.** The alerts tab now prints "Showing 10 of N alerts" (`journal-panel.tsx:789-793`) and the deadlines tab prints its own total (`:891-895`). But the footer is text, not a link to the full list, and there is no critical floor beyond severity-first sorting (`alert-order.ts:52-58`).
- **Partly fixed - honest ranking.** `rankOf` reads severity only (`alert-order.ts:37-44`) and the engine's own order is the tiebreak (`:52-58`). Nearest deadline is therefore not a UI guarantee; it holds only if the engine already ordered that way.
- **Remains - duplicates appear once.** `uniqueBy` keeps the first row and drops the rest with no count and no parent row (`alert-order.ts:47-52`). The inbox understates the event count silently.
- **Remains - no alert detail drawer.** Rows are inline in the tab (`journal-panel.tsx:741-796`); there is no sheet or drawer in the file and no "if nothing is done" copy anywhere in the dashboard.
- **Remains - no mark read or resolved state.** There is no read, dismiss or resolved state in the journal; an alert leaves only when the engine feed drops it. The list is derived from `TurnContext.alerts`, so it cannot double-count (`protocol.ts:4729`).
- **Remains - no ignored-path review.** The consequence of ignoring a warning appears only in later state or the finance year-boundary panel (`finance-desk.tsx:1467-1572`); no row keeps its settled outcome.
- **Remains - observability is a run-start setting.** The select lives on the AI setup screen (`AIScreen.tsx:529-535`), the HUD repeats the level and its caveat (`farm-summary.tsx:283-298`, `:371-378`) and Settings only displays it (`SettingsScreen.tsx:130-131`); the session field is `protocol.ts:1101`. There is no in-game picker and no description of what changes per level.
- **Partly fixed - the deadline wall.** The deadlines tab now shows severity, amount, affected count and a per-row tool button (`journal-panel.tsx:823-885`), sorted by `daysUntil` (`:812-819`). It is still a list, not a date-ordered wall with entity links, and it shows only a count of affected ids (`:867-871`), not the ids.
- **Remains - warnings carry across the year.** Finance carryover rows exist (`finance-desk.tsx:1467-1572`) and the integrity desk lists paused or overdue orders carried across the boundary (`integrity-desk.tsx:716-732`), but no carried alert or deadline keeps its action until resolved.
- **Remains - the pinned deadline opens nothing.** It is a `Badge` with a `title` naming the enabling tool (`GameScreen.tsx:864-887`), not a button or link.
- **Partly fixed - a refusal reads as a rule.** `outcome-banner` classifies held codes separately from failures (`outcome-banner.tsx:106-128`, `:416-457`) and `explainCode` supplies plain wording (`language.ts:1064`). But the alert row still prints the raw identity (`game-ui.tsx:92-96`) and offers no retry path on the row.
- **Remains - AI accountability is split.** The structured `DecisionTracePanel` with `explainCode` and `CallRow` exists only in the post-run evidence view (`RunDetail.tsx:668`, `decision-trace-panel.tsx:155`, `:326`), while the live cockpit is a log stream (`components/ai/live-output.tsx`, `components/ai/log-panel.tsx`).
- **Newly found - affected ids are inferred from JSON text.** `AlertsTab` stringifies the whole alert record and substring-matches known record ids (`journal-panel.tsx:778-781` through `office-links.ts:96-111`), even though `AlertObservation.data` is the structured id carrier (`observe.ts:2019-2020`).
- **Newly found - raw tool names still reach the player.** The deadlines tab renders "Open {enablingTool}" (`journal-panel.tsx:872-885`) and the notices tab uses the tool id as the button text (`:958-971`); `game-ui.tsx:103-115` does the same on alert rows.
- **Not reproduced - the `get_elevator_slots` leak.** The only reference is a route table entry (`info-desk.tsx:617`) rendered as the plain label "Inspect the elevator" with a disabled state and reason (`:850-859`). I found no raw tool name on that path this pass; the raw-name issue above remains on journal rows.

## What the prompt asks for

- Every alert is complete: cause, severity, affected ids, progression, deadline and an enabling action.
- The enabling tool resolves; no hint names a tool the player cannot call.
- Ranking is honest: most severe and nearest deadline lead, and truncation never silently drops a critical one.
- No duplicates: the same notice on the same tick appears once.
- A domain refusal reads as a rule with a retry path, never as a broken game.
- Observability is a setting: reduced detail hides noise, not the critical floor.
- Ignored warnings still settle, and the record shows the consequence.
- Warnings and deadlines carry across the year boundary until resolved.
- Inbox rows carry severity, plain title, entity chip, deadline countdown and the enabling action.
- Alert detail carries cause, progression, all affected ids, deadline, action and what happens if nothing is done.
- A deadline wall, a tool hint chip with availability, a truncation footer and a dedupe group.
- A resolved alert keeps its outcome line until reviewed; dismissing does not clear it.
- AI cockpit: the day prompt slice, the ranked alerts, the calls made and the rejected codes.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Complete alert row | partial | partial | partial | `AlertRow` severity, id, message, tool, basis, links `game-ui.tsx:64-136`; no deadline, progression or consequence |
| Enabling tool resolves | partial | partial | partial | Silent lookup `GameScreen.tsx:504-507`; suggestions check availability `suggestions.ts:41-42`; engine validates references `observe.ts:458-459` |
| Honest ranking | partial | partial | partial | Severity rank only `alert-order.ts:37-58`; no deadline term |
| Truncation never drops critical | partial | partial | partial | Rank then slice `journal-panel.tsx:757-758`; footer `:789-793`; no critical floor or full-list link |
| No duplicate notices | partial | partial | partial | Silent dedupe `alert-order.ts:47-52`; no parent row with count |
| Refusal is a rule, not a crash | yes | yes | yes | Held-code split `outcome-banner.tsx:106-128`, `:416-457`; plain code text `language.ts:1064` |
| Observability is a setting | partial | partial | partial | Run-start select `AIScreen.tsx:529-535`; HUD `farm-summary.tsx:283-298`, `:371-378`; display only `SettingsScreen.tsx:130-131` |
| Ignored warning still settles | partial | partial | partial | No ignored-path view; consequence shows only in later state or `finance-desk.tsx:1467-1572` |
| Warnings carry across the year | partial | partial | partial | Deadlines from `TurnContext.deadlines` `protocol.ts:4730`; finance carryover `finance-desk.tsx:1467-1572`; carried orders `integrity-desk.tsx:716-732`; no carried alert card |
| Alert detail drawer | no | no | no | No drawer; rows are inline `journal-panel.tsx:741-796` |
| Deadline wall | partial | partial | no | Sorted list with tool buttons `journal-panel.tsx:812-885`; no date-ordered wall, no entity links |
| AI calls and rejected codes | partial | partial | partial | `DecisionTracePanel` only in RunDetail `RunDetail.tsx:668`; `CallRow` `decision-trace-panel.tsx:326`; live log stream `components/ai/live-output.tsx` |

Legend: yes = shipped and reachable; partial = a readout or one path exists but the flow is incomplete; no = absent from the dashboard.

## Gaps

- No alert detail: a row shows identity, message and a tool, but not cause, progression since the first day, every affected id, the deadline, the cost or what happens if nothing is done (`game-ui.tsx:64-136`).
- `AlertObservation` already carries `data`, `requires`, `remainingActions`, `deadlineDay`, `lossPerDayCents`, `responseScore` and `confidence` (`observe.ts:2005-2041`), but `TurnContext.alerts` is `readonly unknown[]` (`protocol.ts:4729`) and the UI reads only a handful of keys by name (`journal-panel.tsx:763-777`).
- Deduplication is silent: `orderAlerts` keeps the first row and drops the rest (`alert-order.ts:47-52`), so the inbox understates the event count with no "3 notices folded" parent.
- The enabling tool is not resolved against `context.tools` before it is offered; a tool the run does not allow still renders a button that does nothing (`journal-panel.tsx:872-885`, `GameScreen.tsx:504-507`).
- No "mark read": an alert leaves only by disappearing from the engine feed, and no resolved row keeps its outcome line (`journal-panel.tsx:741-796`).
- No ignored-path view: the player cannot see "you were warned on day 200; the consequence settled on day 214".
- No observability picker in the game and no description of what changes per level; the level is a run-start field shown in the HUD (`farm-summary.tsx:283-298`).
- No year-boundary warning card that carries a deadline and its action into the new year; finance rows and paused orders have their own panels (`finance-desk.tsx:1467-1572`, `integrity-desk.tsx:716-732`).
- The deadline pin in the header opens nothing; it names the tool in a `title` but is not a button (`GameScreen.tsx:864-887`).
- Affected ids are guessed by stringifying the alert and substring-matching record ids (`journal-panel.tsx:778-781`, `office-links.ts:96-111`) instead of reading the structured `data` ids (`observe.ts:2019-2020`).
- AI accountability is split: the live cockpit shows raw logs (`components/ai/live-output.tsx`) while the structured round trace and error explanations live in the post-run evidence view (`RunDetail.tsx:668`).
- An alert without a published severity shows no badge at all (`game-ui.tsx:86-91`); the prompt asks for "severity not reported" rather than silence.

## Proposed UX

- **Keep one inbox** (the journal alerts tab) and make each row complete rather than adding a second notification centre: severity icon, plain title, entity chip, deadline countdown, enabling action and a resolved outcome line.
- **Row opens a detail drawer** (sheet, not a new desk): Cause, "Since day N" progression, affected ids as chips from `data`, deadline date and day count, cost, "If nothing is done" in one sentence, then one primary action with its prerequisite when blocked.
- **Dedupe group:** repeated notices for one event collapse under a parent row with a count; expanding shows each tick's line. The engine count stays visible.
- **Truncation footer** on the alerts tab, matching the notices footer and linking to the full list: "3 more alerts today - open the full list", never silence.
- **Tool hint chip:** available / needs a prerequisite (named and linked) / expired (with the last day it could act). An unavailable tool keeps its row and its reason instead of vanishing.
- **Resolved rows stay** with their outcome and day until reviewed; "Review what settled" opens the journal record for the consequence, not a toast.
- **Observability card** in the Handbook/Settings: full, noisy, delayed and missing, each with a plain description of what changes; the critical floor is stated on every level. The run's current level stays a badge in the HUD.
- **Year-boundary card** in the journal at rollover: carried deadlines and warnings with their entity and action, each dismissible only by resolving it.
- **AI cockpit:** one line per call in the turn summary - tool, verdict, the alert it produced, and the rejected code with its plain explanation; reuse `DecisionTracePanel`'s `CallRow` and `explainCode` rather than duplicating the mapping (`decision-trace-panel.tsx:155`, `:326`).
- **Primary flow:** notice a badge or a journal line -> open the row -> read cause, ids, deadline and consequence -> run the enabling action or open the entity -> see the row resolve only when the state changes -> review the digest at the end of the day.
- **Progressive disclosure:** the inbox row is one line; the detail is one drawer; the technical code and the affected-ids list are the last layer. No wall of red.

## Data and server needs

- Project a typed `AlertView` from `AlertObservation` rather than `unknown[]`: id, kind, message, severity, `data` ids, `deadlineDay`, `lossPerDayCents`, `requires`, `enablingTool`, `remainingActions`, resolution state and settled outcome (`observe.ts:2005-2041`, `protocol.ts:4729`).
- `DeadlineObservation` already publishes `dueYearIndex`, `dueDay`, `daysUntil`, `amountCents`, `severity`, `affectedIds`, `enablingTool` and `replantTool` (`observe.ts:2072-2093`); the inbox should show affected ids, not only their count (`journal-panel.tsx:867-871`).
- Resolution must be an engine outcome record, not the absence of a row; the UI cannot infer "resolved" from disappearance.
- Tool availability is already in `TurnContext.tools` (`ToolView`, `protocol.ts:1108-1120`); the row should resolve the hint against it before rendering a button.
- Observability is already in `SessionView` (`protocol.ts:1101`) and `ConfigView` (`protocol.ts:135`); the settings card only describes it unless the run allows changing it.
- AI provenance needs transcript entry ids joinable to the alerts they produced; `TranscriptObservation` already carries `toolCalls`, `errorCode` and `tick` (see `observe.ts:2124-2189`).
- The notice totals already exist (`noticeCount`, `noticesDropped`, `actionableNotices`, `protocol.ts:4731-4736`); the alerts tab needs the same truthful total and dropped count.

## Accessibility

- Keyboard path: deadline pin or journal tab -> inbox -> alert row -> detail drawer -> action; focus returns to the row on close, and severity order is stable.
- Severity, deadline and resolution are icon plus text plus number, never colour alone; `RiskBadge` already pairs a level word with tone (`game-ui.tsx:37-45`).
- Deadlines read as both a date and a day count, with tabular figures; late is a word, not only a red number (`journal-panel.tsx:840-852`).
- Reduced motion: alert arrival is a static row, never a shake or a pulse; the countdown updates as text.
- Titles are plain 8th-grade language with the technical code one layer down in the detail, following the `explainCode` split (`language.ts:1064`).
- At 360 px an inbox row wraps title, entity chip and countdown without horizontal scroll, and the deadline wall is one column.
- Alert rows and their action buttons are at least 44 px; axe should report no serious or critical violations on the inbox and the detail drawer. Not re-run this pass (no test execution allowed).

## Player mental model and learnability

- **Prerequisites:** a warning is information, not a fix, and a consequence can arrive after the warning.
- **Likely misconception:** "No alert means no problem, and dismissing an alert fixes it." The correction: the bell only reports what the engine knows, and an alert resolves only when the state does.
- **First success:** acting on one alert early and watching it clear.
- **Teaching order:** one alert -> deadline -> folded list -> refusal versus crash -> reduced observability -> carried deadline.
- **Safe practice:** practice mode with reduced stakes and the full inbox always available.

## Usability risks

- **Alert fatigue** - prevention: rank by severity and deadline, group duplicates and fold non-critical items with a visible count; recovery: the digest and filters.
- **A critical alert is truncated** - prevention: a critical floor that survives the slice; recovery: the truncation footer links to the full list.
- **A dead tool hint** - prevention: the hint resolves against the run's tool list and is suppressed or flagged when it does not; recovery: the desk action.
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
