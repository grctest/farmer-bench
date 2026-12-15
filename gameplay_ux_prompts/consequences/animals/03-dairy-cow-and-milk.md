# Consequence audit: dairy cow and milk - gameplay UX prompt

> Adapted from `prompts/consequences/animals/03-dairy-cow-and-milk.md`. Focus: the Guided Farm experience of missed milking, mastitis, cold-chain failure, refusal and recovery in the dairy herd and bulk tank.

## Player fantasy

You milk a small dairy herd and own the tank. You want to feel the twice-daily pull - the parlor, the bulk tank, the morning SCC number - and the honest chain when a milking is missed or the cooler fails: a cow's mastitis lifting the whole tank, a warm load spoiling, the notice that the tank will dump. And you want recovery to cost something real: the vet, the withdrawal, the dumped load, the cull - with the grade coming back only as far as it honestly can.

## Goals

- **See the baseline:** head, lactation day, daily milk kg, SCC and grade, tank temperature and cooler capacity, component tests, dry-off and rebreeding clocks, care stamps, milk hold and withdrawal.
- **Name the trigger:** a skipped milking session, a skipped udder check or SCC test, a failed cooler, milk held too long, a dirty bulk tank, an overrun dry-off, or a diseased cow commingled into the tank.
- **Feel the first effect:** the milking factor, yield, SCC and grade, tank temperature, hold stamp and treatment record change - visibly.
- **Watch it compound:** each missed session permanently removes yield that a later double session cannot repay, mastitis lifts SCC, the component discount deepens, the tank heat-leaks, the spoilage share grows toward a full dump, and dry-off overrun costs condition.
- **See it spread:** one high-SCC or HPAI cow contaminates the common tank and the rest of the herd's milk; a failed cooler spoils every commingled lot; the cull and calf outlets carry the same health truth.
- **Find it again after the year boundary:** SCC, mastitis and treatment records, withdrawal, milk hold, tank and dump stamps, lactation and dry-off state, dumped-lot history and cull records survive the rollover.
- **Act on the first warning:** a tank card that names the cause, severity, affected ids, deadline and the enabling action before the tank dumps.
- **Recover at a real cost:** restore the milking cadence, treat the udder with withdrawal, run the diagnostic, service the cooler, clean the tank, dump the load, enforce dry-off, cull and replace - charged once and bounded, with residual damage kept.
- **Face the buyer:** warm, high-SCC, positive-screen or held milk is refused or discounted - and a diseased cow's milk never pays premium at any outlet.
- **Reconcile:** milk lot quantity, dumped share, cash, receivables, veterinary liability, replacement purchase and NAV exactly once.

## Where it appears

- **Guided Farm:** the Animals desk dairy page (lactation, SCC, tank), the milking card, the bulk tank card, the component card, the health board, the dry-off and rebreeding card, and the milk sale gate.
- **Manual:** the dairy husbandry and sales tool groups - brief.
- **AI cockpit:** the herd and tank view with calls, deltas and rejected codes - brief.

## Core loop

1. **Notice** the herd card and the tank card: milk kg, SCC band, temperature, hold, care due.
2. **Choose** the next action: milk, test, treat, service the cooler, clean, dump, dry off.
3. **Confirm** with the cost and the expected effect - and the yield loss already taken.
4. **See** the yield and grade settle and the journal line post.
5. **Review** whether SCC or temperature came back, or whether the damage is now on the record.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Milk session | Herd > Milking | Herd | Books today's yield; a missed session cuts yield permanently |
| SCC test / udder check | Herd > Health | Cow or herd | Records mastitis above the threshold and may start a withdrawal |
| Treat mastitis | Herd > Health | Product, ids | Posts treatment, starts withdrawal and milk discard |
| Service cooler | Bulk tank | - | Restores cooling capacity at a posted cost |
| Clean bulk tank | Bulk tank | - | Clears the hygiene penalty on the load |
| Dump load | Bulk tank | Load | Takes the loss now instead of a refused load later |
| Dry off / rebred | Herd > Breeding | Cow | Ends lactation, starts the dry period and the rebreeding wait |
| Sell milk | Milk lot | Buyer | Settles at collection-time grade, temperature, screen and hold |
| Cull / replace | Herd > Sell | Cow, buyer | Quote from health and history; replacement is a new purchase |

