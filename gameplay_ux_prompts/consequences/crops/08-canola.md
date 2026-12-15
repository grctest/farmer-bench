# Consequence audit: canola - gameplay UX prompt

> Adapted from `prompts/consequences/crops/08-canola.md`. Focus: the Guided Farm experience of a tiny-seeded oilseed - 5.5 lb/ac of seed, a 0.65 stand, hives at flowering, pods that shatter, and a bin that self-heats - with no legume credit even after a legume.

## Player fantasy

Canola is the fiddly, high-ceiling crop: a thimble of seed per acre, a fine seedbed that must not crust, hives at flowering and a harvest window that punishes one late week with shattered pods. You want to feel the precision - 5.5 lb going in, 0.65 of a stand coming up - and you want the trap made plain: following soybeans does not make canola a legume, and a damp bin of small seed gets hot fast.

## Goals

- **Baseline:** show field id, stand stage/GDD, seed rate debited, previous crop's legume status, hive arrangement, soil crust and compaction, weed seedbank, N sufficiency and opening NAV.
- **Trigger:** name the omission - an early frost or crusted seedbed, no hives, drought or heat at flowering, no harvest by Aug 15, pod shatter, or a damp small-seed bin.
- **Immediate damage:** show the first persisted change: stand loss or crust failure, pollination shortfall, infection pressure, or a lot graded on the oilseed profile.
- **Delayed degradation:** let stand and Ky yield loss, shatter and seed drop, self-heating spoilage and grade decay accumulate under visible bounds.
- **Spread:** show pressure reaching neighbouring fields, the hired hive, shared machines and header, bins, specialty-oil buyers and the following rotation crop.
- **Persistence:** prove that failed stands, seedbank, pathogen pressure, lot condition and debts survive the year boundary - and that no phantom legume credit is minted.
- **Observation:** surface crust or frost risk, drought, a pollination opportunity, shatter risk or a self-heating bin with the resolving action.
- **Recovery:** price replant, hive booking, spray, drying and aeration once, with residual damage kept and no phantom credit.
- **Refusal and valuation:** trace shatter-damaged, damp and off-type lots at 1,050¢/bu through every outlet.
- **Settlement:** reconcile seed, N with no credit, hives, fuel, drying, inventory, cash and NAV exactly once.

## Where it appears

- **Guided Farm:** the Crops desk canola field page (stand near 0.65, stage, moisture), the fine-seed planting card with the 5.5 lb/ac rate, the crusting card, the hive booking card, the pod-shatter card, the rotation-credit card that explicitly says "no legume credit", and the small-seed bin page.
- **Manual:** the planting, spraying, harvest and grain-handling tool groups with field, hive and bin pickers - brief.
- **AI cockpit:** the field job view with calls, deltas and rejected codes - brief.

## Core loop

1. **Notice** the canola card: stand, crust risk, bloom date, pod condition and bin heat.
2. **Choose** to plant, break a crust, book hives, spray (outside bloom), harvest, dry or sell.
3. **Confirm** after a preview that shows the seed cost, the hive cost and the shatter risk.
4. **See** the stand, the lot and the journal update - including the credit line staying at zero.
5. **Review** the oilseed gate and the rotation interval before next season.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Plant | Field > Plant | Seed, acres, date | Debits 5.5 lb/ac; sets stand near 0.65 |
| Break crust | Field > Emergence | Field, implement | Recovers part of a crusted stand at field-work cost |
| Book hives | Field > Pollination | Hives, date | Raises pollination; posts hive cost |
| Scout / spray | Field > Protect | Field, product | Lowers disease and pests; bloom spray raises bee hazard |
| Harvest | Field > Harvest | Field, header, date | Creates a lot with moisture, shatter loss and grade |
| Dry / aerate | Bin > Grain | Lot, target moisture | Lowers small-seed moisture; posts cost |
| Sell specialty oil | Market > Sell | Lot, outlet | Applies identity gates at 1,050¢/bu |
| Crush / donate | Market > Sell | Lot, outlet | Settles at commodity value with discounts |

