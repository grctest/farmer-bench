# Neighbour coffee - gameplay UX prompt

> Adapted from `prompts/plan-prompt/contractors-25-neighbour-coffee.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The student feels the kitchen-table conversation every farmer knows: the neighbour means well, has seen a lot, and is sometimes spectacularly wrong. It is free in cash, but it costs a morning and a cup of coffee.

## Goals

- Teach that "free advice" still costs time: 0.25 owner-hours and a one-day wait.
- Model a low-accuracy, mildly biased source without making it useless or comical.
- Show conflict status honestly: the neighbour is not selling anything.
- Encourage the player to compare sources and to treat a rumour as a hypothesis.
- Make the advice journal the place where the student learns which sources to trust for which questions.

## Where it appears

- **Guided Farm:** the Advisors tray, the kitchen-table advice card and the Today card when a neighbour drops by.
- **Manual:** the Advisors panel, the advice reader, the compare tray and the action palette entry for ask for advice.
- **AI cockpit:** a Neighbour Coffee job card showing the source's accuracy band, owner-hour cost and the model's decision whether to rely on it.

## Core loop

1. **Notice.** A question is open: what to plant, whether to spray, whether to sell.
2. **Choose.** The player opens the Advisors tray and selects the neighbour's card, or the neighbour visits at the start of a day.
3. **Confirm.** The card shows "Free in cash · 0.25 owner-hours · answer tomorrow" before the player asks.
4. **See.** Tomorrow the advice arrives as a short, conversational note with a confidence hint and a "compare with another source" button.
5. **Do next.** The player acts, ignores or waits for a second opinion, and the journal records the outcome.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Ask for advice | Advisor card → Ask | Topic | Queued request costing owner-hours and a one-day wait |
| Read the note | Inbox / Advisors | none | Conversational advice with a confidence hint |
| Compare sources | Note → Compare | Topic | Neighbour, bulletin and paid sources side by side |
| Act on it | Note → Open task | Task | Pre-filled action dialog with the note pinned |
| Ignore it | Note → Dismiss | none | Journal records that it was ignored |
| Review outcomes | Advice journal | Season | Source, advice, decision and result |

- **Ask control:** topic is a picker of the questions the neighbour can answer, and the ask button states the real cost ("Free in cash - 0.25 owner-hours - answer tomorrow") so the morning is never spent invisibly.
- **Pickers over ids:** notes, tasks and journals are opened by topic and date; no note id or tool name appears as a label.
- **Units:** owner-hours are shown as "0.25 owner-hours" with the same format everywhere, and any money or yield figure in a note keeps its unit.

## Screens and panels

- **Advisor tray.** A warm card with the neighbour's name, "free in cash", the owner-hour cost, the lag and a reliability meter labeled "hit or miss".
- **Kitchen-table note.** Short paragraphs in a friendly voice, with a footer that separates fact from opinion ("He says the elevator is paying well — check the board").
- **Compare tray.** The same question answered by neighbour, extension bulletin and paid sources, so the student can see the difference in cost and confidence.
- **Owner-hours bar.** The crew workload bar shows the coffee visit like any other duty.
- **Advice journal.** Each read with the topic, the source, the advice, the decision and the outcome after the fact.
- **Empty state.** "No notes yet" explains the one-day wait.

## Feedback and consequences

- The owner-hour cost is shown before the request, and the day delay is visible as "answer tomorrow".
- The note is clearly labeled as informal advice with an accuracy band.
- The compare tray shows when a free source contradicts a paid one.
- The journal, not the note, judges the source: the student sees the outcome over time.
- Reading advice never silently changes inventory, cash or field state.
- **Ask receipt:** asking ends in an in-dialog confirmation - question, owner-hours spent, the day the answer arrives and where it will appear - so the cost is acknowledged, not assumed.
- **Deal before commitment:** the card shows "free in cash - 0.25 owner-hours - answer tomorrow - usually hit or miss" together before the player asks.

## Progression and unlocks

- Neighbour coffee is available from the first day as the tutorial's gentle introduction to advice.
- The compare tray unlocks after the first paid source is available.
- The source-reliability history unlocks after three reads.

## Failure and recovery

- **No owner-hours left:** the card explains and offers to read it tomorrow.
- **Duplicate read:** the existing note opens, with no second charge.
- **Stale advice:** the note shows its age and a "ask again" action.
- **Advice that turned out wrong:** the journal records it without penalty; it is a learning moment.
- **Unknown topic:** the neighbour says what he does know and offers the closest topic.

## Workers and automation

- The neighbour visit can be scheduled as a morning duty; the automation preview says it will consume 0.25 owner-hours.
- A foreman can be sent to "collect local wisdom" and return notes to the inbox.
- The AI cockpit can run a "should I trust this" job comparing the note with other sources.

## Accessibility and comfort

- The conversational note supports a plain-text mode and screen readers, with the fact/opinion split in text.
- The reliability meter is described in words ("hit or miss"), not just a bar.
- The compare tray reads each source in a stable order with cost and confidence.
- The owner-hour cost uses the same units and formatting across the game.
- The advisor card and note reader are keyboard navigable: focus starts on the topic picker, the note is a readable article with headings, Escape closes the compare tray and returns focus to the card.
- At 360 px the advisor tray, kitchen-table note and compare tray stack in one column with no horizontal overflow; the Ask and Compare buttons are 44 px targets.
- Axe reports no serious or critical violations on the tray with the note open; the reliability meter's accessible name says "hit or miss" in words, matching its visible label.

## Player mental model and learnability

- **Prerequisites:** the student knows a day has owner-hours, that advice arrives later, and where the Advisors tray lives.
- **Likely misconception:** free advice costs nothing. The card states "free in cash · 0.25 owner-hours · answer tomorrow" before the ask.
- **First success:** ask one question on day one, read the note tomorrow, and compare it with the bulletin in the compare tray.
- **Teaching order:** who the neighbour is, the cash-versus-time cost, the one-day wait, the reliability hint, the compare tray, the advice journal.
- **Safe practice:** the tutorial's first question is low-stakes, and ignoring the note costs nothing beyond the morning already spent.

## Usability risks

- **Asking with no owner-hours left** - prevention: the card shows the cost and disables the ask when the crew is spent; recovery: it offers to queue the question for tomorrow.
- **Treating a rumour as fact** - prevention: the note footer splits fact from opinion; recovery: the compare tray opens the same question across all sources.
- **Judging the source from one note** - prevention: the reliability meter is labeled "hit or miss"; recovery: the journal shows outcomes over three reads.
- **Asking on a spent day without noticing** - prevention: the ask button is disabled with "no owner-hours left today" written next to it, and offers "queue for tomorrow"; recovery: the queued question appears with its answer day.
- **A conversational aside read as a settled number** - prevention: the note footer separates fact from opinion and any figure says where it came from; recovery: "check the board" links to the real price.

## Emotional experience and pacing

- **Before:** warm, low-stakes curiosity - the kitchen-table visit.
- **During:** a short, human read; the student should smile but stay skeptical.
- **After:** amusement plus a check - "was he right?" - answered by the journal.
- **Peak and ending:** the neighbour's surprise visit is the peak; the journal verdict after the season is the ending. Remove any feeling that asking was stupid.

## Juice and feedback moments

- **Neighbour drops by** (level 2): his card slides into the tray with a coffee-cup glyph; reduced motion: the card fades in place; sound: opt-in mug clink.
- **Note delivered** (level 1): the inbox line shows the topic and a confidence hint; reduced motion: same; sound: none.
- **Journal verdict** (level 2): right and wrong notes get a check or a shrug glyph, never a buzzer; reduced motion: the text label; sound: none.

## Open questions

- Does 0.25 owner-hours feel like a real morning cost, or too cheap to matter?
- Should the neighbour ever be right about something the paid sources miss, so students weigh sources instead of ranking them?
- Is a friendly voice enough to keep a wrong note from feeling like wasted time?

## Acceptance criteria

- [ ] A student can see that the coffee advice is free in cash but costs owner-hours and a day.
- [ ] The advice is clearly informal and carries a reliability hint.
- [ ] The compare tray lets the student weigh it against other sources.
- [ ] The journal records the outcome and shows which sources were right.
- [ ] A wrong note is treated as a learning moment, not a bug.
- [ ] Duplicate reads never charge twice.
- [ ] Every irreversible action has a preview and a confirmation.
- [ ] No raw tool name, note id or JSON appears on the tray or the note.
- [ ] The cost line "free in cash - 0.25 owner-hours - answer tomorrow" is visible before the ask, not after.
- [ ] The reliability band is stated in words, and the note separates fact from opinion.
- [ ] Asking ends in an in-dialog confirmation with the answer day, not a silent queue.
- [ ] A 360 px render of the note has no horizontal overflow, and axe reports no serious or critical violations.

## Core dependencies (out of scope)

- The seeded noisy advice generation and its accuracy/bias draw.
- The owner-hours accounting and the one-day lag delivery.
- The advice journal's outcome correlation.
- Reliability-band data for the source.
