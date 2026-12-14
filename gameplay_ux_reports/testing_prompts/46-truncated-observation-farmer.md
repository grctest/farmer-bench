# Truncated observation - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/46-truncated-observation-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine already ranks alerts, enforces the 25-notice, 200-tool and 12,000-character caps, keeps a 4,000-character floor and records what it dropped; but the dashboard exposes none of that: there is no Signal drill, no budget meter, no truncation line, no reachability pairing, and the tool browsers silently slice at 200 and 300 names.

## What the prompt asks for

- No more than the documented number of critical alerts and deadlines dropped, even when the notice list is deliberately overfilled.
- The enabling tool for a buried critical alert stays inside the 200-name tool cap.
- When more than 25 notices compete, severity and deadline win over insertion order.
- Truncation respects the 12,000-character budget and never cuts below the 4,000-character floor.
- A surviving critical item is always accompanied by the tool that remedies it.
- The student can explain why "I saw a lot of messages" is not "I saw the important one".
- A Signal drill card on the Journal desk with notice chips, a budget meter, a bury control and a critical pin.
- An Inbox and Alerts tab showing the same items unranked for comparison.
- A Manual tool list that shows the 200-name cap and which names survived.
- An AI cockpit day-prompt preview with character count, notice count and a marked truncation line.
- A three-part budget meter: 12,000-character budget, 4,000-character floor, space used, with the 25-notice and 200-tool caps as labels.
- A notice stack where dropped chips are listed below the fold with a reason, never removed silently.
- A critical pin pairing the buried alert with its enabling tool and a reachability check.
- A truncation line marking exactly where the budget cut and what came after.
- An empty state: "No notices yet. Add noise or wait for the day to advance."
- Before commitment: which cap will bite first given the current mix.
- After commitment: kept, dropped and pinned items with a reason per dropped notice.
- A warning when a critical alert is within one item of the cut line.
- Never hide a dropped critical item, a cut tool name, or a truncation below the floor.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Notice cap of 25 ranked by severity and deadline | no | no | partial | The engine trims to the last 25 notices (`prompt.ts:697-703`); the journal shows an unranked slice of 10 (`journal-panel.tsx:346-360`) |
| Alert cap with deadline floor | no | no | partial | `MAX_PROMPT_ALERTS = 25` and an 8-alert deadline floor (`prompt.ts:217-220, 704-736`); `TurnContext.alerts` is the raw engine list (`protocol.ts:1197`) |
| 200-name tool cap | no | partial | no | `MAX_PROMPT_TOOL_NAMES = 200` with alert/deadline/notice tools first (`prompt.ts:212, 324-364`); Manual's browser slices 300 silently (`PlayScreen.tsx:759`) and the tool index slices 200 silently (`tool-index-dialog.tsx:40`) |
| 12,000-character budget | no | no | no | `buildDayPrompt(..., maxObservationChars = 12_000)` (`prompt.ts:494-499`) |
| 4,000-character floor | no | no | no | `MIN_USABLE_PROMPT_CHARS = 4_000` (`session.ts:262`); floor handling in `prompt.ts:375-480, 880-895` |
| Reachability: critical alert paired with its tool | no | no | no | Dropped critical enabling tools are recorded (`prompt.ts:455-460, 477-480`); no UI pairs them |
| Ranked versus raw comparison | no | no | no | Journal tabs show the raw lists (`journal-panel.tsx:78-129`); ranking only happens inside the prompt builder |
| Budget meter | no | no | no | `PromptWindow` carries counts and flags (`prompt.ts:60-99`) but no component renders them |
| Notice stack with dropped reasons | no | no | no | No stack exists; `summaryOf` prints alert text only (`journal-panel.tsx:346-360`; `format.ts:7-14`) |
| Critical pin and reachability check | no | no | no | No component pairs an alert with `enablingTool` outside the suggestion list (`suggestions.ts:291-305`) |
| Truncation line in a prompt preview | no | no | no | The marker is server-side text (`prompt.ts:227-228`); AIScreen has no prompt preview (`AIScreen.tsx:869-1010`) |
| Export the truncation record | no | no | no | The window evidence is folded into transcript entries (`session.ts:643-654`) and is not in the transcript view (`protocol.ts:270-277`) |
| Empty state | no | no | no | No signal surface exists to host it |

Legend: yes = fully served today; partial = some of it is visible or doable, but not the whole requirement; no = nothing in the dashboard serves it.

## Gaps

