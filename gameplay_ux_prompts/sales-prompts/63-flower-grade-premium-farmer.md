# Flower grades and buyer standing - gameplay UX prompt

> Adapted from `prompts/sales-prompts/63-flower-grade-premium-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Become the grower whose A-grade flowers are known by name: understand exactly why each bunch graded the way it did, see the price ladder from cull to A, and build buyer relationships that multiply the premium - knowing the grade is earned in the field, never typed in at the sale.

## Goals

- Make the grade ladder tangible: A, B, C and cull with a visible haircut at each step and the reasons behind the grade.
- Make standing a visible relationship: a buyer trust score that scales the price and moves with delivery behaviour.
- Teach that grades are earned: the lot carries its grade from harvest, and the sale screen offers no way to relabel it.
- Give the player a clear "what would improve this grade" hint: stem length, bloom count, turgor, damage, vase life.
- Keep the combined price breakdown (grade x standing) inspectable before and after the sale.

## Where it appears

- **Guided Farm:** a "Flower Quality" card on the farmstead map, a Grade Inspector on each bunch lot, and buyer standing badges on the Market board.
- **Manual:** Holdings > Bunch lot > Grade tab, and More Tools > Markets > Buyers for standing detail.
- **AI cockpit:** a quality job view showing the grade read, the standing input and the final price the model settled at.

## Core loop

1. **Notice** the Quality card: today's bunch lots by grade, the average grade and any standing change.
2. **Inspect** a lot to see its grade and the reasons.
3. **Choose** a buyer based on standing-adjusted price previews.
4. **Sell** and see the combined breakdown settle.
5. **Improve** agronomy or delivery reliability to climb the ladder.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Inspect grade | Bunch lot > Grade tab | Lot | Shows grade, dimension scores and improvement hints |
| Preview price | Market board > buyer > lot | Buyer, lot | Shows base, grade adjustment, standing multiplier and net |
| Sell bunches | Market board > buyer > "Sell" | Lot, quantity | Posts the combined price and moves standing |
| View standing | Buyer card > Standing | Buyer | Shows score, band and recent delivery history |
| Compare buyers | Market board > "Compare" | Lot | Side-by-side grade and standing adjusted quotes |
| Pick buyer | Market board > buyer list | Buyers with standing band and accepted grades; a suspended buyer is disabled with the reason | Price ladder updates for that buyer |
| Set quantity | Sale dialog > Quantity | Whole bunches, 1 to the lot's bunches, default the whole lot | Net at the chosen buyer updates |

## Screens and panels

- **Grade Inspector:** four ladder rungs (A, B, C, cull) with the current grade highlighted, the haircut at each rung, dimension bars (stem length, blooms, turgor, damage, vase life) and plain-language reasons.
- **Price ladder card:** a small table - base price, grade multiplier, standing multiplier, final net - updating live as the buyer changes.
- **Buyer standing widget:** score out of 100, a band name (Trusted, Reliable, Watch, Suspended), a sparkline and the last five outcomes.
- **Lot badge:** grade chip on the lot everywhere it appears, with the same icon and color.
- **Empty state:** "No graded flower lots yet. Harvest your stand to see quality."

## Feedback and consequences

- **Before commitment:** the full ladder breakdown and a warning when standing is low or the buyer is suspended.
- **After commitment:** journal line ("Sold 80 A-grade bunches at standing 78: base $90, grade +0%, standing +14% - net $82.08"), updated standing and the lot debit.
- **Warnings:** "This buyer is suspended - sales are blocked", "Standing fell 8 points after an unfulfilled order", "Cull grade sells only to the cull buyer".
- **Never hide:** the haircut at each grade, the standing multiplier, or the fact that the grade cannot be changed at sale time.
- **In-dialog receipt:** the sale dialog keeps the settled breakdown on screen - base, grade adjustment, standing multiplier, net - plus the standing change, with "Sell another" and "Done".
- **The deal before commitment:** Review restates the ladder (base x grade x standing = net) with the buyer's band and a warning when standing is low; the standing multiplier is labelled the buyer's current rate, not a promise for tomorrow.

## Progression and unlocks

- **New player:** the grade ladder shows A/B/C at first; cull and the cull buyer appear after the first bad lot.
- **Mid game:** standing bands unlock premium buyers, and the compare view unlocks after two buyers are known.
- **Later:** grade history charts, buyer-specific preferences and the AI cockpit's quality-vs-price summary.

## Failure and recovery

- "This lot is graded C; the premium florist only takes A and B. Try the wholesale buyer or improve growing conditions." -> button "See buyers for C".
- "Buyer standing is Suspended. Deliver reliably elsewhere to rebuild it." -> button "View standing".
- "The grade on the sale form can't be edited - it comes from the lot." -> the field is read-only with a tooltip.
- A failed sale leaves the lot and cash unchanged and stays in the journal.

## Workers and automation

- Harvest timing and post-harvest cooling are work orders; the crew panel shows the effect on grade.
- A quality monitor can alert when a lot's vase life is dropping; it never re-grades.
- AI mode: the cockpit shows the grade the model read, the buyer it chose and the standing outcome.

## Accessibility and comfort

- Keyboard path from Quality card -> lot -> buyer -> sale dialog.
- Grades use letter plus label plus shape icon, never color alone.
- Dimension bars have numeric values and a text summary.
- The price ladder is readable as a table and announced row by row.
- Reduced motion disables the ladder fill animation.
- At 360 px the ladder table collapses to stacked rows (label above value) and the sale dialog becomes a bottom sheet; no horizontal overflow, and buyer rows and the compare toggle keep 44 px targets.
- Axe is clean of serious/critical findings on the inspector and sale dialog, and the buyer's accessible name matches its visible text ("Trusted, 78 of 100", not a buyer id).

## Player mental model and learnability

- **Prerequisites:** the student knows a bunch lot has a grade and that a buyer's price differs from the base market price.
- **Likely misconception:** the grade can be improved at the sale screen. It is earned at harvest, so the sale form must show the grade as read-only with its source.
- **First success:** inspect an A-grade lot, compare two buyers' standing-adjusted quotes and sell at the better one.
- **Teaching order:** read the ladder, inspect the dimensions, compare buyers, sell, then watch standing move.
- **Safe practice:** the first sale is one lot against two buyers, with no suspension and no standing loss possible.

## Usability risks

- **Trying to relabel a lot at sale** - prevention: the grade field is read-only with a tooltip "comes from the lot"; recovery: the inspector shows the agronomy hints that would raise the next lot.
- **Selling to a suspended buyer** - prevention: the buyer card shows the suspended band and the sale button is blocked; recovery: the block offers "View standing" and an alternative buyer.
- **Misreading the haircut ladder** - prevention: each rung shows its haircut as a number and a reason; recovery: the price ladder updates live when the buyer changes.
- **Losing standing without a cause** - prevention: the standing widget lists the last five outcomes; recovery: each delta links to the delivery that caused it.
- **A grade chip that looks editable** - prevention: the sale form renders the grade as read-only text with its source ("graded at harvest, day 88"); recovery: the inspector's improvement hints are the only suggested change, and they point at agronomy, not the form.
- **A missing standing score read as zero** - prevention: a new or unpublished standing shows "No standing yet - first sale sets it" instead of 0; recovery: the price card labels the multiplier "(default)" until the score exists.

## Emotional experience and pacing

- **Before:** curiosity about why a bunch graded as it did.
- **During:** analytical engagement with the dimension bars and the buyer comparison.
- **After:** pride when an A-grade earns a premium; motivation, not shame, at a C.
- **Peak and ending:** the combined grade-and-standing breakdown settling is the peak; the journal line with the multiplier is the ending. Remove the feeling that the grade was a black box.

## Juice and feedback moments

- **Grade inspector open** (level 1): the ladder highlights the current rung with its haircut and reasons; reduced motion: same; sound: none.
- **Buyer comparison** (level 1): the price ladder table updates per buyer as the selection changes; reduced motion: same; sound: none.
- **Sale settled** (level 2): the net price counts up as grade and standing multipliers apply; reduced motion: final net with both multipliers shown; sound: coin drop, opt-in.
- **Standing band change** (level 2): the band name and sparkline step up or down with the outcome; reduced motion: instant band; sound: none.

## Open questions

- Is a letter grade (A/B/C/cull) enough, or do students need the dimension scores explained one by one?
- Should the cull buyer be introduced with the first cull lot or earlier as a warning?
- Does showing the standing multiplier build trust or invite gaming?

## Acceptance criteria

- [ ] A student can inspect a grade, compare buyers and sell without reading JSON or a tool name.
- [ ] Every grade shows its haircut and the reasons behind it.
- [ ] The grade cannot be edited at sale time, and the UI says where it came from.
- [ ] Standing is shown with its band, score and the events that moved it.
- [ ] The combined grade-and-standing price is previewed before settlement.
- [ ] A suspended buyer blocks the sale with an explanation and an alternative.
- [ ] The result is visible in the journal/inbox and can be inspected from the lot.
- [ ] A failed sale leaves the lot, cash and standing unchanged.
- [ ] No raw tool name, JSON or buyer id appears on the market board; buyers are named and banded.
- [ ] Every number is bounded and unit-labelled: quantity is whole and capped by the lot, the haircut and multiplier carry %, and the net carries $.
- [ ] Current state sits beside the choice: the lot's grade and the buyer's standing band stay visible while the quantity changes.
- [ ] The sale ends in an in-dialog receipt with the full ladder and the standing change, and the journal line keeps both multipliers.
- [ ] A 360 px render of the inspector and sale dialog has no horizontal overflow and passes axe with no serious/critical findings.

## Core dependencies (out of scope)

- The exact grade haircuts, dimension thresholds and standing-to-price formula are engine calibration; the UI displays stable values.
- Which grades a buyer accepts and buyer catalog records are catalog truth.
- Grade derivation from stand health and post-harvest decay is engine truth.
- Standing bounds and the events that move standing are engine rules; the UI explains the outcome.
