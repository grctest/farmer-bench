# Consequence audit: winter wheat - gameplay UX prompt

> Adapted from `prompts/consequences/crops/04-winter-wheat.md`. Focus: the Guided Farm experience of a two-year crop - autumn establishment, a winter that must satisfy 600 chilling hours, a summer harvest across the Day-365 boundary, and the grain-and-straw settlement that must not mint a phantom bale.

## Player fantasy

You sow in September and you do not see a paycheck until next July. You want to feel the long patience of that: the green autumn rows, the quiet winter where chill hours accumulate unseen, the spring top-dress, the Feekes spray that decides whether the head comes out clean. And you want the year boundary to feel like a real seam - not a reset button that forgives a dead stand or a wet bin.

## Goals

- **Baseline:** show field id, stand GDD, vernalization hours, autumn plant date, soil and weed state, seed stock, year index and opening NAV on both sides of the boundary.
- **Trigger:** name the omission - planted past Oct 5, a warm autumn leaving the 600-hour requirement unmet, a missed Feekes 10.5.1 spray, winterkill, no harvest by Jul 20 next year, or a damp bin.
- **Immediate damage:** show the first persisted change: a stage hold from unmet vernalization, winterkill stand loss, blight pressure and DON risk, compaction, or grain and straw lots with grade and moisture.
- **Delayed degradation:** let autumn establishment cost, lost vernalization, boot-to-anthesis water stress, shatter and sprout damage, Fusarium/DON grade loss and night spoilage accumulate under visible bounds.
- **Spread:** show pressure reaching neighbouring small grains, the following rotation crop, shared machines, bins, the straw buyer and liabilities.
- **Persistence:** prove that the stand and its stage cross Day 365 rather than resetting, and that a failed stand, seedbank, pathogen pressure, lot condition and debts survive.
- **Observation:** surface unmet vernalization, winterkill risk, a wet head-emergence window, sprout risk or a wet bin with the resolving action.
- **Recovery:** price replant, a Feekes-timed spray, drying and aeration once, with residual damage kept.
- **Refusal and valuation:** trace grain and straw through every outlet at the same grade, moisture and DON truth.
- **Settlement:** reconcile autumn costs in year one and summer revenue in year two exactly once.

## Where it appears

- **Guided Farm:** the Crops desk winter wheat page with a two-year ribbon (autumn, dormancy, spring, harvest), the vernalization meter (hours of 600), the Feekes spray card, the Day-365 boundary card, the straw settlement panel and the grain bin page.
- **Manual:** the planting, spraying, harvest and grain-handling tool groups with field and bin pickers - brief.
- **AI cockpit:** the cross-year job view with the year index, calls and rejected codes - brief.

## Core loop

1. **Notice** the wheat card: chill hours, stage, stand, and the date of the next boundary.
2. **Choose** autumn plant, spring top-dress, Feekes spray, harvest or bale, with the year side clearly marked.
3. **Confirm** after a preview that says which year the cost and the revenue land in.
4. **See** the stand, the chill meter and the journal update across the boundary.
5. **Review** grain and straw lots at settlement, then plan the rotation.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Plant | Field > Plant | Seed, acres, autumn date | Starts the stand; late dates reduce chilling exposure |
| Top-dress N | Field > Inputs | Field, amount | Raises N toward the 90 lb/ac reference; posts cost |
| Feekes spray | Field > Protect | Field, product, date | Lowers Fusarium pressure in the head-emergence window |
| Harvest | Field > Harvest | Field, date | Creates grain and straw lots with moisture and grade |
| Bale straw | Field > Harvest | Field, bales | Creates a straw lot tied to the same harvest |
| Dry / aerate | Bin > Grain | Lot, target moisture | Lowers moisture; posts cost and shrink |
| Sell grain | Market > Sell | Lot, outlet | Quotes from grade, moisture and DON |
| Sell straw | Market > Sell | Straw lot, buyer | Settles the byproduct once |

