# Consequence audit: barley - gameplay UX prompt

> Adapted from `prompts/consequences/crops/11-barley.md`. Focus: the Guided Farm experience of growing for a malting premium that can vanish with one extra nitrogen pass, a wet heading week, or a hot bin - and of the feed downgrade that follows.

## Player fantasy

Malting barley is a premium with a trapdoor: the buyer wants protein inside a narrow band, germination alive and DON absent, and one careless nitrogen pass or one damp week can turn a malting lot into feed. You want to feel that tightrope - the protein meter creeping toward the limit, the Fusarium risk at heading, the germination count falling in storage - and you want the downgrade to be honest and legible, not a surprise at the scale house.

## Goals

- **Baseline:** show the barley field id, stand stage/GDD, nitrogen applied, preceding cereal, malting contract, harvest and drying work orders, bins and opening NAV.
- **Trigger:** name the reachable omission - late planting, nitrogen overshoot, a skipped fungicide, shatter or lodging, wet harvest, a hot bin or a buyer rejection - and the public action that reaches it.
- **Immediate damage:** show the first persisted stand, protein, disease-pressure, moisture, inventory, work-order or liability change.
- **Delayed degradation:** let heat and pod loss, protein drift outside the malting band, germination drop, shrink, DON and sample risk and grade dock accumulate with bounds and integer bushels.
- **Spread:** show Fusarium from a preceding cereal, wet lots damaging shared bins, and rejected malting lots reaching feed buyers and cash.
- **Persistence:** prove what survives the next tick, phase and crop-year boundary: failed stand, rotation pressure, stubble and straw residue, hot-bin state, malting-grade loss and receivables.
- **Observation:** surface heading date, projected protein, Fusarium risk, harvest moisture and bin heat before the premium is irreversibly lost.
- **Recovery:** price re-drying, aeration, reconditioning, re-grading to feed, replant or contract fallback once, with residual damage kept.
- **Refusal and valuation:** trace protein, moisture, germination and DON through every outlet - a feed or DON lot must never be paid at the malting price.
- **Settlement:** reconcile inventory, shrink, drying, freight, cash, receivables, liabilities and NAV exactly once.

## Where it appears

- **Guided Farm:** the Crops desk barley field page (stage, heading, protein, moisture), the N plan card with the protein projection, the heading Fusarium card, the germination card in storage, the malting-versus-feed sale gate, and the straw panel.
- **Manual:** the planting, fertilising, spraying, harvest, drying and storage tool groups with field and bin pickers - brief.
- **AI cockpit:** the field and bin job view with calls, deltas and rejected codes - brief.

## Core loop

1. **Notice** the barley card: heading date, projected protein, disease pressure, moisture and germination.
2. **Choose** to top-dress, spray, harvest, dry, aerate or sell as malting or feed.
3. **Confirm** after a preview that shows the protein effect, the DON risk and the price at each outlet.
4. **See** the lot's protein, germination and grade update in the journal.
5. **Review** the malting decision, then plan the rotation and the straw.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Plant | Field > Plant | Seed, acres, date | Starts the stand; late dates push heading into heat |
| Split N | Field > Inputs | Field, amount, timing | Raises N; too much pushes protein past the band |
| Fungicide | Field > Protect | Field, product, date | Lowers Fusarium pressure at heading |
| Harvest | Field > Harvest | Field, date | Creates grain and straw lots with moisture and grade |
| Dry / aerate | Bin > Grain | Lot, target moisture | Protects germination and lowers DON risk |
| Test protein | Bin > Grain | Lot | Reads the protein band and the malting eligibility |
| Sell malting | Market > Sell | Lot, outlet | Applies protein, moisture, germination and DON gates |
| Regrade to feed | Market > Sell | Lot, outlet | Downgrades the lot at the feed price |

