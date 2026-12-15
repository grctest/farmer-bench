# Test weight and protein - gameplay UX prompt

> Adapted from `prompts/sales-prompts/16-test-weight-protein-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The student feels like a quality-minded grower: nitrogen timing is a lever, the sample at harvest is a report card, and the difference between a feed lot and a malting lot is real money.

## Goals

- Make quality visible at harvest: test weight, protein and the band each one lands in.
- Show the price ladder per band, so the player sees what one more tenth of a percent is worth.
- Teach that nitrogen can raise protein but costs money and carries risk; the target is a band, not a maximum.
- Reward segregation: a high-protein lot should not be blended away with a low-protein one.
- Make malting and specialty contracts legible: requirements, premium, tolerance and rejection rules.
- Keep the sample honest: one lab result, one unit, one time stamp.

## Where it appears

- **Guided Farm:** a Quality card on the harvest banner and lot card, a "protein target" suggestion during the growing season and the elevator band ladder.
- **Manual:** the lab sample action, the lot segregation tool, the malting contract form and Records → Crops → Quality.
- **AI cockpit:** a decision card showing the model reading the sample, choosing a band buyer and signing or declining a contract.

## Core loop

1. **Notice.** "Barley sample: protein 12.8% · feed band · test weight 62 lb/bu".
2. **Read.** The Quality card shows both bands, the price at each band and what the next band requires.
3. **Plan.** During the season, the nitrogen planner shows the target band and the cost of one more split.
4. **Segregate.** At harvest, the player routes lots into separate bins by band instead of blending.
5. **Confirm.** The sale dialog shows the buyer's band, the premium or discount and the net.
6. **See.** The settlement ticket shows test weight, protein, the band applied and the price effect.
7. **Do next.** The player signs a malting contract for the best lot or keeps the feed lot for a different buyer.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Sample a lot | Lot card → Sample | lot | Test weight, protein, band, time |
| Read the band ladder | Market desk → Quality bands | crop | Bands and price per band |
| Plan nitrogen | Crop card → Nitrogen | target band, timing | Cost, expected protein, risk |
| Segregate lots | Harvest → Route | lot, bin | Separate lots per band |
| Sign a malting contract | Buyer card → Contract | lot, quantity, terms | Contract with premium and tolerances |
| Sell by band | Buyer card → Sell | lot, buyer | Preview with band price |
| Read quality history | Records → Crops → Quality | crop, year | Samples, bands and realized prices |
- **Control specificity:** the sample dialog picks the lot and the lab from lists (the lab carries cost and lead time), and the nitrogen planner's target band is a select with the price effect on each option; the split quantity is bounded to the crop's allowed nitrogen with a unit chip (lb/ac).

## Screens and panels

- **Quality card.** Test weight with its threshold, protein with its band, a two-row band ladder with the player's marker, and the price at each band.
- **Band ladder.** Feed, food, malting or the crop-specific bands, each with the requirement and the premium or discount; the player's current lot highlighted.
- **Malting contract offer.** Requirements (protein range, test weight, moisture, damage), premium, delivery window, tolerance and the penalty for missing the band.
- **Segregation panel.** Bins and lots with their band, a "keep separate" warning when two lots would blend, and the value lost if blended.
- **Nitrogen planner link.** Target band, current expected protein, one-more-split cost and the marginal value if it crosses a band.
- **Empty state.** "No samples yet. Harvest a crop or sample a stored lot."

## Feedback and consequences

- Before the sale: both quality values, the band they hit, the premium/discount, and the next band's gap ("0.4% more protein would pay +$0.40/bu").
- Before nitrogen: the cost, the expected protein gain and the chance of crossing a band, phrased as an estimate.
- After the sale: the ticket line for test weight and protein, with the band applied.
- Blending shows the value lost or gained before the player confirms; it is never accidental.
- A malting contract that is short or off-spec shows the penalty before delivery.
- The deal is visible before commitment: the sale dialog highlights the buyer's band on the ladder and shows the premium or discount on the deal line, with the next band's gap marked as an estimate.
- The sample and the sale end in a receipt (test weight, protein, band, timestamp, price effect, "Sell another lot"); the contract's receipt stamps the premium and tolerances it signed, and no result closes into a toast.

## Progression and unlocks

- First grain harvest: test weight and a single band.
- After the first sample: protein and the band ladder.
- After the first storage: segregation.
- After the first malting offer: contracts and tolerances.
- Later: crop-specific quality buyers and multi-year quality memory.

## Failure and recovery

- **Protein below the contract band:** the malting buyer rejects it; the card offers the feed sale, a blend only if legal, or a different buyer.
- **Lots accidentally mixed:** the panel shows the blended band and the lost premium, with a "split next time" note.
- **Sample disputed:** a retest action with cost and time, and one authoritative result shown.
- **Contract shortfall:** the penalty preview and the options (buy grain, negotiate, accept the penalty).
- **Wrong unit:** pounds per bushel versus percent are always labeled and never swapped.

## Workers and automation

- The crop consultant can recommend a nitrogen split and a target band; the player still decides.
- Automation can "route high-protein loads to bin 3" with a rule summary and a log.
- Hauling and sampling take worker and machine time.

## Accessibility and comfort

- Bands are named and numbered; color is secondary.
- Protein and test weight always show units (%, lb/bu) and the sample date.
- The ladder is a table with headers, not a graphic only.
- Malting contracts are summarized in a plain list before the legal-style text.
- Reduced motion disables the marker slide.
- Keyboard path: lot card → Sample → ladder → buyer → Sell → receipt; the ladder table is reachable row by row and Escape returns focus to the lot card.
- At 360 px the band ladder stacks into rows with no horizontal overflow, marker and stepper targets are 44 px, and axe reports no serious/critical violations with the sale dialog open; protein is announced as "12.8 percent", never the bare number.

## Player mental model and learnability

- **Prerequisites:** the student has a harvested grain sample and has seen a price per bushel.
- **Likely misconception:** more protein is always better, or high- and low-protein lots can be blended freely. The band ladder must show the target band, and blending must show value gained or lost.
- **First success:** sample a lot, read its band, and sell it to a buyer paying for that band with the ticket line applied.
- **Teaching order:** sample at harvest, read test weight and protein bands, segregate lots, plan a nitrogen split, then a malting contract.
- **Safe practice:** the band ladder and sample result are read-only, and the nitrogen planner shows cost and expected gain before a split is committed.

## Usability risks

- **Blending a premium lot into a feed lot** - prevention: the segregation panel warns and shows the value lost before the merge; recovery: the history explains the blended band.
- **Treating a protein estimate as a settlement** - prevention: the nitrogen planner labels expected protein as an estimate and the ticket uses the lab sample; recovery: the sample is the one authoritative result.
- **Signing a contract without reading tolerances** - prevention: the contract card lists requirements and penalties before signing; recovery: the shortfall preview offers buy grain, negotiate or accept.
- **An unsampled lot read as a band** - prevention: no band price is shown until a sample exists ("not sampled" on the card); recovery: the sample action is on the card with its cost and wait.
- **A disputed sample shown twice** - prevention: one authoritative result is labelled and a retest replaces it rather than sitting beside it; recovery: the retest receipt states which result now governs the ticket.

## Emotional experience and pacing

- **Before:** curiosity about the sample report card.
- **During:** craft - nitrogen timing as a lever, segregation as care.
- **After:** pride when a lot hits the malting band; a fair feed price when it does not.
- **Peak and ending:** the malting contract offer is the peak; the settlement ticket with the band line is the ending.

## Juice and feedback moments

- **Sample result** (level 2): test weight and protein fill the band ladder with the player's marker; reduced motion: static marker; sound: none.
- **Band crossed** (level 2): the marker moves into the next band and the price line updates; reduced motion: number update; sound: one soft chime, opt-in.
- **Contract signed** (level 3): the premium and tolerances stamp onto the contract; reduced motion: static contract; sound: none.

## Open questions

- Do students target a band or chase the maximum? The ladder's wording decides a lot.
- Is segregation understood before the first blended loss?
- Does a malting premium teach quality better than a feed discount?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The harvest sample shows test weight, protein, band and sample time.
- [ ] The band ladder shows the price effect of each band.
- [ ] Segregation warns about value lost to blending before it happens.
- [ ] A malting contract shows its requirements and penalties before signing.
- [ ] The settlement ticket applies the same band the player saw.
- [ ] The same seed produces the same samples, bands and settlements.
- [ ] Test weight (lb/bu) and protein (%) are bounded, unit-labelled and time-stamped; no unit is swapped anywhere in the flow.
- [ ] The sale dialog shows the buyer's band and its price effect before Review, and the receipt applies that same band.
- [ ] An unsampled lot reads "not sampled" with no band price, never a feed-band default.
- [ ] At 360 px the ladder has no horizontal overflow, targets are 44 px, and axe is clean with the sale dialog open.
- [ ] A test names that the band shown in the ladder is the band applied on the ticket.

## Core dependencies (out of scope)

- The nitrogen-to-protein response and whether that protein reaches the harvested lot and the grade.
- The malting quality rule and whether its premium reaches settlement.
- Yield and quality interplay, plus the band tables and buyer requirements.
