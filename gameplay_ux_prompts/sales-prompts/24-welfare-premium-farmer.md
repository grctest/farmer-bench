# Animal welfare premium - gameplay UX prompt

> Adapted from `prompts/sales-prompts/24-welfare-premium-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Be the farmer whose animals live well: clean barns, good feed, calm handling - and see that care come back as a premium at the sale barn instead of a discount.

## Goals

- Make welfare a visible score with two honest thresholds: a premium line above 65 and a penalty below 50.
- Connect care actions the player takes to the score and the score to the sale price.
- Enforce the minimum standard on delivery: an animal below it cannot be sold as normal.
- Show processor acceptance as part of the outcome, not a surprise rejection.
- Celebrate improvement: the player should feel the difference between a welfare-first farm and a rushed one.

## Where it appears

- **Guided Farm:** a Welfare card in the farm state column, a per-herd welfare meter, the livestock sale preview and the processor card.
- **Manual:** animal-care tool forms, the welfare readout and the livestock-product sale form.
- **AI cockpit:** care decisions, welfare score changes and the premium or penalty applied at each sale.

## Core loop

1. **Notice** the welfare score and its band: premium, standard or penalty.
2. **Choose** a care action - bedding, feed, handling, vet visit - or a sale.
3. **Confirm** the action with its cost and expected score change, or the sale with its premium or penalty preview.
4. **See** the score move and the sale receipt show the welfare line.
5. **Sustain:** keep the herd above the premium line as the season changes.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Improve welfare | Welfare card > Care | Herd, care action | Costs money or time; raises the score |
| Inspect herd | Herd card | Herd | Score, band, top negative factors |
| Sell animal product | Holdings > lot > Sell; processor card | Lot, buyer | Price includes the welfare band |
| Deliver to processor | Processor card > Deliver | Lot, processor | Acceptance depends on score and standard |
| View standards | Welfare card > Standards | - | The 65 premium, 50 penalty and minimum rules in plain language |
- **Control specificity:** each care row opens a confirm with its cost (money or chore hours), expected gain as a range and its cooldown, and is disabled with the remaining cooldown in text when unavailable; the sale dialog picks the lot (with its band) and buyer (with acceptance odds), and quantity is bounded to the lot.

## Screens and panels

- **Welfare card:** big score, band label, trend arrow, threshold markers at 50 and 65, and the top three factors helping or hurting.
- **Herd meter:** one bar per herd with score and band, plus a chip for animals below the minimum standard.
- **Care drawer:** each care action as a row with cost, expected score gain and cooldown.
- **Sale preview:** base price, welfare multiplier or penalty, processor acceptance odds and net.
- **Processor card:** a "minimum standard" stamp and which lots would be rejected today.
- **Empty state:** "No livestock yet. Welfare pricing starts when you have animals to sell."

## Feedback and consequences

- **Before commitment:** score change, care cost, sale premium or penalty, and acceptance risk.
- **After commitment:** updated score, receipt line "welfare premium +X" or "welfare penalty -X", journal entry and inbox note.
- **Warnings:** "Score 52 - penalty band starts below 50", "This lot is below the minimum standard and will be rejected", "Processor acceptance drops below the standard".
- **Teaching moment:** hovering the score explains what the band means in dollars on a typical load.
- **The deal before commitment:** the sale dialog draws the 65/50 bands on the preview and shows base price, the welfare multiplier or penalty, processor acceptance odds and net; a care confirm shows cost and expected gain before it is taken.
- **The receipt is in the dialog:** care and sale each end with score before → after and the factors that moved it, the premium or penalty line, and "Care again" or "Sell another lot" - no action vanishes into a toast.

## Progression and unlocks

- **New player:** welfare card appears with the first animal purchase; a guided lesson explains the three bands.
- **Mid game:** care actions, processor acceptance and the 65 premium line.
- **Later:** welfare history, certification interplay and AI cockpit herd comparisons.

## Failure and recovery

- "This animal is below the minimum standard and cannot be delivered." -> "Improve care" or "Hold until the score recovers".
- "The processor rejected this load on welfare grounds." -> "Retry after care" or "Sell to a lower-standard buyer at a discount".
- "Your score dropped below 50 - this sale will be penalized." -> preview shows the exact penalty before the player sells.
- A welfare drop always names the cause ("crowding + dirty pen") with one recommended action.

## Workers and automation

- Bedding, feeding, cleaning and vet visits are chores; the crew panel shows coverage and any unmet care duty.
- A worker with animal-handling training improves care outcomes; the UI states the effect.
- In AI mode the cockpit shows when the model invested in care versus when it sold short.

## Accessibility and comfort

- Keyboard path: herd card > Welfare > Care > action > confirm.
- Score bands use text and threshold markers, not red/green alone.
- The meter has a numeric label and a plain-language band name.
- Money premiums are shown with the base price so the multiplier is understandable.
- Reduced motion disables the animal mood animations; mood is also stated in text.
- At 360 px the welfare meter and sale preview stack with no horizontal overflow, and care rows and steppers are 44 px.
- With the sale dialog open axe reports no serious/critical violations; the score is announced with its band name ("72, premium band"), and the threshold markers are text, not colour alone.

## Player mental model and learnability

- **Prerequisites:** the student owns animals, can read a herd card, and understands that a sale price can carry adjustments.
- **Likely misconception:** welfare is a pass/fail "happy animals" badge. It is a score with bands - premium above 65, penalty below 50 - plus a minimum standard for delivery.
- **First success:** improve one herd with a care action, watch the score cross into the premium band, and sell a load with the welfare premium on the receipt.
- **Teaching order:** score and bands, care actions, premium and penalty on a sale, the minimum standard at the processor, sustaining care across the season.
- **Safe practice:** a first-herd lesson with the three bands drawn; the care drawer shows cost and expected gain; a hold option exists before any penalized sale.

## Usability risks

- **Reading 50 as a target instead of a floor** - prevention: threshold markers labeled "penalty below 50" and "premium above 65"; recovery: the sale preview shows the exact penalty before selling.
- **Delivering an animal below the minimum standard** - prevention: a herd-meter chip and the processor card stamp; recovery: "Improve care" or "Hold until the score recovers".
- **Assuming a care action's effect is guaranteed** - prevention: expected gain shown as a range with the cooldown; recovery: score history shows what the last action actually did.
- **Trusting the premium as a flat bonus** - prevention: multiplier and base price shown together on preview and receipt; recovery: the band explanation states the dollars on a typical load.
- **A care action disabled by cooldown with no reason** - prevention: the row states the cooldown and its remaining time in text; recovery: another action or a wait is offered, and the meter shows the expected gain.
- **A herd with no score read as zero** - prevention: a new herd shows "not scored" with the bands drawn, never 0 in the penalty band; recovery: the first inspection action sits on the herd card.

## Emotional experience and pacing

- **Before:** responsibility and affection for the herd.
- **During:** a care-taking rhythm with mild worry as the season changes.
- **After:** pride when the premium lands; constructive, not preachy, when the penalty hits.
- **Peak and ending:** the score crossing the premium line is the peak; the receipt with the welfare line is the ending. Remove guilt-tripping: name the cause and one action.

## Juice and feedback moments

- **Score crosses a band** (level 2): the meter passes the 65 marker and the band label flips; reduced motion: label and number change; sound: none.
- **Care action confirm** (level 1): the expected gain ghost-fills on the meter, then settles; reduced motion: instant update; sound: soft barn ambience, opt-in.
- **Sale receipt welfare line** (level 2): the premium or penalty line reveals with the base price beside it; reduced motion: same; sound: none.
- **Animal mood** (level 1): mood animation on herd cards; reduced motion: a text mood label; sound: none.

## Open questions

- Is the 65/50 band framing motivating, or does it invite score-gaming at exactly 66?
- Do students understand the processor's minimum standard before their first rejection?
- Which care action do they try first, and does the drawer make the best one obvious?

## Acceptance criteria

- [ ] A player can see the welfare score, the 65 and 50 thresholds and the current band in plain language.
- [ ] Care actions show cost and expected score change before the player commits.
- [ ] A sale in the premium band shows the premium on the preview and the receipt.
- [ ] A sale in the penalty band shows the penalty on the preview and the receipt.
- [ ] An animal below the minimum standard cannot be delivered as normal, and the block explains why.
- [ ] Processor acceptance or rejection is shown before the load is sent.
- [ ] The score's top positive and negative factors are always inspectable.
- [ ] The result appears in the journal and inbox and links to the herd and the receipt.
- [ ] The welfare score is always shown with its band name and the 50/65 thresholds; a herd with no score reads "not scored", never 0.
- [ ] Care actions show cost and expected gain as a labelled range before Confirm, and end in a receipt with the actual change and its factors.
- [ ] A sale preview shows the premium or penalty line and processor acceptance before Confirm, and the receipt repeats the same line.
- [ ] At 360 px the welfare meter and sale preview have no horizontal overflow, care rows are 44 px, and axe is clean with the sale dialog open.
- [ ] A test names that an animal below the minimum standard cannot be delivered and the block shows the reason.

## Core dependencies (out of scope)

- Welfare scoring weights, the exact thresholds, premium and penalty multipliers and minimum-standard rules are engine calibration.
- Care-action costs and effects are livestock-system rules.
- Processor acceptance policy comes from the processing system.
