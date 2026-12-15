# Consequence audit: sunflower - gameplay UX prompt

> Adapted from `prompts/consequences/crops/07-sunflower.md`. Focus: the Guided Farm experience of an oilseed sold in pounds, pollinated by hired hives, and tied into a Sclerotinia rotation with dry beans - where a damp lot self-heats and a bird-exposed head can vanish before harvest.

## Player fantasy

A sunflower field is the most visible crop on the farm - tall, yellow, unmistakable - but the money is in pounds of seed, not scenery. You want to feel the head fill because the hives were there, the quiet dread of a humid week when Sclerotinia is in the rotation, the birds working the edge, and the bin that self-heats because you binned damp seed. Everything settles in pounds at 25¢/lb, never in bushels.

## Goals

- **Baseline:** show field id, stand stage/GDD, plant date, hive arrangement, soil and weed state, Sclerotinia history, seed stock and opening NAV in pounds-based accounting.
- **Trigger:** name the omission - out-of-window planting with frost at flowering, no hives, a missed head-rot spray, no harvest by Nov 10, bird exposure, or a damp bin.
- **Immediate damage:** show the first persisted change: stand or head loss, pollination shortfall, infection pressure, compaction, or a lot graded in pounds with moisture and dockage.
- **Delayed degradation:** let planting and yield loss, pollination shortfall, head rot, bird damage, shatter, self-heating and grade decay accumulate under visible bounds and integer pounds.
- **Spread:** show Sclerotinia and pest pressure reaching neighbouring dry beans and fields, the hired hive, shared machines and header, bins and specialty buyers.
- **Persistence:** prove that failed stands, seedbank, pathogen pressure, lot condition and debts survive the year boundary.
- **Observation:** surface a late window, frost, head rot, pollination shortfall or self-heating bin with the resolving action.
- **Recovery:** price replant, hive booking, spray, drying and aeration once, with residual damage kept and pound accounting intact.
- **Refusal and valuation:** trace the lot at 25¢/lb through spot, contract, specialty-oil, donation and crush.
- **Settlement:** reconcile seed, N, hive cost, fuel, drying, inventory, cash and NAV exactly once.

## Where it appears

- **Guided Farm:** the Crops desk sunflower field page (stage, head fill, moisture), the hive booking card with bloom timing, the Sclerotinia risk card that names the dry-bean predecessor, the bird-exposure note, the pound-based sale gate and the self-heating bin page.
- **Manual:** the planting, spraying, harvest and grain-handling tool groups with field, hive and bin pickers - brief.
- **AI cockpit:** the field job view with calls, deltas and rejected codes - brief.

## Core loop

1. **Notice** the field card: head fill, bloom timing, hive status, Sclerotinia pressure and moisture.
2. **Choose** to book hives, spray (mindful of bees), harvest, dry or sell.
3. **Confirm** after a preview that shows the hive cost, the bee hazard and the pound value.
4. **See** the head fill, the lot in pounds and the journal update.
5. **Review** the specialty-oil gate and the rotation interval before planning next year.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Plant | Field > Plant | Seed, acres, date | Debits 22,000 seeds/ac; sets stand near 0.9 |
| Book hives | Field > Pollination | Hives, arrival date | Raises pollination; posts hive cost |
| Scout / spray | Field > Protect | Field, product | Lowers disease; a bloom spray raises the bee hazard |
| Harvest | Field > Harvest | Field, header, date | Creates a lot in pounds with moisture and damage |
| Dry / aerate | Bin > Grain | Lot, target moisture | Lowers moisture; posts cost and shrink |
| Sell specialty oil | Market > Sell | Lot, outlet | Applies identity gates and the 25¢/lb quote |
| Crush / donate | Market > Sell | Lot, outlet | Settles at the commodity value with discounts |
| Dispose | Bin > Disposal | Lot, method | Removes an unsaleable lot with a posted liability |

