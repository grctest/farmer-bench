# Winter-colony-survival farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/37-winter-colony-survival-farmer.md`. Focus: the Guided Farm experience of autumn preparation, winter losses and the spring rebuild.

## Player fantasy

The last warm days are for getting your house in order. You walk the apiary in autumn, heft the stores, check the queen, read the mite board - then you wait out the winter and open the first hive on a warm spring morning. The fantasy is stewardship you can feel through the quiet months.

## Goals

- **See the pre-winter state:** colony strength, feed stores in kg, queen status and mite load per hive.
- **Understand the survival curve:** the calibrated winter loss is shown as an estimate with uncertainty, not a promise.
- **Prevent feed shortfall:** the feed-tick countdown and the day-60 ration penalty should be visible before stores run out.
- **Handle queen failure:** queenless loss per week and requeening recovery days should be plain language.
- **Show Varroa carryover:** mite pressure entering winter should visibly raise expected losses.
- **Connect to spring:** surviving colonies should drive honey flow and pollination contracts.
- **Learn:** the winter report explains each loss by cause.

## Where it appears

- **Guided Farm:** the Apiary desk Winter prep checklist, the winter timeline card, the feed store gauge, the queen status chip and the spring emergence report.
- **Guided Farm:** Journal alerts at the autumn checkpoint, on day 60, and at the first spring flight.
- **Manual:** `get_apiary_quality`, `get_bee_treatment_guard`, and the `manage_bees` feed/requeen/treat forms with hive pickers.
- **AI cockpit:** the apiary job view with stores, queen, mite and survivor inputs, the winter deltas, and rejected calls.

## Core loop

1. **Notice** the autumn checkpoint: stores low? queen questionable? mites high?
2. **Choose** to feed, requeen, treat, or merge weak hives.
3. **Confirm** with cost, days of cover, the queen acceptance estimate and any withdrawal.
4. **See** the winter tick: cluster days, feed draw, any loss event, and the journal line.
5. **Open** the spring: survivors, splits, and the first flow.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the colony | Apiary desk > hive card | Hive | Strength, stores, queen, mites |
| Feed | Hive card > Feed | Hive, amount | Stores up; cost and days of cover |
| Requeen | Hive card > Requeen | Hive, queen | Cost, acceptance estimate, recovery days |
| Treat mites | Hive card > Treat | Hive, product | Mite reduction, withdrawal |
| Merge hives | Hive card > Merge | Two hives | Combined strength; one fewer queen |
| Inspect the timeline | Winter card | - | Days to spring, expected losses, checkpoints |
| Plan splits | Spring report | Hive | Split candidates and timing |

- Feed amount is a bounded number in kg with its unit chip, a stepper and a default (the shortfall to target stores, rounded), with kg on hand and kg after on the same row.
- Hive and queen fields are pickers listing each hive with its strength and queen state, never a free-text hive id; queenright hives are grouped and disabled with the reason ("has a laying queen").
- Treat product is a select of allowed products, each showing withdrawal days and mite reduction as an estimate before it is chosen; requeen and treat carry a round-cost chip.

## Screens and panels

- **Winter prep checklist:** four rows - stores, queen, mites, strength - each with a status, the reason and a primary action.
- **Feed gauge:** kg in stores, kg per day draw (an estimate), days of cover, and the day-60 checkpoint marked on the timeline.
- **Winter timeline:** a band from the autumn checkpoint to the first flight, with the day-60 line, loss events and the spring date.
- **Queen card:** queen status, queenless loss per week, requeening recovery days and the acceptance estimate.
- **Mite carryover readout:** mite load entering winter with its expected contribution to loss, labelled as an estimate.
- **Spring emergence report:** survivors, losses by cause (starvation, queenless, mites, unknown) and the split planner.
- **Empty state:** "No colonies yet. Establish a hive before the first winter."

## Feedback and consequences

- **Before commitment:** stores against expected draw, the day-60 penalty explained, requeen recovery, mite treatment withdrawal, and the survival estimate as a range.
- **After commitment:** each winter event (a colony starving, a queen failing, a treatment working), and the spring report reconciling losses.
- **Warnings:** 14 days of cover left, queenless for over a week, mite load above the treatment guide, a cold snap.
- **Never hide:** that the survivor curve is a calibrated estimate, that a loss had a cause, or that a requeen can fail.
- **The deal is visible before commitment:** the feed or requeen confirmation shows cost, days of cover before and after, the acceptance estimate as a range, and the survivor estimate only as it changes - one summary block, not a second panel.
- **In-dialog receipt:** after confirm, the same dialog shows a receipt stage - stores after, cost posted, acceptance or rejection with its reason, and the next check date - instead of closing and pushing the outcome to a toast.

## Progression and unlocks

- **New player:** one hive, stores and the day-60 checkpoint.
- **Mid game:** queen failure and requeening, mite carryover.
- **Later:** splits, multi-hive wintering, and the survivor comparison.

## Failure and recovery

