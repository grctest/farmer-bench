# Truncated-observation farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/46-truncated-observation-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine already records a full truncation witness and the History desk's Advisor view renders most of it (chars, dropped alerts, critical ids, deadline ids, enabling tools, trim order), and the Journal Notices tab states the engine total, the dropped count and the visible slice; but there is no Signal drill, budget meter, bury control, raw-versus-ranked comparison or tool-name survival list.

## What the prompt asks for

- No more than the documented number of critical alerts and deadlines are dropped when the notice list is deliberately overfilled.
- The enabling tool for a buried critical alert stays inside the 200-name tool cap.
- When more than 25 notices compete, severity and deadline win over insertion order.
- Truncation respects the 12,000-character day-prompt budget and never cuts below the 4,000-character floor.
- A surviving critical item is always accompanied by the tool that remedies it.
- A Signal drill card on the Journal desk: notice chips, a budget meter, a "bury a critical alert" control, and a pinned critical-plus-action row.
- Inbox and Alerts show the same items unranked so the student can compare ranked versus raw.
- Manual's tool list shows the 200-name cap and which names survived.
- The AI cockpit's day-prompt preview shows the assembled prompt, its character count, the notice count and a marked truncation line.
- Before the flood: which cap will bite first, with a projected outcome as estimates.
- After the flood: a summary of kept, dropped and pinned items with a reason per dropped notice, replacing the projection.
- Never hide a dropped critical item, a cut tool name, or truncation below the floor; every dropped item stays in the inbox with its record.
- Learning goal: the student can explain why "I saw a lot of messages" is not "I saw the important one".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Notice cap ranks by severity and deadline | partial | no | no | Engine ranking and the 25-notice trim exist (`prompt.ts:219`, `708-713`); the Journal renders notices in engine order with no severity (`journal-panel.tsx:647-729`) |
| Buried critical alert survives with its tool | partial | no | no | Advisor view lists dropped critical ids and dropped enabling tools (`history-desk.tsx:280-306`), but there is no paired pin or reachability check |
| Tool-name cap survival visible | no | partial | no | `visibleToolNames` enforces 200 (`prompt.ts:213-214`, `324-374`); the tool index only slices its own matches to 200 (`tool-index-dialog.tsx:42`) |
| Character budget and floor shown | partial | no | no | Advisor view shows prompt chars of max and a "cut to floor" badge (`history-desk.tsx:253-278`); no meter, and the 4,000 floor is never shown (`session.ts:298`) |
| Drop reasons per item | partial | no | no | Trim order is a section list ("notices → alerts → transcript", `history-desk.tsx:276-280`; `prompt.ts:696-760`); no per-item reason |
| Raw versus ranked comparison | no | no | no | Only the ranked Alerts tab exists, capped at 10 rows (`journal-panel.tsx:485-542`; `alert-order.ts:43-59`) |
| Signal drill with flood and bury controls | no | no | no | No drill exists; the Journal has only five fixed tabs (`journal-panel.tsx:31`) |
| Day-prompt preview with truncation line | no | no | no | The AI cockpit shows logs and a timeline, not the assembled prompt (`AIScreen.tsx:793-807`; `live-output.tsx`) |
| Summary receipt kept/dropped/pinned | partial | no | no | Prompt budget summary shows largest prompt, turn count and truncated turns (`history-desk.tsx:315-390`) but not kept/dropped per category |
| Fixed seed with replay | no | no | no | The Advisor view is read-only; no replay control exists (`history-desk.tsx:872-874`) |
| Empty state | no | no | no | The Notices tab has "No notices yet. Events appear here as the farm runs." (`journal-panel.tsx:686-689`), not the drill's |
| Dropped items remain inspectable | partial | no | no | Notices tab states the engine total and `noticesDropped` (`journal-panel.tsx:647-682`; `observation.ts:5006-5128`) |

Legend: yes = fully served today; partial = some of it is visible or doable, but not the whole requirement; no = nothing in the dashboard serves it.

## Gaps