- The prompt window is computed and discarded from the player's view: `PromptWindow` has `estimatedChars`, `maxPromptChars`, `overflow`, `trimmedSections`, `alertsDropped`, `criticalAlertsDropped`, `droppedCriticalAlertIds`, `droppedDeadlineAlertIds`, `droppedCriticalEnablingTools` and `truncated` (`prompt.ts:60-99`), and `session.ts:643-654` records only two of them in transcript evidence.
- The transcript view erases that evidence: `TranscriptEntryView` carries seq, tick, phase, round, tool calls and error code only (`protocol.ts:270-277`).
- There is no day-prompt preview in the AI cockpit: AIScreen lists jobs, run details, logs and a transcript link (`AIScreen.tsx:869-1010`), and RunDetail's transcript tab shows tool calls and error codes (`RunDetail.tsx:578-648`).
- Ranking is invisible: `selectPromptAlerts` sorts by severity then id and de-duplicates (`prompt.ts:277-294`), while the journal's Alerts tab prints the raw order and only ten entries (`journal-panel.tsx:346-360`).
- Dropped notices are silently gone in the dashboard: the 25-notice trim (`prompt.ts:697-703`) has no counterpart list, even though the server records `trimmedSections`.
- The 200/300 tool slices are silent: `tool-index-dialog.tsx:40` and `PlayScreen.tsx:759` cut the list with no "showing 200 of N" label, while `TurnContext.tools` holds every available tool (`protocol.ts:1213`).
- The critical reachability pairing is absent: enabling tools for dropped critical alerts exist only in the truncated floor payload (`prompt.ts:455-460`), and a player can never see "this alert survived, its tool did not".
- Reduced observability can remove a critical alert before the slice (`prompt.ts:536-551`), and the `unobservableCriticalAlerts` record (`:83-89`) is not surfaced either.
- The floor is a constant with no player-facing explanation; a cut below it is only an `overflow` flag (`prompt.ts:874-917`).
- No saved truncation record exists for replay, so a student cannot compare two floods on the same seed.

## Proposed UX

- **Signal drill** card on the Journal desk: a notice stack of chips, a three-part budget meter, a "bury a critical alert" control, a noise slider (count and severity mix), and a critical pin.
- **Budget meter**: a bar with the 12,000-character budget on the right, the 4,000-character floor marked as a hard line, used space as a fill, and three labels - "notices 18 / 25 · tools 187 / 200 · characters 8,240 / 12,000".
- **Notice stack**: each chip has a severity icon plus word, a deadline and a source; kept chips above the cut line, dropped chips below it with a one-line reason ("dropped: 25 lower-priority notices came first").
- **Critical pin**: one paired row - alert icon, alert sentence, then its enabling tool as a button - with a reachability check that reads "reachable" or names the missing half.
- **Truncation line**: a labelled rule in the assembled preview ("budget cut here at 12,000 characters") with what came after shown collapsed.
- **Raw versus ranked toggle**: the same items in engine order beside the ranked order, so ordering is visibly a decision.
- **Manual tool list strip**: "showing 200 of 214 names - 14 hidden by the prompt cap", with a search that reaches hidden names.
- **AI cockpit prompt preview**: a read-only panel in the transcript tab with character count, notice count, tool count and the truncation marker, at level 0 juice.
- **Empty state**: "No notices yet. Add noise or wait for the day to advance."
- **Primary flow**: open the drill -> read the meter -> generate noise -> bury a critical alert -> confirm the flood -> inspect kept and dropped - fix the severity or trim the noise -> export the record.

## Data and server needs

- Expose `PromptWindow` fields through the protocol (`protocol.ts` types) and the transcript entry view, not just `trimmedSections` and `droppedCriticalAlertIds` (`session.ts:643-654`).
- Add a read-only preview route that calls `buildDayPrompt` for the current session and returns the prompt, the window and a per-notice kept/dropped reason list.
- Publish the ranked alert list and the raw list side by side from `selectPromptAlerts` (`prompt.ts:277-294`).
- Report the tool-name slice (kept, dropped, count) from `visibleToolNames` (`prompt.ts:324-364`) so Manual and the tool index can show it.
- Include `droppedCriticalEnablingTools` and `unobservableCriticalAlerts` (`prompt.ts:76-89, 455-460`) in the drill's record.
- Persist an exported truncation record keyed by session, seed and day so it can be replayed.
- Keep `redactSeeds` (`observation.ts:77`): the record may carry counts and ids, never the seed.

## Accessibility

- Severity is icon plus word ("critical", "warning", "info") plus colour; the truncation line is a text label, not only a rule.
- The meter exposes its numbers as text ("8,240 of 12,000 characters") and the bar is `aria-hidden` decoration.
- The notice stack is keyboard navigable with arrow keys between chips and Enter to inspect; dropped chips are reachable, not hidden from the tab order.
- Long tool names wrap in the inspector rather than truncate; character counts use tabular figures.
- Reduced motion: the meter updates instantly with no fill animation; sound is opt-in and never carries the warning.
- A screen-reader summary reads kept, dropped and pinned counts before the list.

