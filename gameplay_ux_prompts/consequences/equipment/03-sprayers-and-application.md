# Sprayers and application - gameplay UX prompt

> Adapted from `prompts/consequences/equipment/03-sprayers-and-application.md`. Focus: the Guided Farm experience of legal, clean, well-calibrated spraying - and what a careless changeover or a windy afternoon really costs.

## Player fantasy

You are the person with the nozzle and the label. You want to feel the responsibility of it: choosing the right product, the right day, the right rate - then living with a contaminated tank, a drift complaint from the neighbour, or a bin of grain that the elevator will not take because the residue is still there. And you want a cleanout to feel like a genuine, expensive act of care, not a magic button.

## Goals

- **See the baseline**: `sprayer_self_propelled` and `sprayer_pull_60ft` condition, hours, service, calibration, tank and fuel, registered hygiene state, product inventory and expiry, field weather, buffer, REI and PHI, operator certification.
- **Name the trigger**: uncalibrated boom, unclean changeover, incompatible tank mix, spraying in wind or inside REI, expired product, boom or pump failure.
- **Feel the first effect**: overapply or underapply, a residue stamp, a drift complaint, a worker-entry warning - on the sprayer card and the field card.
- **Watch it compound**: efficacy loss, resistance from repeated same-mode passes, contamination carried into the next field, wear, fuel and storage spoilage.
- **See the spread**: residue to the next crop, drift to the neighbour and pollinators, rinsate to water, a contaminated load to the grain buyer.
- **Find it after the year boundary**: residue, contamination, resistance, carryover, REI and PHI, spill liability.
- **Act on the first warning**: a label refusal, a hygiene alert, a wind warning - each with cause, ids, deadline and the enabling action.
- **Recover at a real cost**: recalibrate, clean the tank and boom, legally dispose of rinsate, repair, mitigate, or dispose - once, bounded, with the history kept.
- **Face the buyer**: contaminated grain is refused or discounted at every outlet; a contaminated sprayer sells low.
- **Reconcile**: product removal, cash, waste fees, repair and NAV settle exactly once.

## Where it appears

- **Guided Farm:** the Equipment desk sprayer tiles, the spray planner (field, product, rate, carrier, tank mix), the label-check card, the weather and drift gauge, the sprayer hygiene desk (register, cleanout, rinsate, pollinator notice), the product store, and the field residue card.
- **Manual:** the spraying and hygiene tool groups - sprayer picker, product picker, field picker, calibration and cleanout forms.
- **AI cockpit:** the job view with the application call, label/REI checks, hygiene state used and any rejected call with its code.

## Core loop

1. **Notice** the spray card: target pest or weed stage, product options, wind and rain outlook, REI window, tank residue state.
2. **Choose** the product, rate and field - and whether to clean the tank first.
3. **Confirm** in the planner with treated acres, product litres, carrier water, expected efficacy, wind/drift estimate, buffer distance, and the REI/PHI dates.
4. **See** the pass settle: the field stamp updates, the product store drops, the neighbour exposure estimate or complaint appears, and the residue record is written.
5. **Follow up**: check the field in a few days, clean the machine before the next product, and reconcile the product and waste ledger.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Configure sprayer | Machine > Configure | Tractor, sprayer, nozzle setup | Rejects an incompatible pairing or stamps a priced one |
| Calibrate | Care wizard > Calibrate | Sprayer, `tyres` | Reduces rate error and fuel uplift |
| Register sprayer | Hygiene desk | Sprayer | Opens per-machine hygiene tracking |
| Spray | Spray planner | Field, product, rate, carrier | Applies product, updates field and residue, posts cost |
| Clean out | Hygiene desk > Clean | Sprayer, water | Clears contamination for the next product at a cost |
| Dispose rinsate | Hygiene desk | Litres, method | Posts waste duty; keeps the record |
| Notify pollinators | Hygiene desk | Field, window | Adds the notice and lowers complaint risk |
| Inventory pesticide | Product store | Lot, quantity | Tracks expiry and storage efficacy |
| Repair boom / pump | Repair shop | Component | Restores bounded condition, posts downtime |
| Winterise / lay up | Shed | Sprayer | Drains the tank; avoids freeze damage |
| Choose product | Spray planner | Field picker, product picker filtered by crop and stage and showing expiry | Disables an illegal or expired product with the crop, stage or date reason; shows the label rate range |
| Set rate and carrier | Spray planner | Rate in L/ha bounded to the label, carrier in L defaulted from the tank, acres | Shows product needed against the store and the tank-mix compatibility verdict |