- **Control specifics:** split N is a bounded number (lb/ac, step 1, default the remaining plan, maximum the plan's rate) with the protein projection updating; test protein is a one-click action that states its round cost; lot and outlet are pickers with each outlet's gates shown on disabled rows.
- **Bounds, units and defaults:** drying target moisture is bounded to the malting limit and defaults to the current reading; every field shows its unit (%, bu, bu/ac, ¢/bu) and the protein band it is measured against.

## Screens and panels

- **Field header:** stage, GDD to 1,100 at the 4/28 base, heading date, stand, moisture.
- **Protein meter:** current percentage against the malting band, with the source specification and any plan-stated band shown side by side rather than averaged.
- **N plan card:** applied and planned nitrogen, the projected protein and the risk of overshoot.
- **Heading card:** Fusarium risk, the wet-window warning and the spray action.
- **Germination card:** the count, its decay in storage and the DON risk.
- **Sale gate:** malting versus feed per outlet (`coop_contract`, `spot_elevator`, `feed_mill`), with each gate.
- **Straw panel:** bales, moisture and the buyer quote, plus the mulch/residue note for next season.
- **Empty state:** "No barley yet. Plant from the Crops desk; the malting premium starts with the N plan."

## Feedback and consequences

- **Before commitment:** the N preview shows the protein projection; the harvest preview shows moisture and DON risk; the sale preview shows the malting gate.
- **After commitment:** a journal line names the outcome ("Protein 13.1%: malting declined, feed price applied") and the lot delta.
- **Warnings:** heading in heat, protein near the limit, Fusarium window wet, germination falling, bin heating, DON risk.
- **Never hide:** a feed downgrade, a DON refusal, a germination loss or a partial recovery.
- **Estimates:** projected protein and DON risk are estimates; the settled grade and price are not.
- **Deal before commitment:** the N dialog shows amount x price, the round cost, cash before → after, the protein projection against the band and the malting premium at risk; the sale dialog shows each outlet's price and gate before Confirm.
- **In-dialog receipt:** the N, harvest and sale dialogs keep a receipt - protein reading, moisture, germination, DON, the malting or feed price - with "Do another".

## Progression and unlocks

- **First season:** plant, split N, harvest, dry and sell one malting lot.
- **Second step:** a protein overshoot and a DON year; the feed downgrade.
- **Later:** contract malting, straw sales and the rotation memory from a preceding cereal.

## Failure and recovery

- "Protein is 13.1%; malting declined." -> Sell as feed; no relabel to malting is allowed.
- "DON risk is high after a wet heading week." -> Test, dry and route to feed if refused.
- "The bin lost germination." -> The malting premium is gone; sell as feed.
- "Heading was pushed into July heat." -> Accept the lower yield or irrigate if possible.
- "The buyer refused: moisture above the limit." -> Dry and retry, or take the discount.
- "The straw buyer refused: bales too wet." -> Dry them or accept the lower price.

## Workers and automation

- Planting, spraying and harvest are work orders with crew and machine queues.
- Drying and aeration are duties with a batch plan; a missed aeration shows as a task tied to the bin.
- The plan queue can stage split N -> spray -> harvest -> dry -> test -> sell and shows where it stopped.

## Accessibility and comfort

- Keyboard path: Crops desk -> barley field -> action -> confirm.
- Protein, DON, germination and malting status are icon plus text, never colour alone.
- Numbers in %, bu/ac, bu and ¢/bu, tabular; protein always shows its band and its source.
- Reduced motion freezes the heading and gauge animations; sound is opt-in.
- Plain copy for protein, germination, DON and malting grade, with first-use tooltips.
- **Mobile and a11y gates:** the field page, protein meter and sale gate fit 360 px without horizontal overflow; the N input and steppers are 44 px targets; axe reports no serious or critical violations in the sale dialog; the meter's accessible name reads "Protein 12.4 percent, malting band 12 to 13" in words, not colour.

## Player mental model and learnability

- **Prerequisites:** malting barley needs protein in a band, live germination and low DON; nitrogen raises protein.
- **Likely misconception:** "more nitrogen means more money." The N card must show protein rising and the malting premium falling at the top of the band.
- **First success:** a protein reading inside the band at the malting buyer.
- **Teaching order:** plant window -> N and protein -> heading disease -> harvest moisture -> germination in storage -> malting versus feed.
- **Safe practice:** Practice mode with two N rates side by side and a feed outlet that always accepts the downgrade.

## Usability risks

- **The protein band is ambiguous** - prevention: the UI shows the source specification and any plan-stated band side by side, with a note that they differ; recovery: the buyer's actual decision is shown with its threshold.
- **An N overshoot is invisible until sale** - prevention: the protein projection updates as N is applied; recovery: the feed price and the loss are itemised.
- **DON is mistrusted** - prevention: the ticket names the test and the threshold; recovery: the history shows the wet heading window.
- **Germination loss is discovered late** - prevention: the storage card shows the count decaying; recovery: the feed route and the premium loss are explicit.
- **A malting outlet is disabled with no visible reason** - prevention: the row reads "malting - protein above band" or "germination below 90%"; recovery: the feed outlet stays enabled at its price.
- **The protein projection is read as a lab result** - prevention: the N card labels it an estimate until the lot is tested; recovery: the test action replaces it with the measured value.

## Emotional experience and pacing

- **Before:** ambition - this is the premium small grain.
- **During:** tension at heading and nitrogen, then a careful harvest and storage watch.
- **After:** pride at a malting ticket, or the honest sting of a feed downgrade.
- **Peak and ending:** the peak is the protein reading landing inside the band; the ending is the buyer's grade decision. Remove arrogance, keep the craft.

## Juice and feedback moments

- **Protein settles** (level 2): the meter eases to the reading with the band shaded; reduced motion: final reading; sound: none.
- **Malting accepted** (level 3): the buyer's stamp lands and the premium line appears; reduced motion: final stamp; sound: one warm chime, opt-in.
- **Feed downgrade** (level 2): the ticket reprints at the feed price with a thud, not fanfare; reduced motion: final ticket; sound: one dull tone, opt-in.

## Open questions

- Which protein band should the game treat as canonical when the source and the plan disagree?
- Is the malting premium best taught by the N plan or by the first downgrade?
- Should straw be a separate contract or folded into the malting ticket?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The protein meter shows the malting band and flags a disagreement between source and plan bands.
- [ ] Excess nitrogen visibly raises protein and lowers malting eligibility.
- [ ] DON and germination gates apply at every outlet.
- [ ] A feed lot can never be paid at the malting price.
- [ ] The wet-bin and straw outcomes settle once each.
- [ ] Split N is bounded to the plan's rate, labelled lb/ac and defaulted to the remaining plan.
- [ ] The malting outlet is disabled with the failing gate in text, and feed remains selectable.
- [ ] The protein projection is labelled an estimate and replaced by the measured reading after the test.
- [ ] The sale receipt shows protein, moisture, germination and DON on one screen.
- [ ] The sale gate is 360 px overflow-free and axe serious/critical clean.

## Core dependencies (out of scope)

- Protein-from-nitrogen, germination decay and DON models are engine calibration.
- Malting grade gates, test-weight bands and discounts are catalog and engine truth.
- Settlement and straw byproduct accounting are engine settlement; the UI reconciles the tickets.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
