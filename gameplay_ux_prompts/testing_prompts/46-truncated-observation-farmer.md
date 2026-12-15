# Truncated-observation farmer - gameplay UX prompt

> Adapted from `prompts/testing_prompts/46-truncated-observation-farmer.md`. Focus: the Guided Farm drill where a student floods the day view with noise and checks that a buried critical alert and its remedy still survive the budget.

## Player fantasy

You are the farmer who wakes to a hundred small notices and one real emergency buried at the bottom. The fantasy is *signal discipline*: you pile on the noise yourself, then watch the day view keep the one alert that matters and the tool that fixes it - and you can prove which item was dropped, if any.

## Goals

- **Alert ceiling:** no more than the documented number of critical alerts and deadlines are dropped, even when the notice list is deliberately overfilled.
- **Tool budget:** the enabling tool for a buried critical alert stays inside the 200-name tool cap.
- **Notice cap:** when more than 25 notices compete, severity and deadline win over insertion order.
- **Character floor:** truncation respects the 12,000-character day-prompt budget and never cuts below the 4,000-character floor.
- **Reachability:** a surviving critical item is always accompanied by the tool that remedies it.
- **Learning goal:** the student can explain why "I saw a lot of messages" is not the same as "I saw the important one".

## Where it appears

- **Guided Farm:** a new **Signal drill** card on the Journal desk. It shows the day view as a stack of notice chips with a budget meter, a "bury a critical alert" control, and a pinned row for the critical item and its enabling action. The Inbox and Alerts tab show the same items unranked so the student can compare ranked versus raw.
- **Manual:** the tool list panel shows the 200-name cap and which names survived truncation for the current state.
- **AI cockpit:** the day-prompt preview shows the assembled prompt with its character count, the notice count and a marked truncation line.

## Core loop

1. **Notice** the budget meter: characters used, notices shown, tools shown.
2. **Choose** how much noise to generate (many low-severity notices, long tool names, duplicate alerts).
3. **Confirm** the flood; the preview warns that a critical item will be buried.
4. **See** the assembled view: which notices survived, which were cut, and whether the critical alert and its tool survived.
5. **Inspect** a dropped item's record and either raise its severity or shorten the noise; a silently dropped critical item is pinned as a finding.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Generate notice noise | Signal drill | count, severity mix | Fills the notice list past the cap |
| Bury a critical alert | Signal drill | alert, position | Places a high-severity alert at the end |
| Inspect the assembled view | Signal drill | - | Ranked notices, tools and character count |
| Check the enabling tool | Signal drill | critical alert | Tool present or absent, with its name |
| Compare raw versus ranked | Alerts tab | - | Unranked inbox beside the ranked view |
| Export the truncation record | Signal drill | - | Saved view for replay |