## Screens and panels

- **Sprayer tile:** condition, hours, calibration chip, registered hygiene chip, tank residue summary ("last product: X"), freeze-risk chip in winter.
- **Spray planner:** field summary (growth stage, pest pressure), product picker with legal labels and expiry, rate input with the label rate, tank-mix compatibility check, and a weather strip with wind, temperature, rain forecast and inversion risk.
- **Label-check card:** a plain verdict - "Legal for this crop and stage" - or the exact violation and the crop or stage that blocks it.
- **Drift gauge:** wind speed against the drift minimum, buffer distance, and the sensitive neighbour / water / pollinator icons within range.
- **REI / PHI strip:** the earliest safe re-entry date and the earliest sale date with a countdown.
- **Hygiene desk:** per-machine residue list, cleanout quote, rinsate litres, disposal fee, pollinator notices.
- **Field residue card:** last products, residue stamps, resistance counters per mode, and the crops that will follow.
- **Empty state:** "No sprayer yet. Buy a pull-type sprayer and a tractor from the Shop; you will need a product and a field."

## Feedback and consequences

- **Before commitment:** treated acres, product and carrier litres, efficacy as a labelled estimate, drift/buffer estimate, REI and PHI dates, and the cost.
- **After commitment:** field stamp, product delta, waste and fee lines, neighbour exposure or complaint, residue record.
- **Warnings:** label violation, tank mix incompatible, wind above the drift minimum, inside REI, product expired, tank residue from another mode, calibration overdue, freeze risk.
- **Never hide:** a residue that survives cleanout, a resistance counter that will reduce the next pass, a complaint liability, or a disposal fee.
- **The deal before you commit:** the planner shows treated acres, product and carrier litres, efficacy as a labelled estimate, drift and buffer, the REI and PHI dates, the cost and the tank residue that will still be there.
- **Receipt in the dialog:** after the pass, the planner shows the field stamped, product before -> after, waste and fee lines, any neighbour exposure and the residue record, with "Spray another field" and "Done".

## Progression and unlocks

- **New player:** pull-type sprayer on the tractor, one product, one field; learn rate, wind and REI.
- **Mid game:** self-propelled sprayer with T3 qualification, changeover and cleanout, tank mixes, resistance.
- **Later:** contaminations across seasons, waste disposal economics, pollinator stewardship, year-boundary carryover.

## Failure and recovery

- "This product is not labelled for this crop at this stage." -> Choose a legal product or wait for the next stage.
- "The tank still carries residue of the previous herbicide. Efficacy on this crop may be reduced." -> Clean out, or accept the labelled risk.
- "Wind is 14 mph. Drift to the neighbour is likely; a complaint may follow." -> Wait for the window.
- "This worker entered during REI. A violation was recorded." -> Wait out the REI; the violation stays.
- "The elevator refused this load: residue detected." -> View the residue record; disposal options are shown.
- "Rinsate cannot be dumped on the field. Legal disposal costs X." -> Pay the duty and keep the record.
- Every refusal keeps the field and sprayer selected and names the next valid action.

## Workers and automation

- The crew panel shows the certified applicator, the PPE state and the shift; an uncertified operator is refused with the reason.
- A custom spraying contractor is a dated booking with the same label and weather gates, shown beside the owned sprayer.
- The plan queue can stage: clean -> spray field A -> clean -> spray field B -> notify pollinators.

## Accessibility and comfort

- Keyboard path: spray card -> planner -> product -> field -> confirm.
- Label, REI, PHI and drift are icon plus text; the drift gauge has a numeric readout, not just a colour.
- Rates in L/ha, product in L, carrier in L, wind in mph with a metric toggle.
- Reduced motion: the drift plume does not animate; the distance and deposition factor are shown as numbers.
- REI, PHI, buffer, tank mix and resistance have plain-language tooltips.
- At 360 px the drift gauge becomes a numeric row with the neighbour icons listed, and the planner stacks one gate per row; no horizontal scroll.
- Product and field pickers and Confirm spray are at least 44 px, and axe reports no serious or critical violations on the planner and the cleanout dialog.

