# Consequence audit: swine - gameplay UX prompt

> Adapted from `prompts/consequences/animals/07-swine.md`. Focus: the Guided Farm experience of pen density, water and ration failure, disease spread, manure pressure and recovery in the swine herd.

## Player fantasy

You run a swine herd from pen to processor. You want to feel the daily weight of it - the bunk, the water, the sow barn - and the honest chain when a pen slips: a ration gap, a water failure, a farrowing gone cold. And recovery should be a choice with a price: thin, fix water, treat, clean, cull - with the carcass grade and the processor ticket showing what you saved and what you lost.

## Goals

- **See the baseline:** herd ids, head and sow count, pen density, health, care ages, ration and switch stamps, water delivery, manure storage, quarantine and withdrawal, mortality debt.
- **Name the trigger:** an overcrowded pen, a water or feed failure, a ration gap or abrupt switch, heat stress, a sick pen mixed with a clean one, sow neglect, or cold-wet piglets.
- **Feel the first effect:** health, welfare, ration, water, manure, disease and mortality debt change - visibly.
- **Watch it compound:** density stress, feed and water debt, the nutrient gap, disease spread, manure accumulation and survival decline accrue under clear bounds.
- **See it spread:** neighbouring pens and herds, shared water, fence and workers, manure zones and fields, neighbours, buyers and processors.
- **Find it again after the year boundary:** disease, quarantine, withdrawal, manure debt, mortality debt and carcass grade history survive the rollover.
- **Act on the first warning:** a herd card that names the cause, severity, affected ids, deadline and the enabling action before the loss is irreversible.
- **Recover at a real cost:** thin, repair water and feed, correct the ration, treat, clean, cull, dispose - charged once and bounded, with residual damage kept.
- **Face the processor:** sick, withdrawn, overdense or out-of-condition pigs are condemned, downgraded or refused - and capacity overflow is a coded outcome, not a silent queue.
- **Reconcile:** inventory removal, cash, receivables, liabilities and NAV exactly once.

## Where it appears

- **Guided Farm:** the Animals desk swine page, the pen card, the sow and farrowing card, the manure and compliance card, the processor queue, and the sale gate.
- **Manual:** the livestock, manure and sales tool groups - brief.
- **AI cockpit:** the herd view with calls, deltas and rejected codes - brief.

## Core loop

1. **Notice** the herd card: head, density, welfare band, water, ration, cleaning due, any alert.
2. **Choose** the next action: feed, water, ration, clean, treat, farrow, cull, deliver.
3. **Confirm** with the cost and the expected effect - and the ration-switch penalty.
4. **See** the welfare, grade and journal result.
5. **Review** whether the pen recovered or the disease and debt records still carry the damage.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy feeder pigs | Shop | Head | Starts the herd |
| Feed / water | Pen > Feed | Quantity | Restores reserve; thirst and hunger tiers fall |
| Switch ration | Ration card | Components | Matches the phase; an abrupt switch charges a penalty |
| Clean pen | Pen > Home | - | Clears the pen-condition penalty at a cost |
| Move manure | Manure card | Field, quantity | Lowers storage and spreads nutrients; filing deadlines apply |
| Vaccinate / treat | Pen > Health | Programme, product | Raises coverage or treats; treatment starts withdrawal |
| Quarantine | Health board | Pen or ids | Separates the sick from the clean |
| Farrow assist | Sow card | Sow | Reduces litter loss at a cost |
| Creep heat / dry bedding | Sow card | Piglets | Reduces cold-wet and crushing risk |
| Cull | Herd > Sell | Head, buyer | Quote from weight, grade and history |
| Sell / deliver | Sale gate | Head, slot | Settlement from grade, welfare and withdrawal |
| Dispose | Deadstock card | Method | Removes the carcass and its charge |

- The pen picker carries the health and quarantine chip on each option, so a sick pen cannot be picked by mistake; the ration builder shows components against the phase with the switch penalty priced.
- Manure spread takes a field picker and a quantity in tonnes bounded by the storage, with the filing deadline and the fine shown beside the field; sow actions take a sow picker with gestation day, and the piglet count defaults to the litter.
- Cull and deliver are bounded head counts; the processor slot is a picker with the remaining capacity on each option; no carcass grade or price is ever typed.

## Screens and panels

- **Herd header:** head, sows, density against the cap, welfare band, health, withdrawal chip.
- **Pen card:** bunk centimetres per head, water delivery, cleaning due, pen condition.
- **Ration card:** components against the phase, the switch penalty, and the feed hazard.
- **Sow and piglet card:** gestation day, farrowing window, creep temperature, cold-wet risk.
- **Manure card:** storage, the MMP filing deadline, field spread, and the compliance fine.
- **Health board:** disease cards, quarantine, treatment log, withdrawal countdown.
- **Processor queue:** capacity, overflow state, booked slots.
- **Sale gate:** carcass grade, welfare floor, refusal code and release path.
- **Empty state:** "No swine herd yet. Buy feeder pigs from the Shop; a confinement barn and a pen are required."

## Feedback and consequences

- **Before commitment:** the ration-switch penalty, the cleanup cost, the log spread cost, and the delivery quote.
- **After commitment:** the welfare band, carcass grade and the journal line.
- **Warnings:** over the density cap, water low, pen cleaning overdue, manure near its deadline, piglets cold and wet, disease spreading, withdrawal active, processor capacity full.
- **Never hide:** a condemn, a compliance fine, a capacity overflow, or the fact that recovery is partial.
- **Receipt:** cleaning, treatment and delivery each end on a receipt with the welfare delta, the cost and the grade; a capacity-overflow receipt says "waitlisted" or "refused" in words, never a bare code.
- **The deal before commitment:** the manure card shows storage, the deadline and the fine before the spread; the sale gate shows kg × grade, the welfare floor and cash after before confirm.
- **Estimates stay estimates:** the carcass grade is an estimate until settlement, and a missing water reading says "not measured", not zero.

