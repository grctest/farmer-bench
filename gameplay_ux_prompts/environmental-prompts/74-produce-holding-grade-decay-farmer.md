# Produce holding and grade decay - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/74-produce-holding-grade-decay-farmer.md`. Focus: the Guided Farm experience of holding perishable produce, watching grade slip with time and clamp condition, and deciding when to sell.

## Player fantasy

The harvest is in, and now it is a race you can see. You want to feel the cold store as a living thing: a lot of carrots in a clamp, a holding clock, a grade that slips a little each night, and the quiet math of selling now versus holding for a better price. The clamp should feel like a tool you understand, not a delay button.

## Goals

- **Read the lot**: holding hours, clamp condition, current grade and the projected grade before a sale decision.
- **Trust the profile**: the decay curve comes from the crop's catalog profile, not a caller label.
- **Watch decay persist**: holding loss writes to the lot's grade on the Night cadence - the number in the morning is the number the player acts on.
- **Use the clamp**: a cool, humid clamp reduces the loss multiplier enough to protect a premium grade, with the condition and effect visible.
- **Settle the lower grade**: the decayed grade sells at the lower price through every outlet, with no escape channel.
- **Compare**: sell-now versus hold-to-target, with the expected price and loss shown.
- **Score the season**: a fixed-seed clamp counterfactual shows whether holding paid.

## Where it appears

- **Guided Farm:** the produce store desk with lot cards, the clamp card, the hold-or-sell comparison, the sale ticket and the journal.
- **Manual:** storage and sale forms with lot and outlet pickers; the lot view shows holding hours and grade - brief.
- **AI cockpit:** the lot view with the profile, holding loss, clamp condition, the calls made and the price delta - brief.

## Core loop

1. **Notice** the lot's holding clock and projected grade.
2. **Choose** to sell now, hold, or improve the clamp.
3. **Confirm** the sale with the grade, the price and the alternative in view.
4. **See** the ticket and the journal line tying the holding days to the grade.
5. **Plan** the next harvest's storage around the clamp.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read a lot | Produce desk > Lot | - | Crop, grade, holding hours, clamp, projection |
| Adjust the clamp | Clamp card > Condition | Temperature, humidity | Changes the loss multiplier; preview shown |
| Hold | Lot card > Hold | - | Keeps the lot; the projection updates |
| Sell | Lot card > Sell | Outlet | Ticket at the current grade and price |
| Compare | Lot card > Compare | Target | Sell-now versus hold-to-target estimate |
| Review | Season recap | - | Clamp counterfactual and holding losses |

## Screens and panels

- **Lot card:** crop, quantity, grade chip, holding hours, clamp condition and a projected grade with a confidence note.
- **Decay strip:** grade over the next days as a simple downward line with the sell-now point and the target point marked.
- **Clamp card:** temperature, humidity, condition word and the loss multiplier relative to a standard store.
- **Holding weather line:** today's temperature and the week band with uncertainty, and how it feeds the clamp.
- **Sale ticket:** grade, quantity, price per unit, deductions and the holding-loss line.
- **Comparison panel:** sell now versus hold N days, with the estimated price and the risk of a grade drop.
- **Empty state:** "No produce in store. Harvest fills the lots; the holding card opens with the first lot."

## Feedback and consequences

- **Before commitment:** the grade, the price estimate, the holding projection and the clamp effect.
- **After commitment:** the ticket, the cash post and the journal line.
- **Warnings:** a grade about to drop, a clamp above temperature, a buyer rejecting the grade.
- **Never hide:** the holding loss, the projected grade as an estimate, or the fact that a premium grade can vanish overnight.

## Progression and unlocks

- **New player:** one lot and a short hold.
- **Mid game:** the clamp and the comparison.
- **Later:** multiple crops with different decay curves and a cold-store upgrade.

## Failure and recovery

- "The clamp is too warm: the lot is losing a grade tonight." -> adjust or sell.
- "No buyer takes this grade today." -> lists outlets.
- "The lot is already sold." -> shows the ticket.
- "The projection is unavailable for this crop." -> honest unavailable state.
- Every refusal stays in the journal with the reason and the next valid action.

## Workers and automation

- Moving produce and adjusting the clamp are work orders with crew; the queue shows what waits.
- Automation can hold a clamp band, but a sale is always confirmed with the grade shown.

## Accessibility and comfort

- Grade is a word plus a chip, never colour alone.
- Hours, temperature, quantity and money use units and tabular figures.
- The decay line also has a table equivalent.
- Reduced motion: the projection updates without redrawing.
- Plain language for "clamp", "holding loss" and "grade" with tooltips.

## Player mental model and learnability

- **Prerequisites:** produce spoils; cold and humid slows it; a lower grade sells for less.
- **Likely misconception:** "Holding always earns a better price." Time can cost more grade than the price gain - the comparison shows both.
- **First success:** protecting a premium grade with a good clamp.
- **Teaching order:** grade -> holding hours -> projection -> clamp -> sale -> counterfactual.
- **Safe practice:** practice mode with a forgiving crop and a short hold.

## Usability risks

- **The projection is read as certain** - prevention: label it an estimate with a confidence note; recovery: the ticket reconciles.
- **A grade drop looks like a bug** - prevention: the decay strip and the journal line show the cause; recovery: the lot history.
- **The clamp is set and forgotten** - prevention: the condition word and a warning when it drifts; recovery: the adjust action stays on the card.
- **Trust risk:** a sale price that does not match the grade shown - prevention: the ticket repeats the grade; recovery: the outlet comparison.

## Emotional experience and pacing

- **Before:** satisfaction of a full store.
- **During:** gentle tension as the clock runs and the grade slips.
- **After:** either a good sale or a resigned one.
- **Peak and ending:** the peak is the sell-or-hold decision; the ending is the season's storage recap. Remove the feeling that holding is free.

## Juice and feedback moments

- **Grade holds overnight** (level 2): the lot chip stays bright with a "held" mark; reduced motion: static mark; sound: none.
- **Clamp set cooler** (level 2): the condition dial settles and the multiplier drops; reduced motion: final value; sound: a soft cooler hum, opt-in.
- **Premium lot sells** (level 3): the ticket posts with the premium line and the cash lands; reduced motion: final ticket; sound: a warm register tone, opt-in.

## Open questions

- Should the player see the exact decay curve or only the next few days?
- Is the clamp a single store or per-lot?
- How much price uncertainty should the comparison show?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The lot card shows holding hours, clamp condition, current grade and projected grade.
- [ ] The decay profile comes from the crop catalog, not a caller label.
- [ ] Holding loss persists to the lot on the Night cadence.
- [ ] A cool, humid clamp visibly reduces the loss multiplier.
- [ ] The decayed grade settles at the lower price through every outlet.
- [ ] The recap shows a clamp counterfactual.

## Core dependencies (out of scope)

- Decay profiles, holding loss and the clamp multiplier are engine quality models.
- Night cadence and settlement are engine scheduling and market rules.
- Weather-driven holding temperature is engine weather; the UI displays it.