- **Control specifics:** hive count is a bounded stepper (hives, default from the bloom acreage, capped per booking) with the cost and pollination boost previewed together; the harvest date is constrained to the Oct 1-Nov 10 window with an override that spells out the shatter risk; hive, lot and outlet fields are pickers.
- **Bounds, units and defaults:** drying target moisture is bounded to the oilseed band and defaults to the current reading; moisture is entered in %, the sale in lb and ¢/lb; no field accepts a negative.

## Screens and panels

- **Field header:** stage, GDD to 1,200, stand, head count, moisture, N and weed pressure.
- **Hive card:** hives booked, bloom date, pollination boost and the bee-hazard window.
- **Sclerotinia card:** pressure, the dry-bean predecessor named, and the timed grade effect.
- **Bird note:** exposure band and the loss to date.
- **Harvest card:** moisture, shatter risk, the Oct 1-Nov 10 window and the pound estimate.
- **Bin page:** moisture, self-heating risk, mould and days held - an oilseed bin, not a grain bin.
- **Sale gate:** 25¢/lb, pounds, grade, damage and specialty-oil eligibility.
- **Empty state:** "No sunflower field yet. Plant from the Crops desk; book hives at bloom."

## Feedback and consequences

- **Before commitment:** the hive booking shows the boost and the cost; the bloom-spray preview shows the bee hazard; the sale preview shows pounds times cents.
- **After commitment:** a journal line names the outcome ("No hives at bloom: 12% seed set lost") and the lot delta in pounds.
- **Warnings:** frost at flowering, no hives, Sclerotinia pressure from dry beans, birds, heads past the window, bin self-heating.
- **Never hide:** a pollination shortfall, a head-rot grade loss, a bird loss, a pound discount or a partial recovery.
- **Estimates:** projected pounds and drydown are estimates; the settled ticket is not.
- **Deal before commitment:** the hive booking shows hives x price, the round cost, cash before → after, the pollination band lift and the bloom deadline in one block; the sale dialog shows pounds x ¢/lb and each discount before Confirm.
- **In-dialog receipt:** the hive, harvest and sale dialogs each keep a receipt - the hive cost and boost, the lot in pounds with moisture and damage, the specialty gate result and the ¢/lb - with "Do another".

## Progression and unlocks

- **First season:** plant, book hives once, harvest one lot and sell it by the pound.
- **Second step:** a dry-bean predecessor and a head-rot year; a damp bin that self-heats.
- **Later:** specialty-oil contracts, rotation planning on the two-year interval and the year-boundary Sclerotinia memory.

## Failure and recovery

- "No hives at bloom; seed set is short." -> Book hives earlier next time; this year's loss stays.
- "Sclerotinia from last year's dry beans is showing." -> Spray in the timed window; the grade hit is bounded, not erased.
- "Frost at seed fill blackened the heads." -> Harvest what remains; the lost pounds are gone.
- "Birds took 15% at the field edge." -> Harvest sooner or accept the loss.
- "Damp seed is self-heating in the bin." -> Dry or aerate now; the damaged pounds stay discounted.
- "The specialty buyer refused: off-type seed." -> Route to crush or donation at the commodity value.

## Workers and automation

- Planting, spraying and harvest are work orders with crew and machine queues, including the header requirement.
- The hive booking is a contractor appointment with arrival date and cost.
- The plan queue can stage book hives -> spray (outside bloom) -> harvest -> dry, and shows a conflict when a task overlaps the bee window.

## Accessibility and comfort

- Keyboard path: Crops desk -> sunflower field -> action -> confirm.
- Pollination, Sclerotinia and self-heating are icon plus text, never colour alone.
- Numbers in lb/ac, lb, ¢/lb, %, and hives, tabular; pounds are never silently converted to bushels.
- Reduced motion freezes the head-fill animation; sound is opt-in.
- Plain copy for Sclerotinia, head rot, seed fill and specialty oil, with first-use tooltips.
- **Mobile and a11y gates:** the field page, hive card and sale gate fit 360 px with no horizontal scroll; the hive stepper and pound inputs are 44 px targets; axe reports no serious or critical violations in the sale dialog; pounds appear as "lb" in the visible label and the accessible name, never an abbreviation alone.

