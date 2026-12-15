# Yield monitor - gameplay UX prompt

> Adapted from `prompts/plan-prompt/sensor-04-yield-monitor.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

"After each pass, I get a number I can actually use - and I know how much to trust it." The player installs a yield monitor to compare varieties, plan where to harvest, and read strip trials with honest error bars, never getting a forbidden peek at the true yield.

## Goals

- Let the player buy and install a field-bound yield monitor with price, accuracy, install hours and lifetime visible.
- Show a noisy yield estimate with a published error band - never a false-precision or hidden truth number.
- Make the estimate change a real decision: a strip-trial read, a harvest-location choice or a variety comparison.
- Price the device honestly in NAV, keep it through the year boundary, and leave canonical yield truth untouched by the device.
- Refuse duplicate or unbound installs without taking cash.

## Where it appears

- **Guided Farm:** a Field sensors strip with the monitor chip; a per-pass yield card after harvest; a variety comparison table; a strip-trial result card with confidence labels; a harvest-location suggestion.
- **Manual:** Shop → Sensors & Information; My sensors; field → Sensors; strip trials; harvest records; the NAV breakdown.
- **AI cockpit:** the trace shows the model reading the estimate, comparing varieties, and choosing a harvest location without ever citing a hidden number.

## Core loop

1. **Notice** - after harvest the yield card shows a rough estimate with a wide band: "Improved by a yield monitor."
2. **Buy** - the monitor card shows price, accuracy, install hours, lifetime, and "field device". Purchase posts once.
3. **Install** - bind it to one field.
4. **Read** - each pass produces an estimate with a band and a confidence word.
5. **Decide** - compare varieties, pick the next harvest location, or read a strip trial; the decision card cites the estimate and its band.
6. **Keep** - the monitor ages, persists, and its residual stays in NAV; the canonical yield record is unaffected.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Browse monitor | Shop → Sensors & Information | None | Price, accuracy, focuses, lifetime |
| Buy monitor | Card | Confirmation | Cash posted once |
| Install monitor | My sensors | Field | Bound to one field with a unique id |
| Read pass yield | Harvest card | None | Noisy estimate with band |
| Compare varieties | Variety table | Varieties | Side-by-side estimates with overlapping-band warnings |
| Read strip trial | Strip-trial card | Trial | Noisy mean and 80% interval, confidence label |
| View NAV | Holdings | None | Residual counted once |
| Pick comparison varieties | Variety table | Multi-select of planted varieties in the field; overlapping bands flagged as each is added | Side-by-side estimate and band per variety |

## Screens and panels

- **Shop card:** name, price, accuracy, "field device - one field", install hours, lifetime.
- **Pass yield card:** estimated bu/ac (or the crop's unit) with ± band, confidence word, and "monitor-backed" chip.
- **Variety comparison:** rows per variety with estimate, band, and a plain verdict ("no clear difference - bands overlap" or "B looks higher - bands separated").
- **Strip-trial card:** per-year and pooled estimates with an interval, confidence (low / moderate / high / none), and an explanation of what would raise confidence.
- **Harvest-location suggestion:** "Harvest field B first - its estimated yield is higher and its window is shorter", with the numbers behind it.
- **NAV breakdown:** residual line with a "not more than cost" note.

## Feedback and consequences

- **Before buying:** price, accuracy, the field, install hours, and the honesty note ("you see an estimate, not the true yield").
- **After buying:** receipt, monitor chip, and narrower bands on the affected cards.
- **Warnings:** duplicate monitor, no field, insufficient cash, expired monitor, too few replicates for a confident trial.
- **Honesty:** the UI never shows a number without its band where a band exists, and never reveals the hidden yield draw.
- **Deal visible before commitment:** the shop card shows price, accuracy, the field and install hours before purchase; the variety comparison shows each estimate, band and the overlap verdict before a variety is dropped from next year's plan.
- **In-dialog receipt:** the purchase and install keep their receipt on the card with the NAV line, and a strip-trial read updates the pooled interval in place with its confidence label, not a toast.

## Progression and unlocks

- Appears after the first harvest or the first strip trial.
- First task: install on one field and read a pass.
- Later layers: comparing varieties across years, planning harvest order, combining with strip trials for high confidence.
- Teaching beat: "a noisy number used well beats a perfect number you never get".

## Failure and recovery

- **Duplicate monitor:** "This field already has a yield monitor." with the existing one; no cash taken.
- **No field:** picker explains the binding.
- **Insufficient cash:** price and cash shown.
- **Expired monitor:** estimates revert to the default band with a "replace" CTA.
- **Too little data for a trial:** "Confidence: none - 0 of 3 years complete" with what is needed.
- Every failure leaves cash and sensor state untouched.

## Workers and automation

- Installation consumes owner hours; the crew panel shows the duty.
- Harvest work orders carry the monitor-backed estimate into the plan queue.
- In the AI cockpit, the model's variety or harvest decisions are shown with the estimate and band it relied on.

## Accessibility and comfort

- Estimates always pair a number with a band and a word.
- Units follow the crop (bu/ac, lb/ac, kg) and use tabular figures.
- Comparison verdicts are text, not colour-only.
- Charts have text summaries.
- Dialogs trap focus; purchases are announced.
- Reduced motion disables bar animations.
- **Keyboard and width:** the variety table's headers sort with the keyboard and its rows are reachable by Tab; Escape closes the install dialog and returns focus to the sensor strip; at 360 px the comparison table stacks variety by variety without horizontal overflow and every target is 44 px.
- **Axe and names:** the harvest and strip-trial surfaces are axe-clean for serious/critical violations, and each verdict's accessible name matches its visible text ("No clear difference - bands overlap").

## Player mental model and learnability

- **Prerequisites:** the student knows yield is measured per field and that varieties can differ.
- **Likely misconception:** the monitor reveals true yield. The honesty note and the band on every estimate must say otherwise.
- **First success:** install on one field, read one pass with its band, then compare two varieties and get a verdict.
- **Teaching order:** pass estimate, the band, variety comparison, strip-trial confidence.
- **Safe practice:** comparisons are non-committal and the canonical harvest record stays separate from the device estimate.

## Usability risks

- **Reading overlapping bands as a winner** - prevention: the plain verdict "no clear difference - bands overlap"; recovery: an explanation of what would separate them.
- **Installing on no field** - prevention: the picker explains the one-field binding; recovery: choose a field.
- **Installing a duplicate monitor** - prevention: the existing one is shown; recovery: no cash taken.
- **Treating a strip trial as conclusive with no replicates** - prevention: confidence "none - 0 of 3 years complete" with what is needed; recovery: wait for more years.
- **A missing pass estimate read as zero yield** - prevention: "no estimate yet" until a pass is recorded; recovery: the canonical harvest record stays separate and visible.
- **The monitor's estimate mistaken for the settled harvest yield** - prevention: "monitor-backed estimate" on every card; recovery: the harvest record shows the settled value.

## Emotional experience and pacing

- **Before:** curiosity - "my own numbers".
- **During:** analytical satisfaction comparing varieties side by side.
- **After:** better harvest choices; humility about noise.
- **Peak and ending:** a separated variety comparison is the peak; the pooled strip-trial result is the ending. Remove false confidence.

## Juice and feedback moments

- **Pass yield** (level 2): the estimate counts in with its band drawn around it; reduced motion: final values; sound: combine rumble, opt-in.
- **Variety verdict** (level 1): the verdict line resolves to "bands overlap" or "B looks higher"; reduced motion: same; sound: none.
- **Strip trial pooled** (level 3): the interval tightens across years; reduced motion: final values; sound: none.

## Open questions

- Will students read "bands overlap" as "no difference" or as "maybe a difference"?
- How many passes before an estimate feels usable?
- Should the monitor ever influence the sale, or only next year's plan?

## Acceptance criteria

- [ ] A student can buy, install and read a monitor without reading JSON or a tool name.
- [ ] Yield is always an estimate with a band; hidden truth is never shown.
- [ ] A duplicate or unbound install is refused without taking cash.
- [ ] The estimate changes a real variety, strip-trial or harvest decision.
- [ ] The purchase posts once, persists through the year boundary and is counted once in NAV.
- [ ] The canonical yield record is unaffected by the device.
- [ ] No raw tool name, JSON or sensor id appears on the shop, harvest or comparison surface; the device is named "Yield monitor".
- [ ] Every estimate is a number with a band and a confidence word; a missing estimate is stated, not zero.
- [ ] The install field is a picker; a duplicate install is refused without cash taken.
- [ ] The variety verdict is plain text and never implies a winner when bands overlap.
- [ ] A test names the honesty behaviour: the monitor never renders the hidden yield draw and the canonical harvest record is unchanged by it.

## Core dependencies (out of scope)

- Hidden yield draws, noise multipliers, strip-trial statistics and residual valuation are engine-owned. The UI displays only published estimates and bands.
- Sensor catalog rows are content; the UI reads them.
- Harvest yield settlement is owned by the crop system; the monitor observes it but cannot change it.