## Player mental model and learnability

- **Prerequisites:** products have rules (label, rate, REI, PHI), weather affects where the spray goes, and a tank carries what it last held.
- **Likely misconception:** "if it is the right product, the pass is fine." The label-check card and hygiene chip must show that legality and cleanliness are separate gates from the product choice.
- **First success:** a legal, low-wind application that visibly reduces the field's pest or weed pressure.
- **Teaching order:** rate and wind -> label and REI -> calibration -> changeover and cleanout -> resistance -> drift complaints -> rinsate disposal.
- **Safe practice:** practice mode; the planner previews every gate; cleaning and disposal are reversible in simulation before any real cost is learned.

## Usability risks

- **A student sprays legally but with the wrong rate** - prevention: the rate input shows the label range and the expected efficacy; recovery: the field card shows the applied rate against the label.
- **Contamination is assumed cleared because the sprayer was cleaned once** - prevention: residue is per machine and the hygiene desk shows what remains; recovery: a second cleanout with its own cost.
- **A drift complaint arrives with no visible cause** - prevention: the gauge shows wind, buffer and neighbours before dispatch; recovery: the complaint card names the field, date and product.
- **Product costs are trusted without a ledger check** - prevention: the planner's product and carrier lines reconcile to the store and the journal after commit; recovery: open the receipt.
- **An expired product stays selectable** - prevention: the product row shows expiry and is disabled past it with the date; recovery: the store lists the expired lot and its disposal.
- **A cleanout is read as clearing every machine** - prevention: the hygiene desk is per machine and says so in its heading; recovery: the other sprayer's residue list stays visible.

## Emotional experience and pacing

- **Before:** responsibility and attention - the label, the wind, the neighbour.
- **During:** steady care; the small satisfaction of a compatible mix and a clean tank.
- **After:** quiet relief when the field responds, or a sober moment when a complaint or a residue appears.
- **Peak and ending:** the peak is a clean, legal pass in a narrow window; the ending is the year-boundary residue record. Remove guilt without removing accountability: explain the chain plainly.

## Juice and feedback moments

- **Application pass settles** (level 2): the field strip tints and the product counter drains to the settled litres; reduced motion: final strip and number; sound: a soft pump hum, opt-in.
- **Cleanout completes** (level 3): the residue list clears line by line and a fresh-tank stamp appears; reduced motion: final list; sound: a rinse whoosh, opt-in.
- **Drift complaint** (level 2): a calm amber card with the neighbour, the distance and the product; reduced motion: static card; sound: one low note, opt-in.
- **Residue refused at the buyer** (level 3): the ticket shows the load, the detected residue and the refusal; reduced motion: final ticket; sound: none, or a quiet pen scratch.

## Open questions

- How much of the residue chain should be visible versus discovered at the buyer?
- Should resistance be shown per field, per mode, or as a single regional pressure?
- How harsh should a worker REI violation be for a student audience?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The label, REI and PHI gates are shown in plain language before dispatch, and a violation names the crop, stage and product.
- [ ] Contamination is tracked per sprayer and per field, and cleaning one does not clear another.
- [ ] Drift, buffer and neighbour exposure are visible before the pass and the complaint persists after it.
- [ ] Rinsate disposal posts a waste fee once and keeps the record.
- [ ] Contaminated output is refused or discounted consistently at every outlet.
- [ ] Product and field are pickers; an illegal or expired product is disabled with the crop, stage or date reason visible.
- [ ] Rate is bounded to the label range and defaults inside it, carrier defaults from the tank, and the planner shows product needed against the store.
- [ ] The planner shows efficacy, drift, REI/PHI and cost before confirm, and the receipt repeats them with the settled product delta.
- [ ] The planner and cleanout dialog fit 360 px without horizontal overflow; axe reports no serious or critical violations.
- [ ] Cleaning one sprayer leaves another sprayer's residue visible.

## Core dependencies (out of scope)

- Label legality, efficacy, drift deposition, resistance and contamination factors are engine models; the UI displays them.
- REI/PHI clocks, waste duty and buyer residue gates are engine settlement.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