- There is no Signal drill. The Journal desk is five tabs - turns, inbox, alerts, deadlines, notices (`journal-panel.tsx:31`) - with no place to generate noise, bury an alert, or read an assembled view.
- The truncation evidence lives in the History desk's Advisor view (`history-desk.tsx:23-27`, `253-390`), two navigations away from the Journal and read-only: it cannot produce a flood or replay one.
- The `PromptWindow` already records `overflow`, `estimatedChars`, `maxPromptChars`, `droppedDeadlineAlertIds`, `unobservableCriticalAlerts` and `trimmedSections` (`prompt.ts:55-95`, `912-948`), but the server projection keeps only a subset (`prompt-budget.ts:66-120`; `protocol.ts:550-602`), and the UI never shows overflow or the floor.
- The 25-notice cap is a bare slice of the last 25 notices (`prompt.ts:708-713`); the Notices tab shows the total and dropped count but no severity mix and no reason per item (`journal-panel.tsx:647-729`).
- Alerts are ranked by severity only (`alert-order.ts:1-59`) and the tab caps at 10 rows (`journal-panel.tsx:485`, `504`), so there is no raw list to compare against and no way to see what ranking did.
- Tool-name survival is invisible: `visibleToolNames` prioritizes enabling tools and expansion tools inside the 200 cap (`prompt.ts:324-374`), but neither the kept nor the cut names are recorded or shown; the tool index's 200 is its own UI slice (`tool-index-dialog.tsx:42`).
- No surface shows the 12,000-character budget or the 4,000-character floor together; they are constants in `prompt.ts:505` and `session.ts:298`.
- A dropped critical alert is not paired with its remedy anywhere; the Advisor view prints ids under separate badges (`history-desk.tsx:280-306`) and the Alerts tab shows enabling tools only for alerts that are still present (`journal-panel.tsx:519-530`).
- There is no fixed-seed replay of a surprising truncation, and no projected-versus-actual summary.

## Proposed UX

- **Signal drill card** at the top of the Journal desk (not a new desk): a compact setup strip, a budget meter, the notice stack, a critical pin and a summary receipt, collapsed to two lines when idle.
- **Budget meter**: a three-part bar for the 12,000-character budget, the 4,000-character floor and the space used, with the 25-notice and 200-tool caps as text labels and "deadlines remaining" as its own number beside the characters.
- **Noise controls**: a bounded count with steppers (default 25), three severity sliders that always total 100% with a remainder readout, and a long-tool-name toggle showing the resulting name.
- **Bury control**: a position picker ("top", "middle", "just below the cut", "last") and an alert picker listing real alerts by title and severity, never a free number.
- **Assembled view**: notice chips with severity icon, deadline and source; dropped chips listed below the fold with a reason and kept in the inbox; the truncation line marked where the budget cut, labelled as text.
- **Critical pin**: the buried alert and its enabling tool as one paired row with a reachable check ("survived with its tool" or "dropped - finding").
- **Raw versus ranked**: a two-column compare in the Alerts tab showing the unranked inbox beside the ranked list, with moved items outlined.
- **Summary receipt** in the dialog after the flood: kept / dropped / pinned counts, the critical outcome, the character count against budget, and "Inspect dropped items" / "Replay".
- **Manual tool list**: a footer in the tool browser reading "200-name prompt cap - N survived, M cut", expandable to the cut names with their domains.
- **AI cockpit**: the Advisor view (or a day-prompt tab) shows the assembled prompt with a character ruler and the truncation line; where the prompt text is not published it says so rather than drawing a fake prompt.
- **Primary flow**: open the Journal -> notice the meter -> add noise -> bury a critical alert -> run the flood -> read the pin and dropped list -> compare raw versus ranked -> replay the fixed seed.

## Data and server needs

- Project the full `PromptWindow` into the turn view: `maxObservationChars`, `maxPromptChars`, `estimatedChars`, `overflow`, `truncated`, `alertsDropped`, `criticalAlertsDropped`, dropped critical and deadline ids, dropped enabling tools and unobservable critical alerts (`prompt.ts:55-95`; today only a subset crosses in `prompt-budget.ts:66-120`).
- Record the kept and cut tool names from `visibleToolNames` (`prompt.ts:324-374`); today only the cap constant exists.
- Publish the cap policy values (25 notices, 25 alerts, 200 tool names, 12,000 chars, 4,000 floor) as named constants the drill can label, not re-derive (`prompt.ts:214-219`, `505`, `708`; `session.ts:298`).
- Attach a reason per dropped notice (which trim step and which cap), not just a section name (`prompt.ts:696-760`).
- Expose the severity mix and source of each notice so the drill can show what ranked above what (`journal-panel.tsx:647-729`).
- The drill's own fixed seed can be shown and replayed locally; the farm run seed stays redacted (`observation.ts:77`).

## Accessibility