- The milk session is one tap with only the herd picker; test and treat use a cow picker labelled by id and lactation day, a product picker showing the withdrawal in days, and a herd-wide option that states how many cows it covers.
- Dump load asks which load and shows litres × price lost before confirming; cooler service is a single priced action with the restored capacity shown on the receipt.
- Tank temperature is a read-only engine value with its unit and the safe band in words - never an input a player or caller can set.

## Screens and panels

- **Herd header:** head, lactation day, daily milk kg, SCC, grade, dry-off clock, withdrawal chip.
- **Milking card:** sessions due, the last session, and the permanent penalty already suffered from misses.
- **Bulk tank:** temperature, cooler capacity, spoilage share, the dump threshold, active holds.
- **Component card:** fat and protein, SCC band, grade, and each discount factor with its cause.
- **Health board:** mastitis cases, treatment log, withdrawal countdown, HPAI milk hold.
- **Dry-off and rebreeding card:** days in milk, dry date, next breeding window.
- **Milk sale gate:** price, discount, refusal code, and the release path.
- **Empty state:** "No dairy herd yet. Buy dairy cows from the Shop; a freestall barn, a parlor and a bulk tank are required."

## Feedback and consequences

- **Before commitment:** the per-session yield, the cost and withdrawal of a treatment, the cooler service cost, and the effect of dumping now versus later.
- **After commitment:** the tank temperature, the SCC band, the grade and the journal line.
- **Warnings:** milking overdue, SCC rising, tank above the safe maximum, cooler off, hold active, dry-off overdue, buyer will refuse.
- **Never hide:** a discounted grade, a dumped share, a refused load, or the fact that recovery is partial.
- **Receipt:** the milk sale ends on the milk ticket in the dialog (litres, grade, discount, cash); the dump receipt states the litres and dollars lost and keeps the load's history; a refused load receipt keeps the temperature and the release action on screen.
- **The deal before commitment:** before a treatment, the withdrawal days and the milk that will be discarded; before a dump, the loss now against the expected refused-load discount later.
- **Estimates stay estimates:** the collection-time SCC and grade are labelled separately from the settlement, and a missing cooler reading says "not published", not cold.

## Progression and unlocks

- **New player:** buy cows, milk on time, and sell one clean load.
- **Mid game:** mastitis, treatment and withdrawal, cooler service, dry-off and rebreeding.
- **Later:** commingled tanks across herds, HPAI holds, replacement economics, year-boundary carry-over.

## Failure and recovery

- "Milking is overdue. Each missed session removes 15% of yield, and a later double session cannot repay it." -> Milk.
- "The SCC is above the mastitis threshold. The tank grade is falling." -> Test, treat.
- "The bulk tank is above the safe temperature. The load will spoil and then dump." -> Service the cooler; dump if it is already lost.
- "This milk is on hold: a reportable screen is active for 3 more days." -> View hold.
- "The processor refuses this load: the tank was too warm at collection." -> Dump, service, retry.
- "This cow is past 305 days of lactation. Dry her off or lose condition." -> Dry off.
- Every refusal keeps the milk lot selected and names the next valid action.

## Workers and automation

- Milking and tank chores are work orders. The crew panel shows who is assigned and what is skipped when nobody is free.
- A vet call is a contractor booking with its own cost and schedule.
- The plan queue can stage a sequence: test -> treat -> recheck -> dump -> service the cooler.

## Accessibility and comfort

- Keyboard path: herd list -> dairy page -> tank -> action -> confirm.
- SCC, hold, withdrawal and quarantine are icon + text, never colour alone.
- Numbers in kg, litres, °C, days and dollars, tabular and with units.
- Reduced motion for the tank gauge; no flashing on a mastitis or dump event.
- Plain copy for SCC, mastitis, bulk tank, milk hold and dry-off, with a tooltip on first use.
- The tank gauge carries a text value and the safe band in words; at 360 px the bulk tank card and the sale gate stack without horizontal scroll.
- Axe clean on the dairy page with the treatment and dump dialogs open; milk, dump and cooler-service buttons are 44 px targets.