- "Hive 2 ran out of stores on day 60: the colony is weakened and may not survive." -> Feed now, or accept the loss with its cause shown.
- "The queen was not accepted. Requeen again or merge." -> The card offers both.
- "Mite load is high entering winter; expected loss is raised." -> Treat or accept.
- "No survivor estimate is available for this climate." -> Honest unavailable state.

## Workers and automation

- Winter feeding and treatments are work orders; on cold days the queue shows the next workable window.
- The crew panel shows who is on apiary duty and what was skipped.
- A feed order can be queued to run when stores drop below a threshold, with the trigger shown as a chip.

## Accessibility and comfort

- The winter timeline is text milestones plus a bar, not only a bar.
- Stores in kg with tabular figures; temperatures in °C; money with currency.
- Surviving and lost colonies are labelled, not only colored.
- Day 60 is shown as both "day 60" and a date.
- Reduced motion: no falling-snow animation by default; the timeline updates statically.
- Keyboard path from a checklist row to its action dialog.
- The feed and requeen dialogs are fully keyboard reachable: the amount stepper takes arrow keys, Escape closes with a discard guard when the amount changed, and focus returns to the checklist row.
- At 360 px the checklist rows stack with no horizontal overflow, each action button is at least 44 px tall, and surviving/lost labels match the visible text for screen readers (axe serious/critical clean).

## Player mental model and learnability

- **Prerequisites:** bees cluster in winter, eat stored honey and need a queen; mites feed on bees.
- **Likely misconception:** "Bees hibernate, so winter needs nothing." The prep checklist exists to show the four things that decide survival: stores, queen, mites, strength.
- **First success:** bring one colony through the winter and watch it fly on the first warm day.
- **Teaching order:** stores -> day-60 risk -> queen -> mites -> spring build.
- **Safe practice:** Practice mode with a mild winter and a starter colony; feeding and requeening are reversible.

## Usability risks

- **Trust risk: the survivor curve reads as a guarantee** - prevention: show it as a range with the calibrated label; recovery: the spring report compares estimate and actual.
- **Starvation is mistaken for weather** - prevention: each loss names its cause; recovery: the report links to the stores chart.
- **Requeening a hive with a healthy queen** - prevention: the queen chip shows status and the confirm explains; recovery: the card says no change was made.
- **The day-60 checkpoint arrives unseen** - prevention: it is marked on the timeline and warned 14 days ahead.
- **A hive with no stores reading is treated as zero stores** - prevention: the gauge says "not measured" rather than 0 kg and blocks the "low stores" alarm; recovery: a Sample action from the hive card.
- **The requeen dialog traps the player on a failed acceptance** - prevention: the rejection state keeps Escape and a Back-to-hives button with focus return; recovery: the card offers requeen again or merge.

## Emotional experience and pacing

- **Before:** a productive urgency in autumn.
- **During:** quiet monitoring, with spikes when a hive events.
- **After:** pride at the spring flights; a grave, clear-eyed acceptance of losses.
- **Peak and ending:** the peak is the first flight after winter; the ending is the spring report. Remove: mystery about why a colony died.

## Juice and feedback moments

- **First hard frost** (level 2): the apiary scene cools and the timeline advances; reduced motion: static scene; sound: a low wind, opt-in.
- **First spring flight** (level 3): the hive entrance warms and the first bee dots leave; reduced motion: a static "flying" badge; sound: a single bee hum, opt-in.
- **Winter report** (level 2): survivor rows settle in order with their causes; reduced motion: final rows; sound: none.

## Open questions

- Should winter run at real day speed or as a compressed timeline?
- How much of the survivor math should a student see versus feel?
- Is queen failure better taught by an early scripted event or left to chance?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The prep checklist shows stores, queen, mites and strength per hive.
- [ ] The feed gauge shows days of cover and the day-60 checkpoint before it arrives.
- [ ] Running out of feed weakens or kills colonies, and the cause is recorded.
- [ ] Requeening a queenless hive shows recovery, and acceptance can fail.
- [ ] Mite load entering winter contributes to expected loss.
- [ ] Survivors appear in spring with honey and contract consequences.
- [ ] No raw tool name, JSON or hive id appears on a player surface; the feed dialog shows the deal - cost, days of cover after, acceptance estimate - before commitment and ends in a receipt.
- [ ] Feed amount is bounded in kg with a unit chip and a default, and a missing stores reading reads "not measured", never 0 kg.
- [ ] The queen picker disables queenright hives with a visible reason rather than hiding them.
- [ ] The prep checklist and feed dialog have no horizontal overflow at 360 px and pass axe with no serious/critical violations.
- [ ] An interaction test names the behaviour: feeding raises days of cover, and a failed requeen returns the player to the hive card with its reason.

## Core dependencies (out of scope)

- The calibrated winter-survivor curve, ration penalty, feed ticks, queen failure fields and mite carryover are engine-owned.
- The day-60 penalty and the starvation debit belong to the apiary simulation.
- Honey grade and settlement remain engine authority.
