# Mite-seasonality farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/39-mite-seasonality-farmer.md`. Focus: the Guided Farm experience of Varroa pressure through the brood-rearing year, treatment timing and honey-lot safety.

## Player fantasy

You are the beekeeper with the magnifier and the calendar, catching the mite curve before it catches the colony. You want to feel the season in the mite count - slow in the cold, exploding as the brood nest grows - and make one well-timed treatment that protects both the bees and the honey.

## Goals

- **See the load:** mite level per hive as an estimate with its method and the current season band.
- **Feel seasonality:** the trend should rise in warm brood-rearing months and stall in cold months, not be a flat line.
- **Treat deliberately:** treatment efficacy, duration and the post-treatment withdrawal are visible before confirm.
- **Make forced treatment honest:** treating with honey on the hive should preview the condemned lots and the standing hit.
- **Connect colony impact:** uncontrolled mites should show as colony weakening, lower honey gain and higher winter risk.
- **Protect the sale:** condemned lots should be blocked with the reason; clean honey should settle.
- **Learn timing:** the season recap shows whether treatment timing preserved both the colony and the crop.

## Where it appears

- **Guided Farm:** the Apiary desk Mite board, the treatment planner, the withdrawal calendar and the honey lot list.
- **Guided Farm:** Journal alerts when the load crosses the action guide and when a withdrawal ends.
- **Manual:** `get_bee_treatment_guard`, `get_apiary_quality`, and the `manage_bees treat` form with hive and treatment pickers.
- **AI cockpit:** the apiary job view with mite inputs, the treatment call and its deltas, lot states, and rejected calls.

## Core loop

1. **Notice** the mite board: load, season band and treatment-window state.
2. **Choose** to treat, wait, or harvest first.
3. **Confirm** with the efficacy estimate, treatment days, withdrawal and any lots at risk.
4. **See** the result: mites fall, the withdrawal timer starts, lots are flagged.
5. **Plan** the sale and the next check.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the load | Mite board | - | Mite estimate, season band, action guide |
| Check the guard | Hive card | Hive | Treatment allowed, withdrawal state |
| Treat | Mite board > Treat | Hive, treatment | Mites reduced; withdrawal starts |
| Forced treat | Guard warning > Treat anyway | Hive, treatment | Condemned lots previewed, standing hit |
| Inspect lots | Honey lot list | - | Lot weight, grade, condemned state |
| Sell honey | Market > Sell | Lot | Ticket with any residue block |
| Review the season | Season recap | - | Treatment dates vs colony and sales outcomes |

- Hive and treatment fields are pickers: each hive shows its load and withdrawal state, and each treatment shows efficacy as an estimate, treatment days and withdrawal days before selection.
- The forced-treatment dialog requires a typed confirm (the word shown beside the field), and its Confirm button stays disabled until the text matches, with the mismatch stated inline.
- The lot list is a table with a sort and a filter by status, so a condemned lot is never buried in a long scroll.

## Screens and panels

- **Mite trend:** a line over the year with the brood-rearing band shaded behind it, the action guide line, and treatment dates as markers.
- **Hive mite card:** the load estimate with a "sampled estimate" label, the season band, a trend arrow and the next check date.
- **Treatment planner:** treatment name, efficacy estimate, treatment days, withdrawal days, and a conflict row for honey lots.
- **Forced treatment dialog:** the condemned lots listed by weight, the standing hit, and an explicit typed confirm.
- **Withdrawal calendar:** per hive, the end date and which lots are cleared.
- **Honey lot list:** lot, kg, grade, status (clean / condemned / in withdrawal) and the reason.
- **Sale ticket:** the residue block line if any.
- **Empty state:** "No mite checks yet. Sample a hive to start the trend."

## Feedback and consequences

- **Before commitment:** the efficacy estimate, the withdrawal length, the lots at risk and their value, and the standing hit for forced treatment.
- **After commitment:** the mite reduction, the withdrawal start, the lot flags and journal lines.
- **Warnings:** load above the guide, a treatment that would condemn a lot, a withdrawal ending soon, a lot nearing sale.
- **Never hide:** that the mite load is an estimate, or that a condemned lot cannot be sold.
- **The deal is visible before commitment:** the treatment planner shows efficacy (estimate), treatment days, withdrawal days, and the lots at risk with their kg and value before Treat is pressed; forced treatment adds the standing hit.
- **In-dialog receipt:** the treatment receipt stays in the planner - mite before/after, withdrawal end date, condemned lots line by line - rather than a toast and a closed dialog.

## Progression and unlocks

- **New player:** one hive, the mite board, and a first treatment with no honey on.
- **Mid game:** withdrawal planning and lot states.
- **Later:** forced-treatment decisions, seasonal timing across hives, and the year comparison.

## Failure and recovery