- **Control specifics:** the seed field is a number in lb/ac (default 5.5, bounded to stock, step 0.5) with the expected stand recomputed; the hive date is a picker constrained around the bloom date; the crust-break implement, bin lot and outlet are pickers.
- **Bounds, units and defaults:** drying target moisture is bounded and defaults to the current reading; bales and bushels are integers; every field shows its unit (lb/ac, bu/ac, %, ¢/bu, lb).

## Screens and panels

- **Field header:** stage, GDD to 1,100, stand, moisture, N and weed pressure.
- **Fine-seed card:** "Seed: 5.5 lb/ac" and the expected stand near 0.65, with the shallow-planting note.
- **Crust card:** crust severity, the break action and the expected recovery band.
- **Hive card:** bloom date, hives booked and the pollination band.
- **Shatter card:** pod condition, wind risk and the Jul 25-Aug 15 window.
- **Rotation-credit card:** the previous crop, and "No legume credit applies to canola" in plain language.
- **Bin page:** moisture, self-heating risk and days held.
- **Empty state:** "No canola yet. Plant the tiny-seeded oilseed from the Crops desk; it needs a fine seedbed."

## Feedback and consequences

- **Before commitment:** the planting preview shows the seed rate and crust risk; the hive preview shows the bloom deadline; the sale preview shows the shatter discount.
- **After commitment:** a journal line names the outcome ("Crust: 22% of the stand emerged") and the lot delta.
- **Warnings:** frost on seedlings, crust forming, no hives at bloom, pods ripe and windy, bin self-heating.
- **Never hide:** the 0.65 stand ceiling, a shatter loss, a self-heating discount, or the absence of a legume credit.
- **Estimates:** projected stand and drydown are estimates; the settled ticket is not.
- **Deal before commitment:** the planting dialog shows 5.5 lb/ac x price, the round cost, cash before → after, the crust risk and the expected 0.65 stand; the sale dialog shows the shatter and self-heating discounts before Confirm.
- **In-dialog receipt:** the crust-break, harvest and sale dialogs each keep a receipt - emerged percentage, lot moisture and grade, the ¢/bu settled - plus "Do another".

## Progression and unlocks

- **First season:** plant into a fine seedbed, book hives, harvest one lot and sell it.
- **Second step:** a crusted field and a shatter loss; a damp bin that heats.
- **Later:** specialty-oil contracts, the two-year rotation interval and the legume-credit lesson.

## Failure and recovery

- "The crust trapped the seedlings." -> Break the crust now; the recovered stand is partial.
- "No hives at bloom; pods are thin." -> Book earlier next year; this year's loss stays.
- "Pods are shattering in the wind." -> Harvest now, accepting higher moisture.
- "The bin of small seed is self-heating." -> Dry or aerate immediately.
- "You followed a legume, but canola gets no N credit." -> Apply the full N; the rotation card explains why.
- "The specialty buyer refused: damaged seed." -> Route to crush at the commodity value.

## Workers and automation

- Planting, spraying and harvest are work orders with crew and machine queues.
- Hive booking is a contractor appointment with arrival date and cost.
- The plan queue can stage plant -> break crust -> book hives -> harvest -> dry, and flags a spray that overlaps bloom.

## Accessibility and comfort

- Keyboard path: Crops desk -> canola field -> action -> confirm.
- Crust, pollination and self-heating are icon plus text, never colour alone.
- Numbers in lb/ac of seed, bu/ac, %, ¢/bu and bushels, tabular; the tiny seed rate is always shown in lb, not implied.
- Reduced motion freezes the emergence animation; sound is opt-in.
- Plain copy for crusting, shatter, self-heating and specialty oil, with first-use tooltips.
- **Mobile and a11y gates:** the fine-seed card, crust card and bin page fit 360 px without horizontal overflow; the seed stepper and hive date controls are 44 px targets; axe reports no serious or critical violations with the sale dialog open; the accessible name states the unit ("Seed rate, pounds per acre").

