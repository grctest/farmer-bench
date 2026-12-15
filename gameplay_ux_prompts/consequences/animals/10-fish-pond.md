# Consequence audit: fish pond - gameplay UX prompt

> Adapted from `prompts/consequences/animals/10-fish-pond.md`. Focus: the Guided Farm experience of water, oxygen, disease, mortality, harvest refusal and recovery in the farm pond.

## Player fantasy

You own a farm pond. You want to feel the quiet work of water - the stock, the feed, the evening check - and the honest chain when the pond turns: a hot week, low oxygen, a skipped care day. And recovery is physical: aerate, treat, repair, wait for water - with the harvest weight and grade telling you what survived.

## Goals

- **See the baseline:** pond ids, field and acres, installed year and day, fingerlings, growth days, health, survival, ration, last care, water delivered and shortage, residue and lot ids.
- **Name the trigger:** overstocking, skipped care, an over or under ration, drought curtailment, an oxygen crash, disease pressure, or an out-of-season action.
- **Feel the first effect:** health, survival, fingerling count, ration stamp, water shortage, a notice or the disposal ledger change - visibly.
- **Watch it compound:** mortality under the daily rate, health decline, stalled growth and disposal debt accrue under clear bounds.
- **See it spread:** the field and structure, water sources, weather, harvest work orders, inventory lots, buyers and shared labour and cash.
- **Find it again after the year boundary:** pond condition and resale value, the stocked year, growth days, residue, water stamps, mortality debt and lot grade survive the rollover.
- **Act on the first warning:** a pond card that names the cause, severity, affected ids, deadline and the enabling action before the stock is lost.
- **Recover at a real cost:** care, correct the ration, aerate, treat, repair, wait for water, rebuild - charged once and bounded, with residual damage kept.
- **Face the buyer:** dead, unsaleable, immature or grade C fish are discounted or refused at every outlet.
- **Reconcile:** fingerling, feed, care and disposal cash, inventory removal, liabilities and NAV exactly once.

## Where it appears

- **Guided Farm:** the Pond desk (pond list and pond card), the water card, the oxygen card, the disease card, the ration card, the harvest work order, and the fish sale gate.
- **Manual:** the pond tool group and its schema-driven forms - brief.
- **AI cockpit:** the pond view with calls, deltas and rejected codes - brief.

## Core loop

1. **Notice** the pond card: health, survival, water, oxygen, disease, care due, harvest ready.
2. **Choose** the next action: stock, care, ration, aerate, treat, repair, harvest, sell.
3. **Confirm** with the cost and the expected effect.
4. **See** the survival and grade settle and the journal line post.
5. **Review** whether the pond recovered or the mortality debt still carries the damage.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Build pond | Pond desk | Field, acres | Creates a `POND-<year>-<n>` at the per-acre capital cost |
| Stock fingerlings | Pond card | Count | Stocks in season under the per-acre cap |
| Care | Pond card | Ration `plan`, `under`, `over` | Posts the care cost and sets feeding |
| Aerate | Oxygen card | - | Raises oxygen at a posted cost |
| Treat | Disease card | Product | Lowers disease pressure at a posted cost |
| Repair | Pond card | - | Restores a damaged structure |
| Harvest | Harvest card | Work order | Creates the fish lot from the pond |
| Sell fish | Sale gate | Lot, quantity | Settles at the grade multiplier, subject to the lien guard |

- Stocking is bounded by the per-acre cap and shows the remaining allowance and the fingerling cost; ration is the three-way choice (`plan`, `under`, `over`) with each effect shown and `plan` as the default; a new pond's field is a picker over owned fields with the per-acre cost totalled.
- The pond picker lists ponds by field and acres; harvest requires an active work order chosen from the pond's own orders; no pond id (`POND-<year>-<n>`) is typed or shown as a label.
- Quantity to sell is bounded by the lot's fish and unit-labelled; the aeration and treatment actions are priced one-tap actions, not fields.

## Screens and panels

- **Pond header:** field and acres, fingerlings, growth day, health, survival, residue.
- **Water card:** litres delivered against the per-acre need, the shortage percentage, and the drought note.
- **Oxygen card:** oxygen percentage, the alert threshold, and the aeration action with its cost.
- **Disease card:** disease pressure, the alert threshold, and the treatment action.
- **Ration card:** `plan`, `under` or `over`, and the growth and stress effect of each.
- **Harvest card:** the active work order, the grade thresholds and the ready state.
- **Sale gate:** grade multiplier, refusal codes for dead stock, inventory and quantity, and the lien guard.
- **Empty state:** "No pond yet. Build one on an owned field; fingerlings are stocked in season."

## Feedback and consequences

- **Before commitment:** the stocking cap, the feed cost, the aeration and treatment costs, and the harvest quote.
- **After commitment:** the survival, grade and journal line.
- **Warnings:** over the stocking cap, out of season, water shortage, oxygen below the alert, disease above the alert, care due, harvest ready.
- **Never hide:** a disposal debt, a grade C lot, a refused sale, or the fact that recovery is partial.
- **Receipt:** care, aeration and treatment receipts post the cost and the oxygen or disease after; a harvest receipt shows kg, grade and the disposal of dead stock; a refusal receipt keeps the code and the lien guard.
- **The deal before commitment:** before stocking, fingerlings × price and the remaining cap; before aeration, the cost and the expected oxygen; before a sale, kg × grade and the lien check.
- **Estimates stay estimates:** the harvest weight is an estimate until the fish ticket, and a missing oxygen reading is "not measured", never 100%.