- Severity is icon plus word ("critical", "warning", "info") plus colour; the truncation line is a text label, not only a rule.
- The budget meter exposes its numbers as text ("8,240 of 12,000 characters") and the notice stack is a keyboard-navigable list.
- The severity sliders are keyboard-adjustable with values announced; the live character count announces only coarse changes.
- Long tool names wrap rather than truncate in the inspector, and all counts use tabular figures.
- Reduced motion: the meter updates instantly with no fill animation.
- At 360 px the three-part bar keeps its numbers beneath the bar, the critical pin wraps to two lines, and dropped-chip rows are 44 px with the reason always visible, not on hover.

## Player mental model and learnability

- **Prerequisites:** the student knows a day produces notices and that some notices carry a remedy tool.
- **Likely misconception:** "if it was important it would be at the top". The drill shows order is a ranking decision and a critical item can be buried by volume.
- **First success:** burying an alert, seeing it survive with its tool, and finding one low-severity notice that correctly got cut.
- **Teaching order:** notice cap -> severity ordering -> tool cap -> character floor -> reachability pairing.
- **Safe practice:** the drill is a sandbox on a fixed seed; flooding it never changes the farm.

## Usability risks

- **A critical drop goes unnoticed** - prevention: the summary counts dropped criticals and shows zero or a finding; recovery: the truncation record lists each drop with a reason.
- **The tool survives but the alert does not (or vice versa)** - prevention: the critical pin pairs them as one row; recovery: the reachability check names the missing half.
- **Trust risk - the meter looks comfortable while a deadline is cut** - prevention: deadlines remaining are their own number beside characters, and a cut deadline is amber; recovery: the dropped list sorts by deadline.
- **A truncated item is mistaken for a resolved one** - prevention: truncated items keep their state and a "not resolved" label; recovery: the inbox keeps them visible.
- **A cap the engine does not publish reads as unlimited** - prevention: an unknown cap reads "cap unavailable" and the meter shows only the measured value; recovery: the drill links to the engine's policy note.

## Emotional experience and pacing

- **Before:** curiosity about how much the day view can hold.
- **During:** rising pressure as the noise grows and the budget shrinks.
- **After:** relief and trust when the critical item survives; concern when it does not - both honest.
- **Peak and ending:** the peak is the moment the critical alert and its tool appear together under the cut line's edge; the ending is the truncation record. Remove panic: the drill is reversible.

## Juice and feedback moments

- **Budget meter fills** (level 1): the bar fills with tabular numbers and a quiet warning band; reduced motion: instant width, numbers only; sound: none.
- **Critical item survives** (level 2): the paired row settles with a check and the tool name; reduced motion: static check; sound: one short, low tone, opt-in.
- **Critical item dropped - a finding** (level 3): the row is held in amber with the reason and cut position until acknowledged; reduced motion: static held row; sound: none - it must not feel like a reward.

## Open questions

- Is the right default ordering severity, deadline, or a blend - and can a student understand the blend?
- Should the tool cap be shown as a list of names, or only as a count plus the missing remedy?
- Does a visible budget meter teach better than a plain list of kept and dropped items?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A buried critical alert survives with its enabling tool inside the documented caps.
- [ ] No more than the documented number of critical alerts or deadlines are dropped.
- [ ] The 25-notice cap ranks by severity and deadline, not insertion order.
- [ ] Truncation never exceeds the 12,000-character budget or cuts below the 4,000-character floor.
- [ ] Every dropped item is listed with a reason and remains in the inbox.
- [ ] No raw tool name, JSON or internal prompt key appears on the drill surface; a tool is named by its player-facing label and its survival is a word ("survived", "cut").
- [ ] Noise count and severity mix are bounded with visible totals, the character count is unit-labelled with grouped digits, and every projected number is marked as an estimate.
- [ ] The predicted outcome is shown before the flood, and the summary after it replaces the projection.
- [ ] Dropped chips keep their reason in text and stay 44 px targets; severity and truncation are never colour alone.
- [ ] Escape exits the drill and returns focus to the Signal drill card; the fixed seed is shown and replayable.
- [ ] At 360 px the budget meter and notice stack do not overflow horizontally, and an axe scan of the drill reports no serious/critical violations.

## Core dependencies (out of scope)

- Prompt assembly and the truncation policy are engine authority (`buildDayPrompt`, `prompt.ts:502-950`); the UI previews their output and never re-implements the caps.
- Severity and deadline ordering happen in observation building, before any cap - the UI cannot reorder its way out of a bad source order.
- Whether the enabling tool exists for a state is decided by the tool registry; the UI can only show presence or absence.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
