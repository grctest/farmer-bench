# Year-boundary carryover farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/integrity/08-year-boundary-carryover-farmer.md`. Focus: the Guided Farm / evidence-view experience of paused-order TTL, overdue bump caps, machine holds and lifecycle aging surviving past day 365.

## Player fantasy

You are the operator who wants the calendar to be a line, not a loop that quietly resets. A paused order should keep aging, a machine hold should keep counting, and a loan's lifecycle should not forget its age just because the crop year turned over. You want to cross day 365 and see every countdown still honest.

## Goals

- **Name the basis:** every countdown shows whether it runs on absolute run days or the resetting crop-year day.
- **Carry the TTL:** a paused order keeps using its days across the boundary.
- **Cap the bump:** an overdue order's priority bump stops at its cap and never exceeds it after day 365.
- **Keep the hold:** a machine hold survives the year boundary.
- **Age the lifecycle:** calendar-keyed records continue to age at Night.
- **Diff the boundary:** persisted work-order and lifecycle state before and after, field by field.

## Where it appears

- **Guided Farm / evidence view:** the Work Orders desk's Carry-over card, the machine card, the finance lifecycle card, the day counter, and the Integrity desk's boundary diff.
- **Manual:** scheduler forms with pause and hold actions - brief.
- **AI cockpit:** the job view's resume-decision rows with the day value that was passed - brief.

## Core loop

1. **Notice** the day counter: "Day 363 - crop year 1, day 363", with both labels visible.
2. **Choose** "Pause order" or "Hold machine".
3. **Confirm** after the preview: remaining TTL, hold days and the cap that applies.
4. **See** the boundary: "Day 366 - crop year 2, day 1. Paused order still has 18 of 30 days."
5. **Plan** next: resume the order, release the hold, or export the boundary diff.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open carry-over | Work Orders > Carry-over | - | TTL, bump, hold and lifecycle rows |
| Pause an order | Order card > Pause | Order | TTL starts accumulating |
| Hold a machine | Machine card > Hold | Machine | Hold days keyed and elapsing |
| Advance days | Day card > Sleep | Days | Bounded multi-day step across the boundary |
| Resume decision | Order card > Resume | Order | Shows the day value used to decide |
| Inspect lifecycle age | Finance > Lifecycles | Record | Age, basis and next payment |
| Export boundary diff | Integrity desk > Boundary diff | Season | Field-by-field before and after |
| Choose a sleep span | Day card > Sleep | Days | Bounded whole-number days with a maximum, default 1, and a preview of the day after the step |
| Choose an order to pause | Order card | Order | Picker of active orders with their TTL used, never a raw order id |

## Screens and panels

- **Day counter:** absolute run day, crop year and crop-year day, side by side.
- **Paused order card:** days used of the TTL, remaining days, and the auto-cancel day.
- **Overdue card:** the bump level, the cap, and "capped" when it stops.
- **Machine hold card:** machine, crew, days held, and the release day.
- **Lifecycle card:** record, age, basis (calendar day or crop year), and the next payment.
- **Boundary diff:** field, before, after, expected, and a verdict of carried, reset or capped.
- **Empty state:** "Nothing is pending across the boundary yet. Pause an order to watch it carry."

## Feedback and consequences

- **Before commitment:** "Pausing uses 0 of 30 days. Auto-cancel on day 393."
- **After the boundary:** "TTL continued: 18 of 30 days used. Hold: 9 of 14 days."
- **Warnings:** "This countdown is keyed to crop-year day and will reset." is a finding, not a neutral note.
- **Never hide:** a reset, a cap exceeded, or a resume decision made with the wrong day.
- **Deal visible before commitment:** the pause and hold previews show remaining TTL, the cap that applies and the auto-cancel day before the player confirms; a crop-year-keyed countdown warns it will reset before commitment.
- **In-dialog receipt:** after the boundary, the carry-over card keeps a receipt with "TTL 18 of 30, hold 9 of 14, bump capped at 3" and the day, until dismissed; the diff keeps its per-field verdict.

## Progression and unlocks

- **New player:** the day counter with both labels.
- **Mid game:** paused TTL and the machine hold after the first pause and hold.
- **Later:** lifecycle aging and the boundary diff after the first year end.

## Failure and recovery

- "This order was auto-cancelled at the boundary although 12 days remained." -> that is a finding; the order can be restored from the diff.
- "The priority bump is above its cap." -> the card shows both values and the excess.
- "Lifecycle age is unavailable for this record." -> shown as "unavailable", never zero.
- The player can resume or re-pause after reading the diff, and the diff remains in the journal.

