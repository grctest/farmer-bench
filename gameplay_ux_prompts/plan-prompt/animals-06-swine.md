# Swine herd - gameplay UX prompt

> Adapted from `prompts/plan-prompt/animals-06-swine.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Run a farrow-to-finish barn where the ration is a recipe you must complete, the sows set the calendar, and one biosecurity mistake can lock the whole site - a management puzzle with pigs, not a spreadsheet.

## Goals

- Teach the four-part swine ration: grain, soy protein, roots and mineral. "You grew corn but forgot soy" must be a visible, costly mistake.
- Make sows and litters the heartbeat: breeding, 114-day gestation, farrowing, 10-piglet litters, weaning at 7 kg, 160-day interval.
- Make biosecurity concrete: a reportable disease triggers a movement standstill and a trace-back lock with a countdown.
- Show ventilation, water and stocking density as heat defenses in a confinement barn.
- Keep the finish cycle clear: 120 days to 140 kg at a 3.0 FCR, then graded pork and piglet sales.

## Where it appears

- **Guided Farm:** a Swine barn card on the map; a Herd detail screen; alerts for missing soy, heat, standstill; sow and piglet suggestion cards.
- **Manual:** livestock tools (`buy_livestock`, facilities, ration, breeding, health, sale, manure, quarantine) scoped to swine.
- **AI cockpit:** the model's ration, breeding and biosecurity calls, including a locked-site state.

## Core loop

1. **Notice** the herd strip: head, sows, average kg, ration completeness (4/4), heat badge, health, standstill lock.
2. **Choose** - assign a facility, complete the ration, breed or farrow, wean, treat, sell or cull.
3. **Confirm** with a preview: feed cost and components, litter expectation, sale grade and price.
4. **See** the result: a farrowing card, a piglet lot, a pork settlement, the journal line.
5. **Plan** the next cycle: the sow calendar and the barn's weight curve.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy swine | Shop > Animals | Head (0-100), facility | Debits cash at the published per-head price |
| Assign facility | Herd > Home tab | Nursery / small finisher / commercial finisher | Sets capacity and ventilation profile; full or nonexistent facilities are refused |
| Build ration | Herd > Feed tab | Grain, soy-meal, roots, mineral | Four required slots; a missing component cuts intake, gain and health |
| Refill water | Herd > Home tab | - | Keeps 8 L/head/day flowing; a gap raises heat risk |
| Check ventilation | Herd > Home tab | Fan setting | Changes thermal state; overcrowding with poor airflow raises mortality |
| Breed sow | Herd > Breeding tab | Sow, boar | Age/BCS gate, 114-day gestation, expected litter |
| Wean piglets | Herd > Nursery tab | Litter | Piglets move to a nursery lot at 7 kg |
| Quarantine / treat | Herd > Health tab | Animals | Isolates bought-in stock; treatment starts withdrawal |
| Sell pork / piglets | Herd > Sell tab | Lots, buyer | Graded pork per lb, piglets per head |
| Spread manure | Holdings > Manure | Field, amount | Nutrient return within setback |

- **Control notes:** the ration builder's four slots are required pickers (grain, soy-meal, roots, mineral) with stock on hand beside each and no free-text feed id; head count is bounded (0-100) and the facility picker shows each option's capacity and ventilation profile; water and kg fields carry their units.

## Screens and panels

- **Herd header:** head count, sow count (of 8), average kg, days on feed, ration 4/4 chip, heat, welfare.
- **Tabs:** Home, Feed, Breeding, Nursery, Health, Sell, History.
- **Home:** facility card with capacity, ventilation setting, temperature, water level and stocking density bar.
- **Feed:** a four-slot recipe card. Each slot shows stock on hand and a red "missing" state with a Shop shortcut. The silage substitute is shown as accepted for one slot only, with the protein/mineral warning.
- **Breeding:** sow rows (age, BCS, last farrow, days open), farrowing countdown, expected litter, 160-day interval calendar.
- **Nursery:** piglet lots by weight with a 7 kg wean-ready chip and 140 kg market target.
- **Health:** disease cards including ASF and PRRS, a standstill banner with radius and days left, trace-back lock countdown, withdrawal list, DON refusal warning.
- **Sell:** pork grade quote and piglet price, with the market-weight target and the FCR cost of holding.
- **Empty state:** "No pigs yet. Swine need a confinement facility, water and a four-part ration."

## Feedback and consequences

- **Before commitment:** facility capacity, ration cost and missing components, breeding eligibility, sale grade and price.
- **After commitment:** weekly weight entries, farrowing card, weaning card, sale settlement, all in the journal.
- **Warnings:** soy missing, heat wave and airflow low, water empty, sow past due, ASF standstill active, DON refusal, pen over capacity.
- **Biosecurity is a persistent state:** the standstill and trace-back lock are banners with countdowns on every swine screen, not toasts.
- **The deal before the button:** the ration dialog shows daily intake, cost and the 4/4 completeness before commit, and the sale dialog shows cash before -> after with the grade and weight it assumes.
- **Receipt in the dialog:** farrowing, weaning and the pork sale end on a receipt card (litter size, kg weaned, grade, price per lb) with the money lines and "Do another", not a toast.

## Progression and unlocks

- **New player:** "House your first pigs" -> "Complete the ration" -> "Wean a litter" -> "Sell market pork".
- **Mid game:** the sow calendar and biosecurity drills unlock after the first farrow; quarantine appears when buying in stock.
- **Later:** multiple barns, contract buyers and AI cockpit herd comparison unlock with scale.

## Failure and recovery

- "The ration is missing soy-meal - pigs will not reach market weight." -> "Buy soy-meal".
- "This facility is full. Choose another or sell pigs." -> "Manage facility".
- "A reportable disease was detected. Movement is stopped within 3 miles and trace-back is locked for 30 days." -> "View lock".
- "Sows must be 240 days old and BCS 2.5 to breed." -> "Feed up or wait".
- "This hog is under withdrawal and cannot be sold." -> "View withdrawal".
- Locked or failed states stay visible until they clear.

## Workers and automation

- Feeding, watering, cleaning, ventilation checks and herd movement are work orders; the crew panel shows binding and gaps.
- Automation assets (auto feeder, ventilation controller) appear as machine cards with condition and power, and their coverage is listed beside the chores.
- AI mode: the cockpit shows the model's breeding, weaning and biosecurity decisions and the resulting locks.

## Accessibility and comfort

- Keyboard path map -> barn -> tabs -> dialog; the breeding and sale dialogs trap focus.
- Ration slots use text + icon + color; "missing" is always written.
- Weights, prices and countdowns use tabular figures with units.
- Charts have text summaries.
- Reduced motion removes the farrowing animation; no flashing for disease alerts.
- At 360 px the four ration slots and the standstill banner stack without horizontal overflow; slot buttons and the fan control are 44 px on touch.
- Axe is clean for serious/critical issues with the biosecurity banner and the sale dialog open; "missing" is in the accessible name of an empty slot, not only its colour.

## Player mental model and learnability

- **Prerequisites:** the student knows pigs are housed in a barn, need feed and water, and are sold by weight.
- **Likely misconception:** a ration is one feed bag. Swine need four components - grain, soy protein, roots and mineral - so the feed tab must render four required slots, not a single picker.
- **First success:** house pigs, fill all four ration slots and watch the 4/4 chip complete while the weight curve responds.
- **Teaching order:** facility and water, the four-part ration, sow breeding and farrowing, weaning, biosecurity, then graded sales.
- **Safe practice:** the "House -> Complete the ration -> Wean -> Sell" guided chain before a biosecurity standstill can occur.

## Usability risks

- **Forgetting soy-meal** - prevention: the missing slot is red with a Shop shortcut and the herd strip shows 3/4; recovery: "Buy soy-meal" restores the slot and intake.
- **Ignoring ventilation in heat** - prevention: a heat badge plus airflow reading on the Home tab; recovery: fan adjustment is one click and the mortality risk is explained.
- **Selling under withdrawal or standstill** - prevention: the Sell tab blocks with the days remaining; recovery: the lock banner links to the withdrawal list.
- **Reading the standstill as a toast** - prevention: the ASF/PRRS standstill is a persistent banner with radius and countdown on every swine screen; recovery: "View lock" explains trace-back.
- **A disabled sale under standstill that looks like a bug** - prevention: the Sell button states the lock, its radius and days left on its face; recovery: "View lock" explains what clears it.
- **A missing ration component shown as a full slot** - prevention: an empty slot reads "missing" in text with stock 0 and a Shop shortcut; recovery: buying restocks the slot and the 4/4 chip completes.

## Emotional experience and pacing

- **Before:** puzzle curiosity - a barn to assemble and a recipe to complete.
- **During:** management pressure - sow calendar, farrowing, heat and the biosecurity shadow.
- **After:** satisfaction at a weaned litter and a graded pork settlement; dread handled honestly when a lock lands.
- **Peak and ending:** farrowing is the peak; the pork sale is the ending. The standstill should feel serious, not punishing.

## Juice and feedback moments

- **Farrowing** (level 3): piglet cards spill from the sow card with a litter count; reduced motion: instant litter list; sound: none by default.
- **Ration slot filled** (level 2): the slot flips from missing to stocked and the 4/4 chip completes; reduced motion: instant flip; sound: none.
- **Weaning** (level 2): the litter moves to the nursery with a 7 kg chip; reduced motion: instant move; sound: none.
- **Standstill banner** (level 1): it appears in place with radius and countdown, steady rather than flashing; reduced motion: same; sound: none.

## Open questions

- Does the four-slot ration teach the recipe, or do players just click every slot without thinking?
- How early should a biosecurity drill appear so the standstill is learned without ending a first run?
- Is a 114-day sow calendar too slow beside the 120-day finish cycle?

## Acceptance criteria

- [ ] A student can house, feed, breed, wean and sell without reading JSON or a tool name.
- [ ] Buying, breeding and selling have previews and confirmations.
- [ ] Farrowing and sale results land in the journal/inbox and are inspectable.
- [ ] The four ration components are shown as required, and a missing one is unmissable.
- [ ] The sow age/BCS gate and 114-day gestation are visible on the sow rows.
- [ ] A standstill/trace-back lock shows its radius and countdown and blocks sales.
- [ ] Heat, water and ventilation problems surface before mortality.
- [ ] Withdrawal blocks sales with the days remaining.
- [ ] Pork and piglet sales show distinct grades and prices.
- [ ] Manure is visible and usable and the mass balance is not double-counted.
- [ ] A second farrow-to-finish cycle is possible.
- [ ] Every number (head, kg, water litres, days) is bounded, unit-labelled and defaulted; the pork grade quote is marked estimate until settlement.
- [ ] The ration and sale dialogs show current state (4/4 chip, cash before -> after) next to the choice before commitment.
- [ ] Farrowing, weaning and sale end on an in-dialog receipt and post to the journal/inbox.
- [ ] The standstill and trace-back lock are persistent text banners with radius and countdown on every swine screen, never a toast.
- [ ] A test would fail if a missing ration component stopped being marked missing or if the sale unlocked under standstill.

## Core dependencies (out of scope)

- Growth, FCR, heat, disease and reproduction probabilities are engine calibration.
- Pork grading and buyer prices are catalog/engine truth.
- ASF/PRRS radius and trace-back rules are engine compliance rules surfaced as events.
- Feed prices and the DON hazard model come from the input and disease systems.
