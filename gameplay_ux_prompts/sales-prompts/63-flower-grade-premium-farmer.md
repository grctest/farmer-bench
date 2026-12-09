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

## Acceptance criteria

- [ ] A student can inspect a grade, compare buyers and sell without reading JSON or a tool name.
- [ ] Every grade shows its haircut and the reasons behind it.
- [ ] The grade cannot be edited at sale time, and the UI says where it came from.
- [ ] Standing is shown with its band, score and the events that moved it.
- [ ] The combined grade-and-standing price is previewed before settlement.
- [ ] A suspended buyer blocks the sale with an explanation and an alternative.
- [ ] The result is visible in the journal/inbox and can be inspected from the lot.
- [ ] A failed sale leaves the lot, cash and standing unchanged.

## Core dependencies (out of scope)

- The exact grade haircuts, dimension thresholds and standing-to-price formula are engine calibration; the UI displays stable values.
- Which grades a buyer accepts and buyer catalog records are catalog truth.
- Grade derivation from stand health and post-harvest decay is engine truth.
- Standing bounds and the events that move standing are engine rules; the UI explains the outcome.