## Progression and unlocks

- **New player:** build a small pond, stock in season, care, and harvest.
- **Mid game:** oxygen, disease and ration decisions.
- **Later:** multiple ponds, drought years, the lien guard, year-boundary carry-over.

## Failure and recovery

- "The pond is over its stocking cap. Growth and oxygen will suffer." -> Wait or thin.
- "Water delivery is short. Fish are stressed." -> Wait for water, reduce the load.
- "Oxygen is below the alert level. Fish are dying." -> Aerate.
- "Disease pressure is above the alert. Losses will climb." -> Treat.
- "The pond structure is damaged and leaking." -> Repair.
- "This lot is dead fish. It cannot be sold." -> Dispose.
- "There is no active harvest work order." -> Create or activate one.
- Every refusal keeps the pond selected and names the next valid action.

## Workers and automation

- Pond care and harvest are work orders. The crew panel shows who is assigned and what is skipped.
- The plan queue can stage: care -> aerate -> treat -> harvest.

## Accessibility and comfort

- Keyboard path: pond list -> pond page -> tab -> action -> confirm.
- Oxygen, disease, water and residue are icon + text.
- Numbers in litres, acres, percent, days and dollars, tabular and with units.
- Reduced motion for the oxygen gauge; no flashing on a mortality event.
- Plain copy for oxygen, disease pressure, fingerling and residue, with a tooltip on first use.
- At 360 px the pond card and the sale gate stack with no horizontal scroll; oxygen is a percentage with the alert band in words; stock and harvest are 44 px targets.
- Axe clean on the pond desk with the stocking and harvest dialogs open; the "Aerate" name includes its cost.

## Player mental model and learnability

- **Prerequisites:** fish need oxygen, water, feed and space, and a harvest needs a work order.
- **Likely misconception:** "a pond is a set-and-forget asset." The pond card shows oxygen, disease and survival moving daily.
- **First success:** a first harvest with a good grade.
- **Teaching order:** stock -> care and ration -> water -> oxygen -> disease -> harvest -> sale -> season carry-over.
- **Safe practice:** practice mode; aeration is previewed; a harvest is previewed.

## Usability risks

- **A pond is stocked out of season** - prevention: the stock action shows the season window; recovery: wait and keep the fingerlings.
- **An oxygen dip is missed** - prevention: the oxygen card shows the trend and the alert band; recovery: aerate at a cost.
- **Dead fish are sold as grade C** - prevention: the sale gate refuses dead stock with a code; recovery: dispose.
- **Trust risk: the harvest weight is an estimate until the sale settles** - prevention: label it; recovery: the fish ticket shows the final weight and grade.
- **Stocking out of season silently waits** - prevention: the stock button is disabled with the season window shown and the fingerlings kept; recovery: the pond card says when the window reopens.
- **A dead lot is sold because it looks like a C lot** - prevention: the sale gate refuses dead stock in words with the dispose action; recovery: dispose from the same receipt.

## Emotional experience and pacing

- **Before:** calm ownership.
- **During:** the daily check, then an oxygen or disease card that demands action.
- **After:** satisfaction at a harvest, or acceptance of a loss.
- **Peak and ending:** harvest day is the peak; the settlement ticket is the ending. Remove waiting without removing the water's pace.

## Juice and feedback moments

- **Stocking** (level 2): fingerlings settle into the pond and the count posts; reduced motion: static count; sound: water, opt-in.
- **Aeration** (level 2): the oxygen needle rises; reduced motion: final number; sound: aerator hum, opt-in.
- **Harvest** (level 3): the net weight and grade land on one ticket; reduced motion: final ticket; sound: quiet.
- **Mortality** (level 1): the survival number drops and the disposal cost posts; reduced motion: static number; sound: none.

## Open questions

- Should a pond be a one-season asset or carry over?
- How visible should disease pressure be without treatment?
- Should the lien guard appear in the standard ruleset?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Stocking above the per-acre cap is refused with a code.
- [ ] Water shortage raises stress and mortality and is visible.
- [ ] Oxygen below the alert triggers a notice and aeration is a paid recovery.
- [ ] Disease pressure above the alert triggers a notice and treatment is a paid recovery.
- [ ] Harvest requires an active work order and dead fish are refused at sale.
- [ ] The grade multiplier is applied at every fish outlet and cannot be relabeled.
- [ ] Pond condition, residue and disposal debt survive the year boundary.
- [ ] Stocking is bounded by the per-acre cap and refused out of season with the window shown.
- [ ] The ration control is the three-way choice with each effect shown and `plan` as the default; a new pond's field is a picker with the total capital cost.
- [ ] The harvest receipt shows kg and grade, and a dead-stock sale is refused with the dispose path.
- [ ] The pond desk at 360 px has no horizontal overflow and 44 px action targets.
- [ ] Axe reports no serious/critical violations with the stocking and harvest dialogs open.

## Core dependencies (out of scope)

- Mortality, growth, oxygen and disease models are engine calibration; the UI displays them.
- Stocking caps, season windows, grade multipliers and the sale guard are engine/catalog truth.
- Settlement and NAV are engine settlement; the UI reconciles but never recomputes.