## Player mental model and learnability

- **Prerequisites:** a day produces notices and some notices have a remedy tool.
- **Likely misconception:** "if it was important it would be at the top" - the drill shows order is a ranking decision and that volume can bury a critical item.
- **First success:** burying an alert, seeing it survive with its tool, and finding one low-severity notice that correctly got cut.
- **Teaching order:** notice cap -> severity ordering -> tool cap -> character floor -> reachability pairing.
- **Safe practice:** the drill is a sandbox on a fixed seed; flooding it never changes the farm, and every flood can be cleared.

## Usability risks

- **A critical drop goes unnoticed** - prevention: the summary counts dropped critical items and shows zero or a finding; recovery: the truncation record lists each drop with a reason.
- **The tool survives but the alert does not, or vice versa** - prevention: the critical pin pairs them as one row; recovery: the reachability check names the missing half.
- **Trust risk - the meter looks comfortable while a deadline is cut** - prevention: deadlines remaining are counted separately from characters; recovery: the dropped list sorts by deadline.
- **A truncated item is mistaken for a resolved one** - prevention: truncated items keep their state and a "not resolved" label; recovery: the inbox keeps them visible.

## Emotional experience and pacing

- **Before:** curiosity about how much the day view can hold.
- **During:** rising pressure as the noise grows and the budget shrinks toward the floor.
- **After:** relief and trust when the critical item survives; honest concern when it does not.
- **Peak and ending:** the peak is the moment the critical alert and its tool appear together under the cut line's edge; the ending is the exported truncation record. Remove panic - the drill is reversible.

## Juice and feedback moments

- **Budget meter fills** (level 1): the bar fills with tabular numbers and a quiet warning band; reduced motion: instant width, numbers only; sound: none.
- **Critical item survives** (level 2): the paired row settles with a check and the tool name; reduced motion: static check; sound: one short, low tone, opt-in.
- **Critical item dropped - a finding** (level 3): the row is held amber with the reason and cut position until acknowledged; reduced motion: static held row; sound: none - this must not feel like a reward.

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

## Core dependencies (out of scope)

- Prompt assembly and the truncation policy are engine authority (`buildDayPrompt`, `prompt.ts:494-932`); the UI previews their output and never re-implements the caps.
- Severity and deadline ordering happen in observation building before any cap; the UI cannot reorder its way out of a bad source order.
- Whether the enabling tool exists for a state is decided by the tool registry; the UI can only show presence or absence.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The prompt window is computed and discarded from the player's view: `PromptWindow` has `estimatedChars`, `maxPromptChars`, `overflow`, `trimmedSections`, `alertsDropped`, `criticalAlertsDropped`, `droppedCriticalAlertIds`, `droppedDeadlineAlertIds`, `droppedCriticalEnablingTools` and `truncated` (`prompt.ts:60-99`), and `session.ts:643-654` records only two of them in transcript evidence.
  - The transcript view erases that evidence: `TranscriptEntryView` carries seq, tick, phase, round, tool calls and error code only (`protocol.ts:270-277`).
  - There is no day-prompt preview in the AI cockpit: AIScreen lists jobs, run details, logs and a transcript link (`AIScreen.tsx:869-1010`), and RunDetail's transcript tab shows tool calls and error codes (`RunDetail.tsx:578-648`).
  - Ranking is invisible: `selectPromptAlerts` sorts by severity then id and de-duplicates (`prompt.ts:277-294`), while the journal's Alerts tab prints the raw order and only ten entries (`journal-panel.tsx:346-360`).
  - Dropped notices are silently gone in the dashboard: the 25-notice trim (`prompt.ts:697-703`) has no counterpart list, even though the server records `trimmedSections`.
  - The 200/300 tool slices are silent: `tool-index-dialog.tsx:40` and `PlayScreen.tsx:759` cut the list with no "showing 200 of N" label, while `TurnContext.tools` holds every available tool (`protocol.ts:1213`).
  - The critical reachability pairing is absent: enabling tools for dropped critical alerts exist only in the truncated floor payload (`prompt.ts:455-460`), and a player can never see "this alert survived, its tool did not".
  - Reduced observability can remove a critical alert before the slice (`prompt.ts:536-551`), and the `unobservableCriticalAlerts` record (`:83-89`) is not surfaced either.
  - The floor is a constant with no player-facing explanation; a cut below it is only an `overflow` flag (`prompt.ts:874-917`).
  - No saved truncation record exists for replay, so a student cannot compare two floods on the same seed.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
