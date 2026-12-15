# Extension bulletin - gameplay UX prompt

> Adapted from `prompts/plan-prompt/contractors-26-extension-bulletin.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The student feels the trusted, slightly old-fashioned rhythm of the extension office: free, careful, evidence-minded advice that arrives too late if you ask at the last minute, and pays off if you plan ahead.

## Goals

- Teach that slow, reliable information is a planning tool, not an emergency tool: a three-day lag changes when you ask.
- Show the source's honesty: no conflict of interest, low bias, solid accuracy.
- Make the owner-hour cost visible alongside the zero cash cost.
- Encourage reading the bulletin before the season, not during the crisis.
- Let the student compare it with the fast paid service and the noisy neighbour.

## Where it appears

- **Guided Farm:** the Advisors tray, the Sunday bulletin card, the Field card's "read up before you plant" suggestion and the Today card when a timely question is better asked early.
- **Manual:** the Advisors panel, the bulletin reader, the compare tray and the action palette entry for request advice.
- **AI cockpit:** an Extension Bulletin job card with the lag, the accuracy band and the model's planning decision.

## Core loop

1. **Notice.** A seasonal decision is coming: planting, spraying, storing, selling.
2. **Choose.** The player opens the Advisors tray and sees that the bulletin is free, reliable and slow.
3. **Confirm.** The card shows "Free in cash · 0.25 owner-hours · answer in three days" before the request.
4. **See.** Three days later the bulletin arrives as a structured brief with sources, a recommendation and a "what would change this" section.
5. **Do next.** The player plans around the lag, acts, and records the outcome in the advice journal.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Ask the extension office | Advisor card → Ask | Topic, field or enterprise | Queued request with the three-day lag shown |
| Read the bulletin | Inbox / Advisors | none | Structured brief with recommendation and caveats |
| Compare sources | Bulletin → Compare | Topic | Bulletin, neighbour and paid sources side by side |
| Plan ahead | Bulletin → Plan | Season date | Reminder to ask early enough for the lag |
| Act on it | Brief → Open task | Task | Pre-filled action dialog with the brief pinned |
| Review outcomes | Advice journal | Season | Source, advice, decision and result |

- **Ask control:** topic and field/enterprise are pickers, and the ask button states the real cost and wait ("Free in cash - 0.25 owner-hours - answer in three days") with the decision date beside it when one is known.
- **Pickers over ids:** bulletins open by topic and date from the inbox; no bulletin id or tool name is shown as a label.
- **Units and dates:** owner-hours in the shared format, dates written out ("June 12"), and any agronomic figure in the brief keeps its unit.

## Screens and panels

- **Advisor tray card.** "Extension bulletin: free, careful, slow." Accuracy band, three-day lag, 0.25 owner-hours and a no-conflict badge.
- **Bulletin reader.** A clean brief with a title, a summary, a recommendation, an evidence section, a "not sure about" section and a footer date.
- **Lag timeline.** A small timeline showing the request day, the answer day and the decision deadline, with a warning when the answer will arrive too late.
- **Compare tray.** The same question answered by all sources, sorted by cost and confidence.
- **Owner-hours bar.** The request appears as a duty in the crew workload.
- **Advice journal.** Outcomes over the season.
- **Empty state.** "No bulletin yet" explains the three-day wait and suggests planning ahead.

## Feedback and consequences

- The lag is shown before the request and again on the pending card as a countdown.
- If the decision deadline is before the answer, the UI says so and suggests an earlier ask or a faster source.
- The brief clearly separates evidence from recommendation.
- Reading a bulletin never silently changes the farm state.
- The journal judges the source over time.
- **Request receipt:** asking ends in an in-dialog confirmation - question, owner-hours spent, the answer day and the decision deadline it must beat - so the lag is acknowledged at the moment of the ask.
- **Deal before commitment:** the ask dialog shows the zero cash cost, the owner-hours, the three-day lag and the answer date before the player spends the morning.

## Progression and unlocks

- The bulletin is available from the start as the "reliable free" source.
- The compare tray unlocks once a second source is available.
- Seasonal planning reminders unlock after the first missed-lag lesson.

## Failure and recovery

- **Request too late:** the timeline warns before the player spends the owner-hours.
- **No owner-hours left:** the card offers to queue it for tomorrow.
- **Duplicate request:** the existing pending request opens with no second charge.
- **Topic out of scope:** the office says what it can answer and offers the closest topic.
- **Stale bulletin:** the reader shows its age and a "ask again" action.

## Workers and automation

- A foreman duty can "request the seasonal bulletin in advance" and file it to the inbox.
- Automation can set a seasonal reminder rather than an emergency alert.
- The AI cockpit can run a "plan ahead" job that lists the questions worth asking three days before each decision.

## Accessibility and comfort

- The brief uses heading structure and lists that read cleanly in a screen reader.
- The lag timeline has a text alternative.
- Cost, lag and accuracy are always presented in a consistent order.
- The bulletin supports larger text without layout loss.
- The bulletin reader and ask dialog are keyboard navigable: the brief uses a heading outline for screen readers, the ask dialog traps focus and returns it to the advisor card, and Escape closes the compare tray.
- At 360 px the advisor tray, lag timeline and brief stack in one column with no horizontal overflow; the Ask and Compare controls are 44 px targets.
- Axe reports no serious or critical violations with the brief open; the lag timeline's text alternative names the request day, answer day and deadline.

## Player mental model and learnability

- **Prerequisites:** the student knows a seasonal decision is ahead, can read a pending request, and understands that a day has owner-hours.
- **Likely misconception:** slow means useless. The lag timeline shows the request day, the answer day and the decision deadline side by side.
- **First success:** ask one question three days before planting, watch the countdown, and read a brief that separates evidence from recommendation.
- **Teaching order:** what the extension office is, the three-day lag, the owner-hour cost, planning ahead, reading evidence, the journal.
- **Safe practice:** the bulletin is free in cash and reading it never changes farm state, so a first question risks only time.

## Usability risks

- **Asking too late for the decision** - prevention: the timeline warns before the owner-hours are spent; recovery: it suggests an earlier ask or a faster paid source.
- **Acting from the summary and skipping the evidence** - prevention: recommendation and evidence sit in separate labeled blocks; recovery: the journal links the outcome back to the brief.
- **Trusting a stale bulletin** - prevention: the footer date and age are always visible; recovery: "ask again" re-queues with the lag shown.
- **The answer arriving after the deadline** - prevention: the timeline marks the answer day against the decision deadline before the owner-hours are spent; recovery: it offers an earlier ask or a faster paid source.
- **Reading the recommendation as the whole brief** - prevention: recommendation and evidence are separate labelled blocks with their own headings; recovery: the journal links each outcome back to the section it came from.

## Emotional experience and pacing

- **Before:** patient, planful curiosity - this is homework, not an emergency.
- **During:** quiet reading; the student should feel the office is careful and unhurried.
- **After:** grounded confidence, or a useful "I should have asked earlier" lesson.
- **Peak and ending:** the brief arriving before the deadline is the peak; the journal's seasonal outcome is the ending. Remove the feeling that three days is dead time.

## Juice and feedback moments

- **Request queued** (level 1): the lag timeline fills its three day nodes; reduced motion: the static timeline with dates; sound: none.
- **Bulletin arrives** (level 2): the brief unfolds and its evidence section opens; reduced motion: the full brief appears; sound: opt-in page turn.
- **Deadline warning** (level 1): the timeline marks the answer after the deadline in amber; reduced motion: same; sound: none.

## Open questions

- Is a three-day lag the right span to teach planning without feeling punitive?
- Do students read the evidence section, or jump straight to the recommendation?
- Should the office ever decline a question as out of scope, and how much of the season would that cost?

## Acceptance criteria

- [ ] A student understands the three-day lag before requesting advice.
- [ ] The UI warns when the answer will arrive after the decision deadline.
- [ ] The brief separates recommendation from evidence.
- [ ] The zero cash cost and the owner-hour cost are both visible.
- [ ] The compare tray shows the trade-off against faster and noisier sources.
- [ ] Duplicate requests never charge twice.
- [ ] Every irreversible action has a preview and a confirmation.
- [ ] No raw tool name, bulletin id or JSON appears on the tray or the brief.
- [ ] The ask dialog shows the owner-hours, the three-day lag and the answer date before the request.
- [ ] The brief has a heading outline, and recommendation and evidence are separate labelled sections.
- [ ] The lag timeline warns on screen when the answer will arrive after the deadline.
- [ ] A 360 px render of the brief has no horizontal overflow, and axe reports no serious or critical violations.

## Core dependencies (out of scope)

- The seeded advice generation and the accuracy/bias draw.
- The owner-hours accounting and the three-day lag delivery.
- The advice journal's outcome tracking.
- Reliability-band data for the source.
