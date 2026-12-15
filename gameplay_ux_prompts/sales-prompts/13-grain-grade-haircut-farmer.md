# Grain grade haircut - gameplay UX prompt

> Adapted from `prompts/sales-prompts/13-grain-grade-haircut-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The student feels the elevator's sample probe go into the truck: the grade comes back, the price drops, and the farmer has to understand exactly why and what could have been done about it.

## Goals

- Make grade visible on every lot and every quote, with the discount it causes shown as bushels and dollars.
- Teach what moves grade: moisture, test weight, damage, foreign matter, sample grade, contamination.
- Give the player levers before the sale: clean, dry, blend only where legal, route to a buyer with different standards, or hold.
- Make the settlement ticket show the grade line item, never just a lower total.
- Compare buyers fairly: the same lot, the same grade, the same deductions.
- Ensure the player never sees two contradictory grades for the same lot in two panels.

## Where it appears

- **Guided Farm:** a Grade badge on the lot card, the elevator offer card, the "improve before you sell" suggestion and the settlement ticket.
- **Manual:** the spot sale form, the buyer matrix, the grain handling tools and Records → Crops → Grade guide.
- **AI cockpit:** a decision card showing the model reading grade, comparing buyers and choosing clean, dry, hold or sell.

## Core loop

1. **Notice.** "Corn lot A · Grade 2 · estimated discount $0.18/bu".
2. **Read.** The grade panel explains the drivers, the discount ladder and what Grade 1 would require.
3. **Improve or compare.** The player checks cleaning, drying and buyer options, with each option's cost and expected grade.
4. **Confirm.** The sell dialog previews gross at the buyer's grade, the discount line, fees and net.
5. **See.** The settlement ticket lists the grade, the discount per bushel and the total deduction.
6. **Do next.** The player cleans or dries the rest, or keeps this buyer for next time.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read a lot's grade | Lot card → Grade | none | Grade, drivers, discount estimate |
| Compare buyers | Market desk → Buyers | crop, lot | Grade-adjusted quotes side by side |
| Clean grain | Grain handling → Clean | lot, screen | Cost and expected grade change |
| Dry grain | Grain handling → Dry | lot, target moisture | Cost and expected grade change |
| Request a sample | Elevator card → Sample | lot | Buyer sample result with grade |
| Sell the lot | Elevator card → Sell | lot, quantity, buyer | Preview, then a settlement ticket |
| Read the grade guide | Records → Crops → Grade | crop | Bands, common causes, how to improve |
- **Control specificity:** the sell dialog picks the lot and the buyer from lists whose rows carry grade and net (never a bare id); quantity is a whole-bushel stepper bounded 1 to the lot with the lot total as its default; the sample request is one click and states its cost and wait on the button.

## Screens and panels

- **Grade badge.** Letter or number grade plus a short cause ("Grade 2 · low test weight").
- **Grade panel.** Current grade, each grading factor with its value and band, the discount schedule for this crop, and an "improve" section.
- **Discount ladder.** Grade 1 to sample grade with $/bu and a worked example on 1,000 bu.
- **Buyer comparison.** Buyer, headline bid, grade adjustment, other deductions, net per bushel and net total for the same lot.
- **Settlement ticket.** Quantity, price, grade line ("Grade 2 discount −$0.18/bu = −$720"), moisture, other fees, net.
- **Grade guide.** A student-friendly page: what each grade means, what causes a downgrade, and what a farmer can do.
- **Empty state.** "No grain sampled yet. Harvest or open a stored lot to see grade."

## Feedback and consequences

- Before the sale: the expected grade and its uncertainty ("likely Grade 2; a sample may come back Grade 3"), the discount, and the net across buyers.
- After the sale: the actual buyer grade and the difference from the estimate, attributed.
- Cleaning/drying shows a before/after grade estimate and a cost, with a break-even line.
- Every deduction is a named line; the total is never a mystery.
- If two engine views disagree on grade, the UI must show one authoritative grade and hide or reconcile the other; it must never display both as if both were true.
- The deal is visible before commitment: the sell dialog's deal block shows gross at the buyer's grade, the discount line, fees and net before Review - the same lines the settlement ticket will carry, in the same order.
- The sell dialog ends in an in-dialog receipt (grade applied, discount, fees, net, "Do another lot") that stays until dismissed; the estimate-to-actual difference is attributed there, not in a toast.

## Progression and unlocks

- First harvest: the grade badge and the guide.
- After the first elevator sale: the discount ladder and buyer comparison.
- After the first downgrade: cleaning and drying actions.
- Later: specialty buyers with tighter standards, contracts with grade requirements, and blending rules where legal.

## Failure and recovery

- **Sample grade:** a clear notice with the reason and the options (dry, clean, sell at a feed discount, divert).
- **Buyer rejects the lot:** the rejection letter names the factor and the next buyer or treatment.
- **Grade disagreement between screens:** treated as a defect state; the player sees one grade with a "report this" action, not two numbers.
- **Too wet or too dirty to sell:** the card offers the drying or cleaning path and its cost.
- **Contract grade requirement missed:** the contract card explains the penalty or downgrade before the delivery.

## Workers and automation

- Grain handling consumes crew and machine time; the plan queue shows the cleaning/drying jobs.
- An automation can "sample every stored lot weekly" or "alert when grade drops", with a rule summary and a log.
- The elevator relationship card shows standing and the named contact; better standing can mean more flexible terms, not a different grade.

## Accessibility and comfort

- Grades are text and letter, with color only as a secondary cue.
- The ladder is a real table with headers and a keyboard path.
- Discounts show both per bushel and total for a stated quantity.
- Screen readers announce the ticket line by line.
- Plain-language mode defines test weight, foreign matter and sample grade.
- Keyboard path: lot card → Grade → Compare buyers → Sell → Review → receipt; focus starts on the lot picker and returns to the lot card on close.
- At 360 px the discount ladder and buyer comparison stack into cards with no horizontal overflow, rows and grade chips are at least 44 px, and axe reports no serious/critical violations with the grade panel and sale dialog open; the badge's accessible name carries the visible cause ("Grade 2, low test weight").

## Player mental model and learnability

- **Prerequisites:** the student has harvested grain and seen a moisture or test-weight number.
- **Likely misconception:** grade is fixed and the buyer's lower total is arbitrary. The grade panel must show each factor, its band and the exact discount line.
- **First success:** read a lot's grade drivers, compare two buyers on the same lot, and see the discount as its own ticket line.
- **Teaching order:** grade badge, grading factors, the discount ladder, buyer comparison, then cleaning and drying to improve.
- **Safe practice:** the grade panel and buyer matrix are read-only, and cleaning or drying previews cost and expected grade before commitment.

## Usability risks

- **Seeing two grades for one lot** - prevention: one authoritative grade source is labelled and panels never show a second conflicting number; recovery: a "report this" action flags a disagreement instead of displaying both.
- **Blending away a premium lot** - prevention: the segregation warning shows the band and the value lost before blending; recovery: split lots next time, with the note on the panel.
- **Ignoring discounts until the ticket** - prevention: the estimated discount appears on the lot card; recovery: the ticket itemizes every deduction.
- **An unsampled lot read as a zero discount** - prevention: the lot shows "not sampled" and no discount figure until a sample exists; recovery: the sample action sits on the same card with its cost and wait.
- **A disabled Sell with an invisible reason** - prevention: when the buyer will not take the grade or the lot is unsampled, the button carries the reason in text; recovery: the dialog offers the route that clears it (sample, another buyer, hold).

## Emotional experience and pacing

- **Before:** optimism about the crop.
- **During:** the probe result lands - a small deflation if the grade is lower than hoped.
- **After:** agency - clean, dry, route or hold are real levers.
- **Peak and ending:** the buyer comparison on one lot is the peak; the settlement ticket with the grade line is the ending. Remove the feeling that the buyer can invent a number.

## Juice and feedback moments

- **Grade badge** (level 1): the letter appears with a short cause; reduced motion: same; sound: none.
- **Sample result** (level 2): factors fill in one by one with values and bands; reduced motion: all at once; sound: none.
- **Settlement ticket** (level 3): the grade discount line reveals before the net; reduced motion: full ticket; sound: none.

## Open questions

- Do students act on the discount ladder, or only on the final price?
- Is cleaning or drying usually worth it in the first season, and does the break-even line teach that?
- When two engine views disagree on grade, is a defect flag enough, or does the player need a support path?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every lot shows a grade and the factors behind it.
- [ ] The discount appears as its own line on the settlement ticket.
- [ ] Buyer comparison uses the same lot and shows every deduction.
- [ ] The same lot never displays two conflicting grades in different panels.
- [ ] Improvement actions show cost, expected grade and break-even before commitment.
- [ ] The same seed produces the same buyer grade and the same settlement.
- [ ] No raw tool name, JSON or lot id appears on the grade panel, buyer comparison or ticket; an id appears only in a hover title where it disambiguates two lots.
- [ ] The sell dialog shows grade, discount, fees and net before Review, and ends in a receipt that stays until dismissed.
- [ ] Every ladder number is bounded (Grade 1 to sample grade), labelled ($/bu and total for a stated bushel count), and the worked example states its quantity.
- [ ] At 360 px the ladder and comparison have no horizontal overflow, targets are 44 px, and axe is clean with the sale dialog open.
- [ ] A test names that an unsampled lot shows no discount and cannot be sold as if it had one.

## Core dependencies (out of scope)

- How grade is formed on the lot and which grade helper actually reaches settlement.
- The elevator settlement ticket and the discount schedule data.
- Buyer standards and the spot sale path.
- Any recalibration of grade discounts.
