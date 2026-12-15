# Report day announcement - gameplay UX prompt

> Adapted from `prompts/sales-prompts/02-report-day-announcement-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The student feels the small thrill of a market calendar: a report is coming, everybody has a guess, and the farmer who is ready before the bell can sell into the reaction instead of reading about it the next morning.

## Goals

- Turn four fixed report days into a visible, learnable rhythm instead of hidden randomness.
- Teach that announcements move prices by a bounded amount, in either direction, and that being positioned is a choice.
- Give the player a pre-report decision (hold, hedge, sell part, do nothing) with a clear risk read.
- Show the announcement result and its effect on offers within one evening, with the direction and size attributed.
- Make the calendar reliable: reports fire once per year on their day, and the player can see whether the rhythm is on.
- Keep the lesson honest: a report is information, not a guaranteed profit.

## Where it appears

- **Guided Farm:** a Market calendar card in the Market desk, a countdown chip in the journal Deadline tab, a "Today at the farm" suggestion on the day before a report, and a post-report result card.
- **Manual:** the `manage_markets` form with an "enable market reports" action, the report readout in the market observation, and Records → Markets → Report history.
- **AI cockpit:** a decision card per report showing the model reading the calendar, the band, the current position and its choice, with the realized step in the replay.

## Core loop

1. **Notice.** The calendar shows "Crop progress report in 2 days · usual move ±1.2%".
2. **Prepare.** The player opens the report briefing: what it measures, the historical band, their exposure (bushels, contracts, cash needs) and a plain risk line.
3. **Choose.** Hold everything, sell part, place a limit order, or hedge. Each option previews what a favourable and an unfavourable step would do to net worth.
4. **Confirm.** The action dialog commits the chosen sale or order with a preview.
5. **See.** On the evening of the report, a result card shows the drawn step ("Supply/demand report: corn −0.9%"), the new close and the changed offers.
6. **Do next.** The player reacts, or notes the lesson for the next report.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the calendar | Market desk → Calendar | none | Four report days, what each covers, usual bands |
| Open a briefing | Calendar → Report card | none | Exposure summary and outcome scenarios |
| Enable reports | Manual `manage_markets` → enable | none | Rhythm state on, shown in the calendar header |
| Sell before a report | Briefing → Sell part | lot, quantity | Preview and settlement ticket |
| Place a limit order | Briefing → Set order | lot, target price, expiry | Working order shown in Orders |
| Hold and watch | Briefing → Hold | none | Position stays; calendar marks "watching" |
| Read the result | Result card or Inbox | none | Drawn step, new close, effect on lots |

- **Sell-part quantity:** a bounded number of bushels or contracts (0 < quantity ≤ position, step by the lot unit), defaulted to half the position, with the remaining exposure shown beside it in both bushels and estimated dollars.
- **Limit order:** target price is a bounded number unit-labelled `$/bu`, defaulted to the current close, with a stepper and the distance from the close in percent; expiry is a day picker limited to open market days, defaulted to the next report day.
- **Report choice:** Hold, Sell part, Set order and Hedge are one radio group where each option states its consequence in a line; a disabled one names its reason inline (for example "Hedge - futures not unlocked yet").

## Screens and panels

- **Market calendar.** A year strip with the four reports marked, the next one highlighted, a countdown and a status pill ("Reports on" / "Reports off").
- **Report briefing.** A one-page card: name, day, what it measures in plain words ("How many acres farmers intend to plant"), the published band, "last year's move" and the player's exposure with a risk sentence.
- **Scenario strip.** Three columns: favourable, flat, unfavourable. Each shows the estimated change in lot value and in contract P&L, never a promise.
- **Result card.** The report name, the drawn direction and size, the old and new close, a "why this matters" line and a one-tap "Sell now" or "See board".
- **Report history.** A table of past reports with date, band, realized step and what the player did.
- **Empty state.** Before the first report: "Your first report is on day 90. Nothing to do yet except learn the calendar."

## Feedback and consequences

- Before the report: the countdown, the band, the exposure and the worst plausible case are all visible in one place.
- The night before: an Inbox reminder with the enabling actions, dismissible and re-openable.
- At the report: the result card appears in the journal and a toast names the step; the Price board chips update.
- The player can always see whether reports are enabled; if they are off, the calendar says "Reports are off for this run" with the enabling control instead of pretending a report happened.
- Every effect is attributed: "Your 3,000 bu corn lot moved about −$1,380 because of this report".
- In-dialog receipt after a pre-report sale or order: quantity, price, net or order terms, and which report it ran ahead of, with `Do another`; the briefing reopens in its updated state afterwards.
- Deal before commitment: the briefing shows the current close, the exposure, the band and the favourable/unfavourable estimates together, with every scenario number labelled `est.` - the drawn step is never shown before the report fires.

## Progression and unlocks

- First report: a guided tutorial that only asks the player to watch and read the result.
- Second report: the sell-part and limit-order choices appear.
- Third report: hedging (if futures are unlocked) and the scenario strip.
- Later: the player can opt into a "report strategy" note and compare this year's moves with last year's.

## Failure and recovery

- **Reports off:** the calendar explains the state and offers the enable action; no silent missing effect.
- **Sold everything before a favourable report:** the result card shows the "what if" line without mocking, and the history records the choice.
- **Held into an unfavourable report:** the risk card offers next actions (sell, hedge, store) rather than a dead end.
- **Order not filled:** the order stays visible as working with a plain reason ("price not reached") and editable/cancellable.
- **Missed the report day:** the Inbox keeps the result and the history entry so nothing is lost.

## Workers and automation

- A "report watch" automation can stage a reminder and optionally place a pre-approved order ("if the report moves corn below $4.60, sell 20%").
- Each automation shows its rule, its last trigger and a confirmation step the first time.
- The Crew panel can assign a market-analyst duty that adds a second opinion card before the report.

## Accessibility and comfort

- Countdowns are text ("2 days"), not only a shrinking bar.
- The calendar has a list view with the same information for screen readers and narrow screens.
- Result cards pair color with an arrow and words ("down 0.9%").
- Keyboard: calendar → briefing → action → confirm; focus stays trapped in the dialog.
- Reduced motion disables the calendar pulse and number roll-ups.
- Keyboard path: calendar → report card → briefing options → action dialog → receipt, with Escape closing the dialog, a discard guard on a dirty form, and focus returning to the report card.
- At 360 px the year strip becomes the list view, the scenario strip stacks into three labelled rows and the briefing has no horizontal overflow; option rows keep 44 px targets, and axe is clean for serious/critical with the briefing and dialog open.

## Player mental model and learnability

- **Prerequisites:** the student has a lot or contract exposed to a commodity and knows prices move.
- **Likely misconception:** a report predicts the market. The briefing must say the band is a historical tendency and the step can go either way.
- **First success:** read the calendar, open the briefing on the first report, and see the result card attributed to the player's own bushels.
- **Teaching order:** watch a report, read the band and exposure, choose hold or sell part, then read the scenario strip and the history.
- **Safe practice:** the first report is read-only - watch and read the result - and the sell-part choice only appears after it.

## Usability risks

- **Trading on the band as a forecast** - prevention: the briefing labels the band as a past range and the scenario strip as estimates; recovery: the result card shows the drawn step, not the expected one.
- **Missing the report day** - prevention: the countdown chip and the night-before Inbox reminder with enabling actions; recovery: the result stays in the Inbox and history.
- **Thinking reports are on when they are off** - prevention: the calendar header always shows "Reports on" or "Reports off"; recovery: one visible enable action, and no result is ever faked.
- **The scenario strip read as a forecast of the report** - prevention: each column is labelled `est.` with the band as a past range and the words "can go either way", and the drawn step is withheld until the evening; recovery: the result card shows the actual step beside the player's choice in the history.
- **A pre-report order dialog trapped on mobile** - prevention: the dialog is a bottom sheet with Escape, a visible Close and a sticky action footer at 360 px; recovery: cancelling keeps the briefing state and the working order appears in Orders.

## Emotional experience and pacing

- **Before:** anticipation - the calendar has a rhythm and everybody has a guess.
- **During:** a deliberate decision under a little pressure, never a panic.
- **After:** honesty - the step is what it is, and the attribution explains it.
- **Peak and ending:** the evening result card is the peak; the history table of what the player did each time is the ending. Remove regret-baiting over a report that moved the other way.

## Juice and feedback moments

- **Countdown to report** (level 1): the calendar chip counts the days and highlights the next report; reduced motion: text only; sound: none.
- **Result card** (level 2): the drawn step and new close reveal together with the effect on the player's lots; reduced motion: all values at once; sound: none.
- **Scenario strip** (level 1): favourable, flat and unfavourable columns show estimated deltas; reduced motion: same; sound: none.

## Open questions

- Do students learn more from the pre-report briefing or from the post-report attribution?
- Should a report interrupt the sell dialog if the player ignored the calendar?
- Is a ± band motivating, or does it read as a promise when the actual step is smaller?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The four report days, their bands and the next countdown are visible before any decision.
- [ ] Whether reports are enabled is always displayed, and enabling is one visible action.
- [ ] The post-report card attributes the price change to the report and shows the new close.
- [ ] A player who does nothing gets the result in the journal, not a silent overnight change.
- [ ] Replaying the same seed reproduces the same report steps.
- [ ] No raw tool name, JSON or report id appears on the calendar, briefing or result card; each report reads by its plain name.
- [ ] The briefing shows the current close, the player's exposure and the band in one place before any choice, and every scenario number carries an `est.` label.
- [ ] Sell-part and limit quantities are bounded by the position, unit-labelled and defaulted, and a disabled option states why on its face.
- [ ] A pre-report sale ends in an in-dialog receipt naming the report it ran ahead of, and `Do another` returns to the briefing.
- [ ] The calendar list view at 360 px has no horizontal overflow and axe is clean for serious/critical with the briefing open.

## Core dependencies (out of scope)

- The nightly market-rhythm advance and the seeded bounded step that actually move the close.
- Whether rhythm is on by default in a raw run; the UI must reflect the real state rather than assume it.
- The finance path that turns the changed close into cash or receivables when the player sells.
- Catalog data for report days, affected products and volatility bands.