- "Treatment blocked: 4 lots (38 kg) are still in withdrawal." -> The lot list shows the end date.
- "Forced treatment condemned 3 lots and cost standing." -> The receipt lists them; the guard explains why.
- "Mite load is above the guide entering winter." -> Treat or accept the winter risk.
- "Mite count unavailable: no sample taken this week." -> Offer Sample.

## Workers and automation

- Sampling and treatment are work orders; the crew panel shows who is assigned and the treatment day window.
- A treatment order holds the hive out of harvest until the withdrawal ends.
- A "sample all hives" order can be queued weekly, with the next run shown as a chip.

## Accessibility and comfort

- The trend line has a table alternative and a text summary.
- Season bands are labelled, not only shaded.
- Mite load carries its unit and estimate label; kg and money use tabular figures.
- Treatment and withdrawal days are shown as numbers plus dates.
- Reduced motion: the trend does not draw itself; it appears complete.
- Forced treatment requires an explicit confirm that is keyboard reachable.
- The typed confirm is a labelled text field with the required word in its description; Escape cancels with a discard guard, and focus returns to the hive card.
- Mite load, kg and money use tabular figures with their units, and the trend's table alternative matches the visible summary at 360 px with no horizontal overflow (axe serious/critical clean).

## Player mental model and learnability

- **Prerequisites:** Varroa mites reproduce in brood, so warm brood months grow the population, and treatments have withdrawal periods.
- **Likely misconception:** "Mites are a constant background problem - treat once and forget." The trend's brood band shows why timing matters, and the guide shows when to act.
- **First success:** a well-timed treatment that drops the load with no honey condemned.
- **Teaching order:** load estimate -> season band -> treatment -> withdrawal -> lot states -> forced treatment.
- **Safe practice:** Practice mode; treatment is previewed, and the first hive has no honey on.

## Usability risks

- **Trust risk: the mite count reads as exact** - prevention: "sampled estimate" with the method and variance; recovery: repeated samples show the range.
- **Treating with honey on without noticing** - prevention: the planner lists the lots and requires an explicit override; recovery: the condemned receipt is itemized.
- **Withdrawal forgotten at sale** - prevention: the lot list and sale ticket carry the block; recovery: the countdown is visible.
- **Missing the seasonal window** - prevention: the board shows the brood band and a "window closing" chip.
- **A lot in withdrawal reads as clean because its status column is cut off** - prevention: the status word leads the row and the sale button is disabled with "in withdrawal until <date>"; recovery: the withdrawal calendar lists the end date.
- **The forced-treatment confirm is bypassed by Enter in the text field** - prevention: Enter in the confirm field does not submit, only the enabled Confirm button does; recovery: the receipt is itemized if it was submitted.

## Emotional experience and pacing

- **Before:** vigilance at the first check.
- **During:** tension while reading the curve and choosing the date.
- **After:** satisfaction when the load drops and the honey stays clean; a sober cost when a lot is condemned.
- **Peak and ending:** the peak is a clean post-treatment harvest; the ending is the year recap. Remove: the feeling that mites are random.

## Juice and feedback moments

- **Mite sample posts** (level 1): the point lands on the trend and the estimate range shades; reduced motion: point only; sound: none.
- **Treatment applied** (level 2): the load line drops to the new estimate and the withdrawal chip starts; reduced motion: final line; sound: one soft hive tick, opt-in.
- **Withdrawal ends / clean sale** (level 3): the lot clears and the sale ticket settles; reduced motion: final states; sound: a soft chime, opt-in.

## Open questions

- How often should mite samples be allowed, and does that become a chore?
- Should the game show the brood band to a beginner, or let it be discovered through the trend?
- How harsh should forced treatment be before it stops being an interesting choice?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The mite board shows load, season band and the action guide.
- [ ] Mite growth visibly varies with the brood-rearing season.
- [ ] Treatment reduces mites and starts a withdrawal.
- [ ] Forced treatment previews condemned lots and the standing hit.
- [ ] Condemned lots cannot be sold; clean lots settle.
- [ ] Uncontrolled mites reduce colony strength and honey.
- [ ] No raw tool name, JSON or lot id appears on a player surface; the planner shows efficacy, withdrawal and lots at risk before commitment, and treatment ends in a receipt.
- [ ] Treatment days and withdrawal days are bounded numbers with dates, the mite load is labelled a sampled estimate, and a hive without a sample reads "no sample this week", never zero mites.
- [ ] The forced-treatment dialog requires the typed confirm, cannot be submitted while the text mismatches, and returns focus on cancel.
- [ ] The mite board, planner and lot list have no horizontal overflow at 360 px and pass axe with no serious/critical violations.
- [ ] A test names the behaviour: treating raises the withdrawal timer and flags the lots, and a condemned lot's sale button is disabled with its reason.

## Core dependencies (out of scope)

- Seasonal mite growth, treatment efficacy, withdrawal, lot condemnation and standing are engine-owned.
- The mite alert's seasonality and the quality tool's seasonality readout are engine publication; the UI shows the season band only from engine data.
- Honey grade and settlement remain engine authority.