## Player mental model and learnability

- **Prerequisites:** sunflowers need pollinators and dry seed; the crop is sold by weight; some diseases share hosts.
- **Likely misconception:** "pollination is automatic." The hive card must show the boost as a booked input with a bloom deadline.
- **First success:** seeing head fill improve after hives arrive.
- **Teaching order:** plant -> hives -> bloom spray caution -> Sclerotinia rotation -> harvest in pounds -> storage self-heating -> specialty sale.
- **Safe practice:** Practice mode with hived and unhived fields under the same weather seed.

## Usability risks

- **Pounds are misread as bushels** - prevention: every lot, ticket and header says lb, and the 2,200 lb/ac ceiling is labelled; recovery: the settlement shows pounds × ¢/lb.
- **Hives arrive after bloom** - prevention: the booking card shows the bloom date and a conflict; recovery: the pollination shortfall is named.
- **Sclerotinia seems to come from nowhere** - prevention: the risk card names the dry-bean predecessor; recovery: the rotation history shows the chain.
- **Self-heating is discovered at sale** - prevention: the bin page shows heat risk and the airflow action; recovery: dry and keep the damaged-pound discount visible.
- **A disabled specialty-oil outlet hides its gate** - prevention: the row reads "specialty oil - needs clean, dry seed" while disabled; recovery: the crush outlet stays enabled with its commodity price.
- **The pollination boost is charged but read as settled** - prevention: the hive card labels the lift an estimate until the lot settles; recovery: the ticket shows the actual seed set and pounds.

## Emotional experience and pacing

- **Before:** delight at the bright field, plus an oilseed grower's caution.
- **During:** the buzz-and-humid-weather tension of bloom.
- **After:** satisfaction for a clean pound lot, a grimace for a head-rot discount.
- **Peak and ending:** the peak is the hive arrival at bloom; the ending is the specialty-oil ticket. Remove cuteness, keep the colour.

## Juice and feedback moments

- **Hives arrive** (level 2): a small hive icon moves to the field edge and the pollination band lifts; reduced motion: static icon and band; sound: soft buzzing, opt-in.
- **Head fill** (level 2): the head dial fills toward the settled value with hives in place; reduced motion: final dial; sound: none.
- **Oil ticket in pounds** (level 3): pounds and ¢/lb settle on one ticket; reduced motion: final ticket; sound: one warm tone, opt-in.

## Open questions

- How much of the Sclerotinia rotation should be visible before the dry-bean predecessor is planted?
- Should hive booking be a market-style schedule with scarcity, or a simple purchase?
- Does the pound unit need a deliberate lesson, or is a labelled ticket enough?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Yield, price and tickets are in pounds and ¢/lb, never bushels.
- [ ] The hive card shows the pollination boost, cost and bloom deadline.
- [ ] A bloom spray shows the bee hazard.
- [ ] A dry-bean predecessor raises Sclerotinia pressure visibly.
- [ ] A damp lot shows self-heating risk before the sale.
- [ ] Sclerotinia pressure and rotation interval survive the year boundary.
- [ ] Hive booking is a bounded stepper with a default, a unit and the cost and boost previewed together.
- [ ] A specialty-oil outlet that cannot take the lot is disabled with its reason in text, and a fallback is always selectable.
- [ ] Every sale receipt shows pounds x ¢/lb and never a bushel conversion.
- [ ] The pollination boost is labelled an estimate before booking and replaced by settled pounds after harvest.
- [ ] The hive card and sale gate have no horizontal overflow at 360 px and are axe serious/critical clean.

## Core dependencies (out of scope)

- The `fs25_boosted` pollination response and Sclerotinia pressure are engine models.
- Pound-based yield, prices and grade discounts are catalog and engine truth.
- Specialty identity gates and settlement are engine settlement; the UI reconciles the ticket.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
