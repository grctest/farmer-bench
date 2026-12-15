# Frost protection, winterisation and burst pipe - gameplay UX prompt

> Adapted from `prompts/plan-prompt/water-05-frost-and-winterisation.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Two races against the cold: save the tender crop tonight, and put the water system to bed before the hard freeze. You want to feel the forecast in your stomach, weigh a costly frost night against a lost stand, and get the burst pipe fixed before the window closes.

## Goals

- Make frost a forecast-and-decision loop, not a surprise: tonight's low, crops at risk, expected stand loss and the priced protection.
- Make winterisation a dated obligation: deadline day 280, status per line, cost, crew and consequence if missed.
- Make a burst pipe a visible emergency with a cost, a window and a repair path.
- Keep the hazards recoverable: every warning names what happened, what it blocks and what to do next.
- Teach that protection has limits per night, so the player must prioritise fields.

## Where it appears

- **Guided Farm:** `Frost watch` card in the Weather group when a cold night is forecast, `Water` card winterisation countdown from late summer, a burst banner on the Water card and affected field cards, journal and inbox.
- **Manual:** `More Tools` -> `Water` for `winterise_irrigation`, `repair_burst_pipe`, `manage_water_ops`; field card actions `Protect from frost` and `Harvest early`.
- **AI cockpit:** a `Cold season` job view showing the forecast it saw, the fields it protected or skipped, and the cents spent.

## Core loop

1. **Notice** the frost watch: "Tonight: 1 °C. Corn in Field 2 is flowering and at risk."
2. **Choose** which fields to protect within tonight's capacity, or to harvest early, or to accept the risk.
3. **Confirm** the cost and the expected risk reduction per field in one dialog.
4. **See** the morning report: which fields were protected, which were hit, the stand assessment and the cash spent.
5. **Move on** to the winterisation checklist, then repair any burst before its window closes.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Protect from frost | Frost card, or field card | Fields, arms/crew | Charges protection cost, reduces stand-failure risk |
| Skip protection | Frost card | Fields | Records the accepted risk |
| Harvest early | Field card | Field | Opens the harvest dialog with a maturity warning |
| Winterise irrigation | Water card | Lines or `all` | Marks lines winterised, posts cost |
| View winterisation status | Water card | - | Deadline, days left, per-line state |
| Repair burst pipe | Burst banner | Line, crew | Charges repair, restores flow |
| View tender crops | Frost card | - | Crops and stages at risk tonight |

- **Control specificity:** the protection dialog is a bounded list of field checkboxes (one per field at risk, each with its cost), capped at tonight's arms capacity; the capacity meter shows `selected of available`, and `Winterise all` is a single explicit confirm button that displays the posted cost before it is pressed.
- **Picker over id:** lines in the winterisation panel are chosen by their human names (`yard hydrant`, `pivot 1`, `field line 3`), never by a line id.

## Screens and panels

- **Frost watch card:** tonight's low, hours below freezing, a list of fields with crop, stage and hardiness (`tender`, `hardy`), the risk band and the protection checkbox.
- **Protection dialog:** fields selected, cost each, total, expected loss reduction, and the nightly capacity meter with "you can protect N of M fields tonight".
- **Morning frost report:** per field `protected`, `untouched` or `hit`, the stand assessment and the cash total; it stays in the journal.
- **Winterisation panel:** `Day 280` deadline with days remaining, a progress bar of lines done, per-line rows (`yard hydrant`, `pivot 1`, `field line 3`) with status and cost, and a `Winterise all` button.
- **Burst banner:** line, field served, `irrigation blocked`, the repair cost and `17 days left` countdown, and `Repair now`.
- **History:** last season's frost events, winterisation date and burst repairs.
- **Empty state:** "Nothing at risk tonight. The next cold front is in the forecast."

## Feedback and consequences

- **Before commitment:** cost, fields covered, expected loss reduced and capacity left.
- **After commitment:** morning report, journal line ("Protected 2 fields from frost: 36,000¢, stand loss cut"), cash delta, field stand status.
- **Winterisation:** a confirmation receipt with date and cost, and the deadline badge turning from `due` to `done`.
- **Warnings:** frost in tonight's forecast, tender crop in a risky stage, winterisation due in 14/7/2 days, burst active, repair window closing, no capacity left tonight.
- **Never hide:** that protection is limited per night, or that a missed winterisation raises burst risk.
- **In-dialog receipt:** the protection dialog ends on a receipt - fields protected, cost each and total, capacity left - and the winterisation panel ends on its own receipt with the date and cost posted; both stay until dismissed.
- **Deal visible before commitment:** the confirm button states the deal (`Protect 2 fields - 36,000¢ - 0 of 2 arms left`), and the winterisation confirm states the lay-up cost against the burst repair quote it avoids.

## Progression and unlocks

- **New player:** the first frost event is scripted in the tutorial with one field and a fixed low cost.
- **Mid game:** multiple fields compete for nightly capacity; winterisation becomes a yearly ritual with a checklist.
- **Later:** burst-pipe events, insurance interactions, and mastery badges ("Saved every tender field", "Winterised before Day 280 three years running").

## Failure and recovery

- `Not enough cash for protection: 18,000¢ per field.` -> `Protect fewer fields` or `Accept the risk`.
- `Tonight's protection capacity is used (2 of 2 arms).` -> `Protect a higher-value field instead`.
- `Winterisation is overdue - burst risk is rising.` -> `Winterise now`.
- `A burst pipe is active: irrigation is blocked.` -> `Repair burst pipe`.
- `The repair window has closed - the line is out until spring.` -> shows the affected fields and `Irrigate elsewhere`.
- A skipped or failed action is recorded, not silently dropped.