## Player mental model and learnability

- **Prerequisites:** small seed needs a fine seedbed; canola is an oilseed, not a legume; hives improve set.
- **Likely misconception:** "following soybeans gives canola the nitrogen credit." The rotation card must say no in plain words, with the reason.
- **First success:** an even emergence from a fine seedbed despite the low 0.65 stand.
- **Teaching order:** fine seedbed -> crust -> hives -> shatter -> small-seed storage -> specialty sale -> rotation interval.
- **Safe practice:** Practice mode with a legume predecessor and a crust event, so both lessons can be seen without a real loss.

## Usability risks

- **A legume credit is assumed from the rotation** - prevention: the credit card reads "none" for canola and names the predecessor; recovery: the N plan shows the full requirement.
- **The 0.65 stand is read as a failure** - prevention: the card labels it the expected stand, not a loss; recovery: the comparison with other crops explains it.
- **Shatter is invisible until the lot shrinks** - prevention: the pod card shows shatter risk before harvest; recovery: the ticket itemises the loss.
- **Self-heating is discovered at sale** - prevention: the bin page shows heat risk and the airflow action; recovery: dry and keep the discount visible.
- **The 0.65 stand is read as a missing value** - prevention: the card says "expected stand 0.65" with the crop's normal range; recovery: the field header shows the measured stand beside it.
- **The no-credit row is read as a zero credit** - prevention: the rotation card reads "no legume credit - canola is not a legume", not a silent 0; recovery: the N plan shows the full requirement.

## Emotional experience and pacing

- **Before:** precision anxiety - everything about this crop is small and exact.
- **During:** careful emergence checks, then bloom and pod watch.
- **After:** relief at a clean lot, or a wince at the shatter discount.
- **Peak and ending:** the peak is a perfect emergence from tiny seed; the ending is the oilseed ticket. Remove fiddliness without removing precision.

## Juice and feedback moments

- **Fine seed pours** (level 1): the seed counter ticks down 5.5 lb/ac; reduced motion: final number; sound: none.
- **Hives at bloom** (level 2): a hive marker settles at the edge and the pollination band lifts; reduced motion: static marker; sound: soft buzz, opt-in.
- **Shatter warning** (level 2): pods flicker once and the card turns amber with the harvest action; reduced motion: static amber card; sound: one dry rattle, opt-in.

## Open questions

- How can the "no legume credit" rule be taught without a lecture?
- Should crust-breaking be a distinct tool or a replant variant?
- Is the tiny seed rate better understood through the seed tile or through the planting animation?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The 5.5 lb/ac seed rate and 0.65 expected stand are shown, not replaced by row-crop defaults.
- [ ] A legume predecessor grants no N credit or rotation bonus, and the card says so.
- [ ] Hives show a boost and a bloom deadline.
- [ ] Crusting and pod shatter are visible before they become a sale discount.
- [ ] A damp lot shows self-heating risk before the sale.
- [ ] The seed field is bounded to stock, defaults to 5.5 lb/ac and labels pounds, not an implied row-crop rate.
- [ ] The rotation row states "no legume credit" with its reason in text, never a silent zero.
- [ ] The crust-break receipt shows the recovered stand before the next action.
- [ ] Shatter and self-heating estimates are labelled as estimates and replaced by settled discounts on the ticket.
- [ ] At 360 px the crust card and sale dialog do not overflow and axe reports no serious or critical violations.

## Core dependencies (out of scope)

- The seed rate, stand fraction, oilseed profile and rotation interval are catalog truth.
- Pollination sensitivity, crusting and storage-heating models are engine calibration.
- The legume-credit predicate, grade discounts and settlement are engine truth; the UI displays them.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