- **Control specifics:** top-dressing N is a number field bounded to the remaining plan (0-90 lb/ac, step 1, default the shortfall), and the protein and cost preview update as it changes; the planting date is a picker restricted to the autumn window, with the chilling outlook recomputed on each date; grain and straw buyers are pickers whose disabled rows say which gate (grade, moisture, DON) blocks them.
- **Bounds, units and defaults:** bales to bale is bounded by the swath and the baler; drying target moisture is bounded to the safe band and defaults to the current reading; every field shows a unit chip (bu/ac, bales, h, %, ¢/bu) and the year index it belongs to.

## Screens and panels

- **Two-year ribbon:** autumn 1 -> winter -> spring -> harvest in year 2, with the current year index always visible.
- **Vernalization meter:** hours accumulated against the 600-hour requirement; flowering is shown as gated until it completes.
- **Field header:** stage, GDD to 1,650, stand near 0.85, moisture, N, disease pressure and compaction.
- **Feekes card:** the 10.5.1 window, the wet-head warning and the spray action.
- **Boundary card:** a Day-365 snapshot of stand, chill hours, work orders, inventory and ledger, with a diff after the boundary.
- **Straw panel:** bales, moisture and the buyer quote, separate from grain.
- **Sale gate:** grain at 600¢/bu with grade, moisture and DON; straw priced on its own line.
- **Empty state:** "No winter wheat yet. Plant in the autumn window; harvest comes after the year boundary."

## Feedback and consequences

- **Before commitment:** the planting preview shows the chilling outlook; the spray preview shows the head-emergence window; the harvest preview shows which year the ticket lands in.
- **After commitment:** a journal line names the event and its year ("Vernalization reached 600 h on Feb 14").
- **Warnings:** chill behind pace, winterkill, wet head window, DON risk, sprout risk, wet bin, boundary approaching.
- **Never hide:** a gated stage, a failed stand, a DON discount, a straw refusal or the fact that the harvest is a year away.
- **Estimates:** projected harvest date and DON risk are estimates; the settled grain and straw tickets are not.
- **Deal before commitment:** the planting, spray and harvest dialogs each show one block before Confirm - the round cost, cash before → after, the consequence that matters (chilling outlook, head-emergence window, which year the ticket lands in) - and the year index is part of every line.
- **In-dialog receipt:** the harvest dialog keeps its receipt - grain ticket, straw ticket, moisture, DON, and a line saying which year each settled in - with "Do another" until dismissed, instead of closing into a toast.

## Progression and unlocks

- **First season:** plant a small autumn field and watch the vernalization meter through winter.
- **Second step:** a missed Feekes spray and a wet bin; the first cross-boundary harvest.
- **Later:** straw contracts, DON management and the rotation memory that follows the wheat stubble.

## Failure and recovery

- "Chill hours are 420 of 600; flowering is gated." -> Wait for more chill or accept a late, short head.
- "Winterkill thinned the stand." -> Replant in spring if the window allows, or cut for straw.
- "The head-emergence window is wet; Fusarium risk is high." -> Spray now if the label allows.
- "DON may exceed the mill's limit." -> Test, dry, blend or route to feed.
- "The bin is heating across the boundary." -> Aerate before the year rolls; spoilage is not forgiven.
- "The straw buyer refused: bales above safe moisture." -> Dry them or accept the lower price.

## Workers and automation

- Autumn planting and spring spraying are work orders with crew and machine queues shown per year.
- The plan queue spans the boundary and labels each task with the year it executes in.
- A skipped aeration duty in either year appears as a missed task tied to the bin.

## Accessibility and comfort