## Workers and automation

- Frost arms, winterisation and repair are work orders with crew and hours; the crew panel shows who is on the night shift.
- The irrigation controller can be configured to winterise on a date, but always shows a confirmation and a receipt.
- AI mode: the cockpit shows which fields the model chose to protect and its stated reason.

## Accessibility and comfort

- Keyboard path from the Weather card -> frost dialog -> field checkboxes -> confirm.
- Risk bands use words and icons as well as colour; temperatures use °C with a "below freezing" label.
- All costs carry units and tabular figures.
- Reduced motion: no frost animation; the morning report appears as a list.
- Plain-language explanation of "tender crop", "stand failure" and "winterise" in tooltips.
- Full keyboard path: Tab covers the frost card, each field checkbox, the capacity meter's text and Confirm; Escape closes the dialog and returns focus to the Frost watch card.
- At 360 px the protection dialog and winterisation panel stack into one column with no horizontal overflow; checkboxes and the `Repair now` button keep 44 px targets; axe is clean with the frost dialog and burst banner open.

## Player mental model and learnability

- **Prerequisites:** the student understands that a cold night can kill a tender crop and that irrigation lines hold water that freezes.
- **Likely misconception:** paying for frost protection saves the whole stand. Protection only cuts the risk, only covers the fields within tonight's arms capacity, and the morning report must show protected versus hit.
- **First success:** protect one scripted field on the tutorial frost night and read the morning report showing the stand saved and the cash spent.
- **Teaching order:** tonight's forecast and risk band, protecting within capacity, harvesting early as the alternative, then winterisation by day 280, then the burst repair window.
- **Safe practice:** the scripted first frost night uses one field and a fixed low cost, so an early mistake costs little.

## Usability risks

- **Spending on protection without seeing the capacity meter** - prevention: the protection dialog shows "you can protect N of M fields tonight" with cost each; recovery: the selection can be changed before confirm and nothing is charged until confirmed.
- **Treating the frost risk band as a guarantee** - prevention: bands are labelled with expected loss, not certainty; recovery: the morning report compares protected and hit fields against what was promised.
- **Missing the winterisation deadline** - prevention: countdown warnings at 14, 7 and 2 days on the Water card; recovery: winterise late with the raised burst risk shown, not hidden.
- **Ignoring a burst banner** - prevention: the banner names the line, the blocked field and the days left; recovery: repair from the banner and see flow restored.
- **A field checkbox disabled with no visible reason** - prevention: a field outside tonight's capacity or without arms keeps its checkbox labelled and shows why (`no arms left tonight`, `no crew on the night shift`); recovery: the capacity meter and the `Protect a higher-value field instead` hint.
- **The expected loss reduction dressed as a promise** - prevention: the dialog labels the figure "expected" and the morning report compares it with what actually happened, field by field; recovery: the report names any field where the promise was not met.

## Emotional experience and pacing

- **Before:** alert tension when a cold front appears in the forecast.
- **During:** a constrained, deliberate choice - spending cash to protect the most valuable fields with limited arms.
- **After:** relief or honest disappointment on the morning report, and closure when winterisation is done.
- **Peak and ending:** the protection confirm is the peak; the morning report and the winterisation receipt are the endings. Remove any feeling that a burst repair is a random punishment.

## Juice and feedback moments

- **Protection confirm** (level 2): the arms sweep out over the selected fields and the capacity meter drains; reduced motion: instant field chips with the protected state; sound: low pump hum, opt-in.
- **Morning frost report** (level 2): each field ticks protected, untouched or hit with the stand number settling; reduced motion: final list with values; sound: none.
- **Winterisation receipt** (level 1): the deadline badge flips from due to done and the progress bar completes; reduced motion: same; sound: none.
- **Burst repair** (level 2): the burst banner collapses and the blocked field chip clears; reduced motion: instant state change; sound: none.

## Open questions

- Does the nightly capacity limit read as a fair constraint or as an arbitrary cap in the first frost night?
- Is a burst pipe understood as a consequence of missed winterisation, or does it read as random?
- Which is more legible for a student: the risk band or the expected loss in bushels?

## Acceptance criteria

- [ ] A student can protect a field from frost during the tutorial without reading JSON or a tool name.
- [ ] The forecast, the fields at risk and the cost are shown before confirming.
- [ ] Protection capacity per night is visible and enforced.
- [ ] The morning report says which fields were protected and which were hit.
- [ ] Winterisation has a visible deadline, a checklist and a receipt.
- [ ] A burst pipe blocks irrigation, shows its repair window and can be repaired from the banner.
- [ ] Every hazard result appears in the journal and can be inspected.
- [ ] A skipped action is recorded with the accepted risk.
- [ ] A rejected action changes nothing.
- [ ] No raw tool name, JSON or line id appears on a player surface; winterisation lines are human-named and ids live only in hover titles.
- [ ] The protection dialog is bounded by tonight's capacity and ends on a receipt with the cost each and the capacity left.
- [ ] The expected loss reduction is labelled as expected and the morning report reconciles it field by field; a test names that a hit field is never reported as protected.
- [ ] A disabled field checkbox states its reason in text; a test names the capacity-full case.
- [ ] At 360 px the dialogs have no horizontal overflow, 44 px targets and axe is clean with the frost dialog and burst banner open.

## Core dependencies (out of scope)

- Frost probability, crop hardiness and stand-loss risk are engine calibration.
- The protection cost and its risk reduction are engine values; the UI displays them.
- The winterisation deadline day and burst seeding are engine rules.
- Repair cost and repair window length are engine constants.
- Insurance and NAV effects of frost losses are engine scoring.