## Progression and unlocks

- **New player:** buy a pen, feed and water, and sell one clean load.
- **Mid game:** rations, cleaning, sows and piglets.
- **Later:** manure compliance, processor capacity, biosecurity, year-boundary carry-over.

## Failure and recovery

- "The pen is over its cap. Welfare is falling and disease pressure is rising." -> Thin.
- "Water is out. Pigs are climbing the thirst tiers." -> Repair.
- "This ration is short of the phase. Gain and cull value are falling." -> Rebalance.
- "The pen is due for cleaning. Manure is raising disease pressure." -> Clean.
- "The manure store is near its filing deadline." -> Move manure.
- "The piglets are cold and wet. Litter loss is likely." -> Creep heat, dry bedding.
- "The processor refuses these pigs: withdrawal active." -> View withdrawal.
- Every refusal keeps the lot selected and names the next valid action.

## Workers and automation

- Daily chores are work orders: feed, water, cleaning, manure, health watch. The crew panel shows who is assigned and what is skipped.
- A vet call is a contractor booking.
- The plan queue can stage: water -> ration -> clean -> treat -> deliver.

## Accessibility and comfort

- Keyboard path: herd list -> swine page -> pen -> action -> confirm.
- Density, disease, withdrawal and quarantine are icon + text.
- Numbers in centimetres, kilograms, °C, days and dollars, tabular and with units.
- Reduced motion for the welfare gauge; no flashing on a farrowing or disease event.
- Plain copy for creep, farrowing, condemn, withdrawal and capacity overflow, with a tooltip on first use.
- At 360 px the pen card and manure card stack with no horizontal scroll; the welfare band carries a word ("fair") beside its colour; farrow and clean-pen buttons are 44 px.
- Axe clean on the swine page with the manure and sale dialogs open; the "Clean pen" accessible name matches the visible label.

## Player mental model and learnability

- **Prerequisites:** pigs need space, water, feed and clean pens; sows farrow and piglets need warmth.
- **Likely misconception:** "pigs are hardy." The pen card shows welfare and disease pressure rising before any death, so the slope is visible.
- **First success:** a pen that holds welfare through a week and sells clean.
- **Teaching order:** feed and water -> density -> cleaning -> ration -> sows and piglets -> disease -> processing -> manure compliance.
- **Safe practice:** practice mode; a ration switch is previewed; a sale is previewed.

## Usability risks

- **A sick pen is mixed with a clean one** - prevention: the pen selector shows health status and quarantine; recovery: separate, treat and quarantine.
- **Manure compliance is discovered at the fine** - prevention: the manure card shows the deadline and the field spread; recovery: move manure and pay the fine if late.
- **A withdrawal block reads as a bug** - prevention: the sell button names the product and the days remaining; recovery: link to the health board countdown.
- **Trust risk: the carcass grade is an estimate until the processor settles** - prevention: label the estimate; recovery: the ticket shows the final grade.
- **A sick pen looks the same as a clean one in the picker** - prevention: each pen option carries the health and quarantine chip; recovery: quarantine from the same card and see the state change.
- **The manure fine appears only after the deadline** - prevention: the manure card counts the days down and shows the fine amount; recovery: spread late and read the fine on the receipt.

## Emotional experience and pacing

- **Before:** the weight of a herd that depends on routine.
- **During:** busy chores, a farrowing night, a disease card.
- **After:** relief at a clean load, or a hard cull.
- **Peak and ending:** a farrowing is the peak; the processor ticket is the ending. Remove panic, keep the stakes.

## Juice and feedback moments

- **Piglets born** (level 3): the litter appears with a count and the creep warmth settles; reduced motion: static litter; sound: soft grunts, opt-in.
- **Pen cleaned** (level 1): the pen-condition bar resets; reduced motion: static bar; sound: none.
- **Disease warning** (level 2): a calm amber card names the pen and the action; reduced motion: static card; sound: one low note.
- **Load settles** (level 3): grade, kilograms and deductions land on one ticket; reduced motion: final ticket; sound: quiet.

## Open questions

- How much sow and farrowing depth belongs in a first herd?
- Should manure compliance be a standard-ruleset pressure or a `realism_v1` one?
- Should processor capacity be visible as a queue or only as a refusal?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Density above the cap is refused and priced in welfare.
- [ ] Water and ration gaps progress under clamps and show in the status readout.
- [ ] Disease spreads pen-to-pen through shared workers and water, and quarantine blocks sale.
- [ ] Piglet loss is caused by cold-wet or crushing, not at random.
- [ ] A withdrawn or sick pig is condemned or refused at every outlet.
- [ ] Manure deadlines and fines are visible before they post.
- [ ] The carcass grade persists across relabel and retry.
- [ ] The pen picker shows health and quarantine, and manure spread is bounded by storage with the deadline and fine visible.
- [ ] Sow and piglet actions default to the litter and gestation state and never ask for a typed id.
- [ ] The delivery receipt shows kg, grade, welfare floor and cash; a capacity overflow is named in words.
- [ ] The swine page at 360 px has no horizontal overflow and 44 px action targets.
- [ ] Axe reports no serious/critical violations with the manure and sale dialogs open.

## Core dependencies (out of scope)

- Growth, gestation, disease and mortality models are engine calibration; the UI displays them.
- Carcass grade, welfare floor, processor capacity and manure rules are engine/catalog truth.
- Settlement and NAV are engine settlement; the UI reconciles but never recomputes.