- Keyboard path: Crops desk -> wheat field -> year tab -> action -> confirm.
- Chill hours, DON and boundary state are icon plus text, never colour alone.
- Numbers in chilling hours, bu/ac, bales, % and ¢/bu, tabular; the year index is part of every number's label.
- Reduced motion freezes the ribbon; sound is opt-in.
- Plain copy for vernalization, Feekes, head emergence, DON and straw, with first-use tooltips.
- **Mobile and a11y gates:** the two-year ribbon, vernalization meter and boundary diff fit 360 px without horizontal scrolling (the ribbon wraps rather than overflows); year tabs and spray controls keep 44 px targets; axe reports no serious or critical violations with the boundary card open; the year index is part of each accessible name ("Harvest, year 2").

## Player mental model and learnability

- **Prerequisites:** winter wheat needs autumn establishment, winter chill and a summer harvest; the crop spans two calendar years.
- **Likely misconception:** "the harvest belongs to this year." The ribbon and every ticket must carry the year, and the boundary card must show what moved across.
- **First success:** seeing the vernalization meter complete and the head emerge.
- **Teaching order:** autumn plant -> chill -> spring N -> Feekes spray -> cross-boundary harvest -> grain and straw sale -> rotation.
- **Safe practice:** Practice mode with a 730-day horizon so a student can see one full cycle before the real run.

## Usability risks

- **The player expects a harvest in year one** - prevention: the ribbon shows the year offset from planting; recovery: the boundary card explains what happened.
- **Unmet vernalization looks like a stuck crop** - prevention: the meter shows hours and the gated stage with a reason; recovery: a hint names the warm-autumn cause.
- **Straw is counted twice** - prevention: the straw lot is a separate object with one settlement line; recovery: the ledger shows one posting per bale.
- **A DON discount is mistrusted** - prevention: the ticket shows the test, the threshold and the discount; recovery: the history shows the wet window that caused it.
- **The boundary diff traps the player** - prevention: Escape closes it with focus returning to the boundary card; recovery: the diff stays re-openable from the journal.
- **An untested DON value reads as zero** - prevention: the sale gate shows "DON not tested" with the test action, never 0; recovery: the ticket prints the result and threshold once tested.

## Emotional experience and pacing

- **Before:** patience - the field is a promise across the winter.
- **During:** quiet monitoring in dormancy, tension at head emergence.
- **After:** relief at a clean cross-boundary ticket, or resolve after a DON discount.
- **Peak and ending:** the peak is the first harvest after the long wait; the ending is the boundary diff. Remove boredom from the winter, keep the anticipation.

## Juice and feedback moments

- **Vernalization completes** (level 3): the meter fills to 600 and the stage unlocks with one soft pulse; reduced motion: final meter; sound: a single low bell, opt-in.
- **Boundary diff** (level 2): the Day-365 card flips to show what persisted; reduced motion: static table; sound: none.
- **Grain and straw settle** (level 3): two tickets land side by side; reduced motion: final tickets; sound: one dry rustle, opt-in.

## Open questions

- Should the winter be skippable, or is the wait part of the lesson?
- How much DON detail can a student act on before it becomes opaque chemistry?
- Is the boundary diff more useful as a card or as a journal entry?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The vernalization meter shows hours against the 600-hour requirement and the gated stage.
- [ ] Every ticket carries the year it settles in.
- [ ] The Day-365 boundary shows a diff and no silent reset.
- [ ] A failed stand cannot mint grain or straw.
- [ ] Grain and straw settle once each, at their own truth.
- [ ] Top-dress N is bounded to 0-90 lb/ac with a unit chip and a default, and Review is reachable without typing.
- [ ] The boundary diff closes on Escape and returns focus to the boundary card.
- [ ] An untested DON value renders "not tested", never 0, at every outlet.
- [ ] Grain and straw each end in their own in-dialog receipt carrying the year index.
- [ ] The ribbon and boundary card have no horizontal overflow at 360 px and no serious or critical axe violations.

## Core dependencies (out of scope)

- Vernalization, photoperiod and the year-offset scheduler are engine models.
- DON grading, straw byproduct accounting and grade discounts are engine and catalog truth.
- Settlement across the save boundary is engine settlement; the UI reconciles the tickets.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
