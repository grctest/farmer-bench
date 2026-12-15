# Egg shell quality - gameplay UX prompt

> Adapted from `prompts/sales-prompts/19-egg-shell-quality-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The student feels like an egg producer at the grading table: every cracked shell is money on the floor, and a well-run hen house with good shells and happy hens earns the premium the carton promises.

## Goals

- Make egg quality visible: shell grade, cracks, dirt, size and the price each one commands.
- Show the revenue effect of shell quality in dollars per dozen, not a vague multiplier.
- Teach housing and ranging as quality levers: crowding, nesting, feed, heat and access to range.
- Make guide compliance a checklist with a payoff, so the player knows what the premium is for.
- Compare buyers: carton buyer, breaker, direct/CSA, each with different standards and prices.
- Keep the egg room loop fast and satisfying: collect, grade, pack, sell, cull.

## Where it appears

- **Guided Farm:** an Egg room card in Holdings, the morning collection task, the Housing guide card on the hen house and buyer offers in the Market desk.
- **Manual:** the collection, grading, packing and sale forms, the housing and range controls and Records → Livestock → Eggs.
- **AI cockpit:** a decision card showing the model reading shell quality and guide status, then choosing a buyer or a housing change.

## Core loop

1. **Notice.** "Egg room: 42 dozen collected · 3 cracked · shells good".
2. **Read.** The Egg room shows grade counts, the price per dozen per grade, and the housing guide status.
3. **Choose.** The player picks a buyer, sets aside cracked eggs for the breaker, or invests in housing or range.
4. **Confirm.** The sale dialog previews dozens by grade, the premium lines and the net.
5. **See.** A settlement statement and an updated hen-house card.
6. **Do next.** The player culls old hens, adjusts feed or range, and schedules the next collection.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Collect eggs | Egg room → Collect | hen house | Dozens collected, cracks recorded |
| Grade eggs | Egg room → Grade | batch | Counts by grade and defect |
| Sell eggs | Market desk → Buyer | dozens, grade, buyer | Preview and statement |
| Set aside breaker eggs | Egg room → Breaker | dozens | Lower-price but non-zero route |
| Read the housing guide | Hen house → Guide | none | Checklist and premium status |
| Adjust housing or range | Hen house → Manage | space, nesting, range | Cost and expected quality effect |
| Cull hens | Hen house → Cull | count | Reduced flock, meat/compost value |
| Read history | Records → Livestock → Eggs | date range | Production, grade, prices |
- **Control specificity:** Sell takes dozens per grade as whole-number steppers ("you have 42 dozen") and the buyer is a picker showing each grade's price; the breaker route is a visible choice with its lower price, never a hidden fallback; housing inputs are bounded with units (sq ft per hen, nest boxes).

## Screens and panels

- **Egg room.** A tray view with grade counts, a crack meter, dirty eggs, and the current value at each buyer.
- **Price per dozen card.** Carton, breaker and direct prices, with the premium lines (range, housing guide, grade) shown separately.
- **Housing guide card.** A checklist (space per hen, nest boxes, range access, feed, enrichment) with met/unmet status and the premium each unlocks.
- **Range premium card.** Access hours, weather, and the premium applied to eggs sold, not just a score.
- **Buyer offers.** Carton buyer, breaker, CSA/direct, each with standards, volume cap, pickup and price.
- **Hen house card.** Flock size, age, health, housing tier, range status and expected shell quality.
- **Empty state.** "No eggs yet. Hens start laying after they settle in."

## Feedback and consequences

- Before selling: dozens by grade, defects, premium lines and net per buyer.
- Before investing in housing or range: cost, expected premium, and payback in weeks.
- After: a statement and a journal line with the realized premium or loss.
- A shell-quality drop is attributed: "Cracks up 4% after heat stress; consider ventilation".
- The guide premium is always shown as applied or not applied; never implied.
- The deal is visible before commitment: the sale dialog lists dozens by grade, the premium lines applied or not, and the net per buyer side by side; the housing dialog shows cost, expected premium and payback in weeks before Confirm.
- The sale and the housing investment end in a receipt (grade and premium lines to the net, the guide item actually applied, payback weeks) with "Do another buyer"; the statement is read in the dialog, not only in the inbox.

## Progression and unlocks

- First hens: collect and sell eggs with a simple grade.
- After the first sale: the guide checklist and range.
- After the first quality dip: housing management and culling.
- Later: specialty egg contracts, direct channels and egg products.

## Failure and recovery

- **High crack rate:** the card names a likely cause (crowding, age, calcium, heat) and a lever.
- **No buyer for a grade:** the breaker route and the storage limit are shown.
- **Eggs spoiled by heat or cold:** the loss is recorded with the cause, and a ventilation action appears.
- **Housing guide unmet:** the checklist shows exactly which item and what it would add.
- **Flock too old:** a cull-and-replace recommendation with the economics.

## Workers and automation

- Collection and grading consume worker time; the plan queue shows the morning egg chore.
- Automation can "collect every morning" and "alert on crack rate > 5%", with a rule summary and a log.
- A poultry duty can manage housing and health; the player still approves culls.

## Accessibility and comfort

- Grades and defects are text labels with counts; color is secondary.
- Prices always show per dozen and the total.
- The tray has a list view for screen readers and narrow screens.
- Housing checklist items are plain sentences with met/unmet words.
- Reduced motion disables collection animations.
- Keyboard path: egg room → Grade → Sell → Review → receipt; the tray's list view keeps every grade and count reachable in order and Escape returns focus to the egg room.
- At 360 px the tray and the price-per-dozen card have no horizontal overflow, steppers are 44 px, and axe reports no serious/critical violations with the sale dialog open; each premium line's name matches its visible text ("Range premium $0.30 per dozen").

## Player mental model and learnability

- **Prerequisites:** the student has hens and collects eggs.
- **Likely misconception:** all eggs sell at one price, or the housing guide premium is automatic. The egg room must show grade counts, and the guide card must show met/unmet items and the premium each unlocks.
- **First success:** collect and grade a batch, sell by grade to one buyer, and see the premium lines on the statement.
- **Teaching order:** collect, grade, sell, read the guide, improve housing or range, then cull.
- **Safe practice:** the egg room shows value per buyer before the sale, and housing investments preview cost and payback before commitment.

## Usability risks

- **Cracked eggs going into a carton sale** - prevention: the crack meter and breaker route are visible at grading; recovery: set cracked eggs aside for the breaker, which pays less but not zero.
- **Claiming a guide premium that is not applied** - prevention: the premium shows as applied or not applied on the statement; recovery: the guide card explains the missing item.
- **Investing in housing with no payback** - prevention: the manage dialog shows expected premium and payback in weeks; recovery: the investment stays cancellable before confirmation.
- **A grade with no buyer read as $0.00 per dozen** - prevention: the row says "no buyer today" and points to the breaker; recovery: hold, breaker or another buyer, each with its price.
- **A disabled Sell with an invisible reason** - prevention: when eggs are reserved, too old or under withdrawal, the button names the reason; recovery: the dialog offers the breaker or the discard path with its loss.

## Emotional experience and pacing

- **Before:** the morning collection - a small ritual.
- **During:** sorting and grading should feel like a tidy, satisfying loop.
- **After:** pride in a clean tray and a fair check.
- **Peak and ending:** the first premium line on the statement is the peak; the hen-house card at a higher housing tier is the ending.

## Juice and feedback moments

- **Collection** (level 2): eggs fill the tray with grade counts and cracks flagged; reduced motion: counts only; sound: soft cluck, opt-in.
- **Sale statement** (level 2): grade and premium lines reveal to the net; reduced motion: full statement; sound: none.
- **Guide item met** (level 1): the checklist item flips with the premium it unlocks; reduced motion: same; sound: none.

## Open questions

- Do students invest in range and housing early, or only after a quality dip?
- Is the breaker route understood as a real option rather than a loss?
- Which buyer mix teaches the premium best: one premium buyer or three standards?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The egg room shows grade counts, defects and value before selling.
- [ ] Every premium or discount is a named line on the statement.
- [ ] Guide compliance shows what is met, what is missing and what it pays.
- [ ] A range or housing premium is only claimed if it is actually applied.
- [ ] A quality drop names a likely cause and a next action.
- [ ] The same seed produces the same production, grades and prices.
- [ ] Every premium or discount on the statement is a named line, and a premium is shown only when the settlement applied it.
- [ ] The sale dialog shows grade counts, premium lines and net per buyer before Review, and ends in a statement receipt.
- [ ] Prices are per dozen with the total beside them, quantities are whole dozens within the batch, and a grade with no buyer reads "no buyer today", never $0.00.
- [ ] At 360 px the tray and price card have no horizontal overflow, targets are 44 px, and axe is clean with the sale dialog open.
- [ ] A test names that the guide premium on the hen-house card equals the premium line on the statement.

## Core dependencies (out of scope)

- Whether the shell-quality multiplier and grade multiplier feed the paid price.
- Whether the housing guide and range premiums reach settlement or only a score.
- Poultry production, health and housing models that set shell quality.
- Buyer standards and price data for egg channels.