- Noise count is a bounded whole number (0 to the drill's maximum) with steppers and a default of 25, and the severity mix is three bounded sliders (critical / warning / info) that always total 100%, shown as percentages with a remainder readout.
- The bury control is a position picker ("top", "middle", "just below the cut", "last") rather than a free number, and the alert picker lists real alerts by title and severity; the tool-name length field is bounded and shows the resulting name.
- The drill runs on a fixed seed, shown in the footer with a "replay this flood" action, so a surprising result is reproducible.

## Screens and panels

- **Budget meter:** a three-part bar for the 12,000-character budget, the 4,000-character floor and the space actually used, with the 25-notice and 200-tool caps as labels.
- **Notice stack:** each notice as a chip with severity icon, deadline and source; dropped chips are listed below the fold with a reason, never removed silently.
- **Critical pin:** the buried alert and its enabling tool as one paired row, with a "reachable" check.
- **Truncation line:** a marker in the prompt preview showing exactly where the budget cut, and what came after.
- **Empty state:** "No notices yet. Add noise or wait for the day to advance."

## Feedback and consequences

- **Before commitment:** the drill explains which cap will bite first (notices, tool names or characters) given the current mix.
- **After commitment:** a summary of kept, dropped and pinned items, with a reason per dropped notice.
- **Warnings:** a critical alert within one item of the cut line is highlighted before it is dropped.
- **Never hide:** a dropped critical item, a cut tool name, or a truncation that went below the floor - each is shown with its consequence and the next action.
- **Deal visible before commitment:** the drill footer predicts the outcome before the flood runs - "projected: 31 notices, ~11,400 chars, 1 critical at risk, remedy tool survives" - with projected numbers labelled as estimates.
- **In-dialog receipt:** after the flood, a summary card stays in the dialog: kept / dropped / pinned counts, the critical outcome ("survived with its tool" or "dropped - finding"), the character count against budget, and "Inspect dropped items" / "Replay".

## Progression and unlocks

- **New player:** three notices and one alert; the lesson is simply that ranking exists.
- **Mid game:** the notice cap and tool cap become adjustable in the drill, and deadlines enter the mix.
- **Later:** the full flood with long tool names, duplicate alerts and a buried emergency, plus replay of the saved truncation record.

## Failure and recovery

- "This critical alert was dropped because 25 lower-priority notices came first. Raise its severity or trim the noise." -> severity control.
- "The tool that fixes this alert was cut at the 200-name cap. Shorten the tool list or pin the remedy." -> tool list.
- "The prompt went below the 4,000-character floor. Reduce the flood." -> drill settings.
- "This item was truncated, not resolved." -> the alert stays in the inbox with its record.
- Every dropped item stays in the truncation record with its reason and the next valid action.

## Workers and automation

Automation does not get a bypass: a worker-generated notice competes for the same budget as a player one. The crew panel shows which notices came from crew or automation, and a critical crew alert is pinned exactly like a player alert.

## Accessibility and comfort

- Severity is an icon plus a word ("critical", "warning", "info") plus color; the truncation line is a text label, not only a rule.
- The notice stack is keyboard navigable and the budget meter exposes its numbers as text ("8,240 of 12,000 characters").
- Long tool names wrap rather than truncate in the inspector, and the character count is tabular.
- Reduced motion: the meter updates instantly with no fill animation; sound is opt-in.
- Keyboard path: the severity sliders are keyboard-adjustable with their values announced, the notice stack is a focusable list where each dropped chip exposes its reason, and the character count is a live region announced only on coarse changes.
- At 360 px the three-part budget bar keeps its numbers as text beneath the bar (never inside it), the critical pin wraps to two lines, and dropped-chip rows are 44 px with the reason always visible, not on hover.

## Player mental model and learnability

- **Prerequisites:** the student knows a day produces notices and that some notices have a remedy tool.
- **Likely misconception:** "if it was important it would be at the top". The drill exists to show that order is a ranking decision, and that a critical item can be buried by volume.
- **First success:** burying an alert, seeing it survive with its tool, and finding one low-severity notice that correctly got cut.
- **Teaching order:** notice cap -> severity ordering -> tool cap -> character floor -> reachability pairing.
- **Safe practice:** the drill is a sandbox on a fixed seed; flooding it never changes the farm.

## Usability risks

- **A critical drop goes unnoticed** - prevention: the summary counts dropped critical items and shows zero or a finding; recovery: the truncation record lists each drop with a reason.
- **The tool survives but the alert does not (or vice versa)** - prevention: the critical pin pairs them as one row; recovery: the reachability check names the missing half.
- **Trust risk - the meter looks comfortable while a deadline is cut** - prevention: the meter shows deadlines remaining separately from characters; recovery: open the dropped list sorted by deadline.
- **A truncated item is mistaken for a resolved one** - prevention: truncated items keep their state and a "not resolved" label; recovery: the inbox keeps them visible.
- **The budget meter looks comfortable while a deadline is cut** - prevention: the meter shows deadlines remaining as their own number beside characters, and a cut deadline is amber; recovery: the dropped list sorts by deadline.
- **A cap value the engine does not publish reads as unlimited** - prevention: an unknown cap reads "cap unavailable" and the meter shows only the measured value; recovery: the drill links to the engine's policy note.

## Emotional experience and pacing

- **Before:** curiosity about how much the day view can hold.
- **During:** a rising sense of pressure as the noise grows and the budget shrinks.
- **After:** relief and trust when the critical item survives, concern when it does not - both honest.
- **Peak and ending:** the peak is the moment the critical alert and its tool appear together under the cut line's edge; the ending is the truncation record. Remove panic: the drill is reversible.

## Juice and feedback moments

- **Budget meter fills** (level 1): the bar fills with tabular numbers and a quiet warning band; reduced motion: instant width, numbers only; sound: none.
- **Critical item survives** (level 2): the paired row settles with a check and the tool name; reduced motion: static check; sound: one short, low tone, opt-in.
- **Critical item dropped - a finding** (level 3): the row is held in amber with the reason and the cut position until acknowledged; reduced motion: static held row; sound: none - this must not feel like a reward.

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
- [ ] Noise count and severity mix are bounded with visible totals, the character count is unit-labelled with grouped digits, and every projected number is marked as an estimate; an unpublished cap reads "unavailable", not 0.
- [ ] The predicted outcome (notices, characters, critical at risk) is shown before the flood runs, and the summary after it replaces the projection rather than sitting beside it.
- [ ] Dropped chips keep their reason in text and stay 44 px targets; severity and truncation are never colour alone.
- [ ] Escape exits the drill and returns focus to the Signal drill card; the fixed seed is shown and replayable.
- [ ] At 360 px the budget meter and notice stack do not overflow horizontally, and an axe scan of the drill reports no serious/critical violations.
- [ ] A test names the behaviour: overfilling the notice list still keeps a buried critical alert and its enabling tool inside the caps, and the summary counts zero dropped criticals.

## Core dependencies (out of scope)

- Prompt assembly and the truncation policy are engine authority (`buildDayPrompt`); the UI previews their output and never re-implements the caps.
- Severity and deadline ordering happen in observation building, before any cap - the UI cannot reorder its way out of a bad source order.
- Whether the enabling tool exists for a state is decided by the tool registry; the UI can only show presence or absence.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