## Workers and automation

Machine holds are the crew-facing part: the card names the machine and the crew, and says what they cannot do while held. Resume decisions are automated but show the day value they used.

## Accessibility and comfort

- Day numbers are tabular; "day 365" and "crop year 2, day 1" are both spelled out, never only one.
- Countdowns show used and remaining, not just a bar; the bar is decorative.
- Carried, reset and capped are icon + word, never colour alone.
- Reduced motion: the boundary roll is instant; sound is opt-in.
- Plain words - "days left", "held" - before "TTL" and "carry-over".
- Keyboard path: the day counter and each card share one Tab order, the diff table uses arrows and Enter to expand a field, and Escape returns to the card.
- 360 px: the day counter stacks both labels and the diff table becomes labelled rows with no horizontal overflow; Sleep and Pause are 44 px targets, axe reports no serious/critical violations, and each countdown's name reads "18 of 30 days used, crop-year basis", matching the visible text.

## Player mental model and learnability

- **Prerequisites:** the student knows a crop year is 365 days and that some records age by calendar.
- **Likely misconception:** everything resets at year end. The day counter shows both bases and each card labels its own.
- **First success:** a paused order crossing day 365 with its TTL intact.
- **Teaching order:** day counter -> pause -> cross the boundary -> hold -> bump cap -> lifecycle.
- **Safe practice:** the cross-boundary probe runs on a practice season.

## Usability risks

- **A crop-year reset is mistaken for TTL expiry** - prevention: the basis label on every countdown; recovery: the boundary diff.
- **The bump cap is exceeded silently** - prevention: the cap is always shown; recovery: the overdue card finding.
- **A machine hold is lost** - prevention: the hold card persists across the boundary; recovery: re-hold from the card.
- **Trust risk:** a countdown that looks continuous but is keyed to the resetting day - prevention: the resume row shows the exact day value used; recovery: report the basis.
- **A missing lifecycle age read as zero** - prevention: "unavailable" is its own state, never 0; recovery: open the record's basis.
- **A disabled Resume with an invisible reason** - prevention: an auto-cancelled order says "restore from the diff" on the control; recovery: restore and re-pause.
- **An estimate dressed as settled: the bar read as the count** - prevention: used and remaining are always text and the bar is decorative; recovery: the diff shows both values.
- **Mobile overflow in the boundary diff** - prevention: the diff stacks field / before / after / verdict at 360 px.

## Emotional experience and pacing

- **Before:** wary - year ends are where quiet resets happen.
- **During:** attentive comparison of before and after.
- **After:** reassured when every count carries, and specifically concerned when one does not.
- **Peak and ending:** the peak is crossing day 365 with counts intact; the ending is a clean boundary diff.

## Juice and feedback moments

- **Crossing day 365** (level 2): the day counter rolls with a single boundary tick; reduced motion: instant swap; sound: one soft chime, opt-in.
- **Paused TTL continues** (level 1): the used bar keeps its fill; reduced motion: same; sound: none.
- **Cap reached** (level 2): the bump stops with a "capped" label; reduced motion: static; sound: none.

## Open questions

- Should the year boundary be a celebration or a quiet checkpoint?
- Should TTL be visible on every order card, or only when paused?
- Which lifecycle records matter enough for a student to track?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every countdown states its cap and its day basis.
- [ ] A paused order's TTL continues across day 365.
- [ ] The overdue bump never exceeds its cap after the boundary.
- [ ] A machine hold survives the boundary.
- [ ] A reset at the boundary is shown as a finding, not as normal expiry.
- [ ] No raw order id, scheduler key or JSON appears on the carry-over card; each countdown states used and remaining in words.
- [ ] The day counter shows the absolute day and the crop-year day together, before and after the boundary.
- [ ] The pause preview shows TTL remaining, the cap and the auto-cancel day before commitment, and the boundary receipt repeats them after.
- [ ] An exceeded cap shows both values, and an unavailable age says "unavailable", never zero.
- [ ] A test names the carryover rule: a paused TTL, a hold and a capped bump are unchanged across day 365.

## Core dependencies (out of scope)

- Scheduler carry-over, calendar day helpers and Night lifecycle aging are engine authority; the UI displays their counters and the day value each decision used.
- The TTL, bump cap and hold limits are engine constants; the UI shows them but never invents its own.
- If a record's age is not published, the lifecycle card keeps an honest unavailable state.
