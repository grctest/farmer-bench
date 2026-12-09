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

## Acceptance criteria

- [ ] A student understands the three-day lag before requesting advice.
- [ ] The UI warns when the answer will arrive after the decision deadline.
- [ ] The brief separates recommendation from evidence.
- [ ] The zero cash cost and the owner-hour cost are both visible.
- [ ] The compare tray shows the trade-off against faster and noisier sources.
- [ ] Duplicate requests never charge twice.
- [ ] Every irreversible action has a preview and a confirmation.

## Core dependencies (out of scope)

- The seeded advice generation and the accuracy/bias draw.
- The owner-hours accounting and the three-day lag delivery.
- The advice journal's outcome tracking.
- Reliability-band data for the source.