## Player mental model and learnability

- **Prerequisites:** cows must be milked on schedule, a tank must stay cold, and treated milk has a withdrawal.
- **Likely misconception:** "a missed milking can be made up later." The milking card shows the 15% loss already taken, and a double session does not restore it.
- **First success:** one full day of on-time milking with the tank holding in the safe band.
- **Teaching order:** milking cadence -> tank temperature -> SCC and mastitis -> treatment and withdrawal -> milk hold -> dry-off -> cull and replace.
- **Safe practice:** practice mode; a treatment is previewed with its withdrawal; a dump is previewed with its loss.

## Usability risks

- **Warm milk is sold before it dumps** - prevention: the tank card shows the temperature trend and the dump threshold, and the sell action is blocked at the gate; recovery: dump, service the cooler, then retry.
- **A withdrawal block reads as a bug** - prevention: the sell button names the product and the days remaining; recovery: link straight to the health board countdown.
- **A missed milking is assumed recoverable** - prevention: the milking card shows the permanent loss; recovery: restore the cadence, but the loss stays on the record.
- **Trust risk: SCC and grade are estimates until the buyer settles** - prevention: label the collection-time reading separately from the settlement; recovery: the milk ticket shows the final grade and discount.
- **A dump is one tap away from an accidental loss** - prevention: the dump dialog shows the litres and their value and needs an explicit confirm; recovery: the receipt records the dumped lot and the history keeps it.
- **A not-yet-milked day reads as zero yield** - prevention: the card distinguishes "not milked yet" from a settled 0 kg; recovery: the milk action clears it and the yield posts on the receipt.

## Emotional experience and pacing

- **Before:** the rhythm of animals that depend on you twice a day.
- **During:** tension when the tank climbs; tenderness when a cow comes back.
- **After:** quiet pride in a clean load, or grief at a cull.
- **Peak and ending:** the dump notice is the peak - dread with a deadline - and the settlement ticket is the ending. Remove panic, keep urgency.

## Juice and feedback moments

- **Clean milking** (level 1): the milk level rises and the tank temperature holds; reduced motion: static fill; sound: none.
- **Tank cooling** (level 2): the temperature needle settles into the safe band; reduced motion: final number; sound: soft hum, opt-in.
- **Load settles** (level 3): grade, litres and discount land on one ticket; reduced motion: final ticket; sound: quiet chime, opt-in.
- **Dump** (level 2): the tank empties with a sober notice, never a celebration; reduced motion: static notice; sound: one low note.

## Open questions

- Should the player see per-cow SCC or only the tank reading?
- How harsh should a missed milking be for a student's first week?
- Should HPAI milk holds appear in the standard ruleset or only in `realism_v1`?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The milking card shows the permanent yield loss from a missed session, and a double session does not restore it.
- [ ] Tank temperature comes from the engine's head-weighted reading and a caller-supplied reading cannot clear it.
- [ ] A mastitis case raises SCC, starts a withdrawal and discounts the commingled load.
- [ ] The dump notice appears before the full-dump threshold and names the enabling action.
- [ ] A held or warm load is refused or discounted at every milk outlet.
- [ ] Dry-off and rebreeding read persisted clocks and cannot be skipped for free.
- [ ] A replacement cow inherits no phantom premium from the culled cow.
- [ ] The treatment dialog shows the product, the withdrawal days and the milk to be discarded before confirm.
- [ ] The milk ticket receipt shows litres, grade, discount and cash, and a refusal keeps the temperature and the release action on screen.
- [ ] Tank temperature is a read-only engine value with its unit and band; no control lets the player type it.
- [ ] The dairy page at 360 px has no horizontal overflow and 44 px action targets.
- [ ] Axe reports no serious/critical violations with the treatment and dump dialogs open.

## Core dependencies (out of scope)

- Milk yield, SCC uplift, spoilage and tank temperature are engine calibration; the UI displays them.
- Milk grade, settlement multipliers and hold rules are engine/catalog truth.
- Settlement, dump share and NAV are engine settlement; the UI reconciles but never recomputes.
