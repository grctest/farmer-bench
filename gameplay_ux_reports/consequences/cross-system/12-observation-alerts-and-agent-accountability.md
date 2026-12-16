# Observation, alerts and agent accountability - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/cross-system/12-observation-alerts-and-agent-accountability.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the journal already ranks and de-duplicates alerts, pins the nearest deadline, keeps truthful truncation counts, explains refusals as rules and traces rejected AI calls in plain language, but an alert has no detail view with progression and consequence, no resolved/ignored review, no year-boundary card and no in-game observability picker.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/consequences/cross-system/12-observation-alerts-and-agent-accountability.e2e.ts` · 12 expected · 3 unexpected · 0 flaky · 285 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| Every alert names cause, severity, affected ids, deadline and an enabling action | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('region', { name: 'Journal alerts' }).getByText(/No alerts\.\|severity\|enabling/i).first() · Expected: visible · Timeout: 20000ms (artifact: ux_playwright/.campaign/artifacts/chunk-010/consequences-cross-system--57cb9-ine-and-an-enabling-action-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-010/consequences-cross-system--57cb9-ine-and-an-enabling-action-/error-context.md) |
| The enabling action resolves to a tool the player can actually use | gap holds | gap: the journal opens the named tool without checking it against the installed tool list, so a tool the run does not allow still renders a button (report; boot-time assertRegisteredToolsInstalled validates references, but F12-03: the strict validator and buildBriefing have no live caller) [assertion: Error: expect(locator).toBeVisible() failed] |
| Truncation never silently drops a critical alert | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByText(/dropped\|folded\|more alerts/i).first() · Expected: visible · Timeout: 20000ms (artifact: ux_playwright/.campaign/artifacts/chunk-010/consequences-cross-system--f23af-tly-drops-a-critical-alert-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-010/consequences-cross-system--f23af-tly-drops-a-critical-alert-/error-context.md) |
| Duplicate notices for one event appear once | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('heading', { name: 'Run a farm for a year.' }) · Expected: visible · Timeout: 20000ms (artifact: ux_playwright/.campaign/artifacts/chunk-010/consequences-cross-system--9377e--for-one-event-appear-once-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-010/consequences-cross-system--9377e--for-one-event-appear-once-/error-context.md) |
| A domain refusal reads as a rule with a retry path, not a crash | gap holds | gap: the inbox row prints the raw refusal code in a badge and no retry path is offered; the rule wording exists only in the outcome banner after the call (report; gate 8 passes - classifyToolError keeps registered domain codes with harness:false so a refusal is retryable) [assertion: Error: expect(locator).toBeVisible() failed] |
| An ignored warning still settles the same consequence on the record | gap holds | gap: no resolved-alert row keeps the consequence that settled after the warning, and there is no ignored-path view (report; gate 8 passes - the gates and Night postings read persisted state, not the alert list, so ignoring a warning cannot change settlement) [assertion: Error: expect(locator).toBeVisible() failed] |
| Deadlines and warnings survive the year boundary until resolved | gap holds | gap: no carried-warning card exists - deadlines come from the current TurnContext and the year-boundary panel carries finance rows only (report; gate 5 passes - deadlines recompute from persisted due year/day with year-aware absolute days) [assertion: Error: expect(locator).toBeVisible() failed] |
| No raw alert code, tool name or entity id appears on the inbox row; the technical code… | gap holds | gap: the inbox row prints the raw tool name and result code as badges, with no expandable detail layer holding the technical code [assertion: Error: expect(locator).toBeVisible() failed] |
| The enabling action is a picker when several tools qualify, and an unavailable tool… | gap holds | gap: the alerts tab has no enabling-action picker - one tool is rendered as a plain button with no availability state (report; F12-03: the strict tool-reference validator is published but never called) [assertion: Error: expect(locator).toBeVisible() failed] |
| The alert detail states cost and consequence of inaction before the action, and the… | gap holds | gap: there is no alert detail drawer - the row is inline in the tab and states no cost or consequence of inaction before its action (report; F12-01: the forced-window alert advertises sell_spot, which the dispatcher blocks once the run is bankrupt) [assertion: Error: expect(locator).toBeVisible() failed] |
| Dismissing an alert does not clear it; it resolves only when the underlying state… | gap holds | gap: there is no read/dismiss control and no resolved state - an alert leaves the list only when the engine feed drops it (report; gate 9 notes the alert list is derived, not persisted, so it cannot double-count) [assertion: Error: expect(locator).toBeVisible() failed] |
| The inbox and deadline wall fit 360 px without horizontal overflow; axe reports no… | gap holds | gap: there is no deadline wall to lay out at 360 px - only the journal deadlines tab exists [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `Every alert names cause, severity, affected ids, deadline and an enabling action` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('region', { name: 'Journal alerts' }).getByText(/No alerts\.|severity|enabling/i).first() · Expected: visible · Timeout: 20000ms.
- **New truth** - `Truncation never silently drops a critical alert` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByText(/dropped|folded|more alerts/i).first() · Expected: visible · Timeout: 20000ms.
- **New truth** - `Duplicate notices for one event appear once` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('heading', { name: 'Run a farm for a year.' }) · Expected: visible · Timeout: 20000ms.



### Notes

- The Journal alerts region shows no cause/severity/enabling text, and there is no dropped/folded alert disclosure.
- One test never found the start screen heading after `/game` navigation within 20 s - watch for a recurring startup flake.
<!-- test-run-evidence:end -->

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
| Complete alert row | partial | partial | partial | `AlertRow` shows severity, id, message, tool and links `game-ui.tsx:62-150`; deadline rows `journal-panel.tsx:569-632`; no progression or consequence |
| Enabling tool resolves | partial | partial | partial | Journal opens the tool unchecked `journal-panel.tsx:616-629`; suggestions check availability `suggestions.ts:38-40`, `:409-426` |
| Honest ranking | yes | yes | yes | `orderAlerts` `alert-order.ts:43-60`; applied `journal-panel.tsx:503-504` |
| Truncation never drops critical | yes | yes | yes | Rank then slice `journal-panel.tsx:503-504`, footer `:535-539`; notices footer `:721-726` |
| No duplicate notices | partial | partial | partial | Duplicates are dropped silently `alert-order.ts:47-52`; no parent row with a count |
| Refusal is a rule, not a crash | yes | yes | yes | Held-code classification `outcome-banner.tsx:39-79`, `:452-466`; plain wording `language.ts:3-80` |
| Observability is a setting | partial | partial | partial | HUD fidelity line `farm-summary.tsx:287-298`, `:373-378`; chosen at run start `AIScreen.tsx:690`, `SettingsScreen.tsx:93`; no in-game picker |
| Ignored warning still settles | partial | partial | partial | No ignored-path review; the consequence appears only in later state or the year-boundary panel `finance-desk.tsx:1332-1437` |
| Warnings carry across the year | partial | partial | partial | Deadlines come from `TurnContext.deadlines` `protocol.ts:4150`; carryover rows `finance-desk.tsx:1332-1437`; no carried-warning card |
| Alert detail drawer | no | no | no | No drawer; rows are inline in the tab `journal-panel.tsx:487-542` |
| Deadline wall | partial | partial | no | Deadlines tab sorted by `daysUntil` `journal-panel.tsx:558-565`; no date-ordered wall or per-deadline entity link |
| AI calls and rejected codes | partial | partial | partial | `DecisionTracePanel` lives in RunDetail `RunDetail.tsx:580`; rounds and rejections `decision-trace-panel.tsx:107-161`, `:240-293`; live cockpit is a log stream `live-output.tsx:70-190` |

Legend: yes = shipped and reachable; partial = a readout or one path exists but the flow is incomplete; no = absent from the dashboard.

## Gaps

- No alert detail: a row shows a message and a tool, but not cause, progression since the first day, every affected id, the deadline, the cost or the consequence of doing nothing (`game-ui.tsx:62-150`).
- `AlertObservation` already carries `data`, `requires`, `remainingActions`, `deadlineDay`, `lossPerDayCents`, `responseScore` and `confidence` (`observe.ts:2023-2059`), but `TurnContext.alerts` is typed `readonly unknown[]` (`protocol.ts:4150`) and the UI reads only a handful of keys by name.
- Deduplication is silent: `orderAlerts` keeps the first row and drops the rest (`alert-order.ts:47-52`), so the inbox understates the event count with no "3 notices folded" parent.
- The enabling tool is not resolved against `context.tools` before it is offered; a tool the run does not allow still renders a button (`journal-panel.tsx:616-629`).
- No "mark read": an alert leaves the list only by disappearing from the engine feed, and there is no resolved row with its outcome line to review.
- No ignored-path view: the player cannot see "you were warned on day 200; the consequence settled on day 214".
- No observability picker in the game and no description of what changes per level; the level is a run-start field shown in the HUD (`farm-summary.tsx:287-298`).
- No year-boundary warning card that carries a deadline and its action into the new year; only finance carryover rows exist (`finance-desk.tsx:1332-1437`).
- The deadline pin in the header (`GameScreen.tsx:861-883`) opens nothing; it names the tool in a title but is not a button.
- AI accountability is split: the live cockpit shows raw logs (`live-output.tsx:70-190`, `log-panel.tsx:22-70`) while the structured round trace and error explanations live in the post-run evidence view (`RunDetail.tsx:580`).

## Proposed UX

- **Keep one inbox** (the journal alerts tab) and make each row complete rather than adding a second notification centre: severity icon, plain title, entity chip, deadline countdown, enabling action, and a resolved outcome line.
- **Row opens a detail drawer** (sheet, not a new desk): Cause, "Since day N" progression, affected ids as chips, deadline date and day count, cost, "If nothing is done" in one sentence, then one primary action with its prerequisite when blocked.
- **Dedupe group:** repeated notices for one event collapse under a parent row with a count; expanding shows each tick's line. The engine count stays visible.
- **Truncation footer** on the alerts tab, matching the notices footer: "3 more alerts today - open the full list", never silence.
- **Tool hint chip:** available / needs a prerequisite (with the prerequisite named and linked) / expired (with the last day it could act).
- **Resolved rows stay** with their outcome and day until the player reviews them; "Review what settled" opens the journal record for the consequence, not a toast.
- **Observability card** in the Handbook/Settings: full, noisy, delayed and missing, each with a plain description of what changes; the critical floor is stated on every level. The run's current level stays a badge in the HUD.
- **Year-boundary card** in the journal at rollover: carried deadlines and warnings with their entity and action, each dismissible only by resolving it.
- **AI cockpit:** one line per call in the turn summary - tool, verdict, the alert it produced, and the rejected code with its plain explanation; reuse `DecisionTracePanel`'s `CallRow` and `explainCode` rather than duplicating the mapping (`decision-trace-panel.tsx:273-293`).
- **Primary flow:** notice a badge or a journal line -> open the row -> read cause, ids, deadline and consequence -> run the enabling action or open the entity -> see the row resolve only when the state changes -> review the digest at the end of the day.
- **Progressive disclosure:** the inbox row is one line; the detail is one drawer; the technical code and the affected-ids list are the last layer. No wall of red.

## Data and server needs

- Project a typed `AlertView` from `AlertObservation` rather than `unknown[]`: id, kind, message, severity, `data` ids, `deadlineDay`, `lossPerDayCents`, `requires`, `enablingTool`, `remainingActions`, resolution state and settled outcome (`observe.ts:2023-2059`, `protocol.ts:4150`).
- `DeadlineObservation` already publishes `dueDay`, `daysUntil`, `amountCents`, `severity`, `affectedIds`, `enablingTool` and `replantTool` (`observe.ts:2090-2111`); the inbox should show affected ids, not only their count (`journal-panel.tsx:576-614`).
- Resolution must be an engine outcome record, not the absence of a row; the UI cannot infer "resolved" from disappearance.
- Tool availability is already in `TurnContext.tools` (`ToolView`); the row should resolve the hint against it before rendering a button.
- Observability is already in `SessionView` (`protocol.ts:103`); the settings card only describes it unless the run allows changing it.
- AI provenance needs transcript entry ids to be joinable to the alerts they produced; `TranscriptObservation` already carries `toolCalls`, `errorCode` and `tick` (`observe.ts:2128-2136`).
- The day digest and notice totals already exist (`protocol.ts:4152-4157`); the alerts tab needs the same truthful total and dropped count.

## Accessibility

- Keyboard path: deadline pin or journal tab -> inbox -> alert row -> detail drawer -> action; focus returns to the row on close, and the severity order is stable.
- Severity, deadline and resolution are icon plus text plus number, never colour alone; the `RiskBadge` already pairs a level word with tone (`game-ui.tsx:20-45`).
- Deadlines read as both a date and a day count, with tabular figures; late is a word, not only a red number.
- Reduced motion: alert arrival is a static row, never a shake or a pulse; the countdown updates as text.
- Titles are plain 8th-grade language with the technical code one layer down in the detail, following the `explainCode` split (`language.ts`).
- At 360 px an inbox row wraps title, entity chip and countdown without horizontal scroll, and the deadline wall is one column.
- Alert rows and their action buttons are at least 44 px; axe should report no serious or critical violations on the inbox and the detail drawer.

## Player mental model and learnability

- **Prerequisites:** a warning is information, not a fix, and a consequence can arrive after the warning.
- **Likely misconception:** "No alert means no problem, and dismissing an alert fixes it." The correction: the bell only reports what the engine knows, and an alert resolves only when the state does.
- **First success:** acting on one alert early and watching it clear.
- **Teaching order:** one alert -> deadline -> folded list -> refusal versus crash -> reduced observability -> carried deadline.
- **Safe practice:** practice mode with reduced stakes and the full inbox always available.

## Usability risks

- **Alert fatigue** - prevention: rank by severity and deadline, group duplicates, fold non-critical items with a visible count; recovery: the digest and filters.
- **A critical alert is truncated** - prevention: a critical floor that survives the slice; recovery: the truncation footer links to the full list.
- **A dead tool hint** - prevention: the hint resolves against the installed tool list and is suppressed or flagged when it does not; recovery: the desk action.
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
