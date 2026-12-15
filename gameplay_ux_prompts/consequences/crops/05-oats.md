# Consequence audit: oats - gameplay UX prompt

> Adapted from `prompts/consequences/crops/05-oats.md`. Focus: the Guided Farm experience of a cool-season small grain whose 32 lb/bu test weight, bushel-based seed bill, nurse-crop role and mould-prone storage all have to be felt honestly.

## Player fantasy

Oats are the modest crop that surprises you: a light, cool-season grain you can undersow as a nurse crop, bale for straw and still combine in July. You want to feel the bushel math in your hand - 2.5 bushels of seed going out, a low 32 lb test weight coming back - and you want a damp bin to smell like trouble before the price falls. No magic bushels from a terminated nurse crop, no grain-grade price for mould.

## Goals

- **Baseline:** show field id, stand stage/GDD on the 4.4 °C base, seed debited in bushels, soil moisture and compaction, weed seedbank, N sufficiency, nurse-crop choice and opening NAV.
- **Trigger:** name the omission - a frozen or late seedbed, early frost at boot, drought at boot, a wet July harvest, a nurse crop left with no harvest, or a damp bin with poor airflow.
- **Immediate damage:** show the first persisted change: stand loss or frost kill, infection pressure, compaction, or grain and straw lots on the 32 lb/bu basis.
- **Delayed degradation:** let stand and Ky yield loss, shatter and sprout, mould and mycotoxin grade loss, shrink and night spoilage accumulate under visible bounds.
- **Spread:** show pressure reaching neighbouring fields, the companion nurse crop, the following rotation crop, shared machines, bins and feed buyers.
- **Persistence:** prove that a failed stand, seedbank, pathogen pressure, lot condition and debts survive the year boundary.
- **Observation:** surface a frozen seedbed, frost or boot risk, drought, wet-harvest forecast or mouldy bin with the resolving action.
- **Recovery:** price replant, spray, drying and aeration once, with residual damage kept and correct bushel accounting.
- **Refusal and valuation:** trace the lot through spot, feed, contract, donation and straw - a low-test-weight lot must not earn milling price.
- **Settlement:** reconcile seed bushels, N, fuel, drying, grain and straw inventory, cash and NAV exactly once.

## Where it appears

- **Guided Farm:** the Crops desk oats field page (stage, boot, moisture, N), the seed tile that shows 2.5 bu/ac against the 32 lb/bu basis, the nurse-crop card with the companion and its termination option, the harvest-and-straw card, and the high-airflow bin page.
- **Manual:** the planting, spraying, harvest and grain-handling tool groups with field and bin pickers - brief.
- **AI cockpit:** the field job view with calls, deltas and rejected codes - brief.

## Core loop

1. **Notice** the oats card: stage near boot, seed bushels spent, companion crop, and the 32 lb/bu basis.
2. **Choose** to plant, terminate the nurse crop, harvest, bale, dry or sell.
3. **Confirm** after a preview that shows the bushel math and the companion outcome.
4. **See** the grain and straw lots, the drying cost and the journal update.
5. **Review** the feed-grade price against the milling dream, then plan the next small grain.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Plant | Field > Plant | Seed, acres, date | Debits 2.5 bu/ac of seed; sets stand near 0.85 |
| Choose companion | Field > Plant | Nurse crop | Adds the companion; shares light and water |
| Terminate companion | Field > Companion | Field, date | Ends the nurse crop; no grain or straw is minted |
| Scout / spray | Field > Protect | Field, product | Lowers disease pressure; posts cost |
| Harvest | Field > Harvest | Field, date | Creates grain and straw lots at the oats profile |
| Bale straw | Field > Harvest | Field, bales | Creates a straw lot |
| Dry / aerate | Bin > Grain | Lot, target moisture | Lowers moisture; high airflow protects grade |
| Sell grain | Market > Sell | Lot, outlet | Settles at 400¢/bu with test-weight and mould discounts |

- **Control specifics:** seed is a number bounded by stock (whole bushels, default acres x 2.5 bu/ac) with the 32 lb/bu basis shown beside it; the companion is a picker of eligible nurse crops, each with its light and water cost written out; the bin and lot fields are pickers, never free text.
- **Bounds, units and defaults:** airflow is a stepped control with the bin's current setting as its default; bales to bale is bounded by the swath; every quantity carries its unit (bu, bu/ac, lb/bu, %, ¢/bu) and the basis it is measured on.

## Screens and panels

- **Field header:** stage, GDD to 1,100, stand, moisture, N, weed pressure and the 4.4 °C base labelled.
- **Seed tile:** "Seed: 2.5 bu/ac" with the 32 lb/bu basis shown inline, and the bushels debited on plant and replant.
- **Nurse-crop card:** the companion, its benefit, and a clear "terminate" action that explains what is not harvested.
- **Harvest card:** estimated moisture, shatter risk, the Jul 5-25 window and the straw estimate.
- **Bin page:** moisture, mould risk, airflow setting and days held.
- **Sale gate:** 400¢/bu, test weight, mould grade, feed versus milling outlet.
- **History tab:** every lot including the straw, on one chain.
- **Empty state:** "No oats yet. Plant a cool-season small grain from the Crops desk."

## Feedback and consequences

- **Before commitment:** the planting preview shows seed bushels and cost; the bin entry shows the mould risk at the current airflow.
- **After commitment:** a journal line names the outcome ("Harvest at 15.8% - feed grade") and the lot delta.
- **Warnings:** frozen seedbed, frost at boot, drought, wet harvest forecast, mould risk in the bin, straw too wet.
- **Never hide:** a low test weight, a feed-grade downgrade, a phantom nurse-crop expectation, or a partial recovery.
- **Estimates:** drydown and mould risk are estimates; the settled ticket and bushels are not.
- **Deal before commitment:** the planting dialog shows seed bushels x price, the round cost and cash before → after; the bin dialog shows the mould-risk estimate at the chosen airflow beside the drying cost; the sale dialog shows test weight, grade and the feed-versus-milling price before Confirm.
- **In-dialog receipt:** the harvest dialog keeps a receipt with the grain and straw lots, test weight, moisture, the feed or milling grade and the drying charge, plus "Do another", rather than dropping to a toast.

## Progression and unlocks

- **First season:** plant oats, harvest one grain lot and one straw lot.
- **Second step:** a nurse crop terminated versus harvested, and a wet bin that loses grade.
- **Later:** feed contracts, high-airflow storage management and rotation with other small grains.

## Failure and recovery

- "The seedbed is frozen; emergence failed." -> Replant when the soil clears the 4.4 °C gate.
- "Frost at boot killed the heads." -> Replant or cut for straw; the grain is gone.
- "The nurse crop was terminated; there is no grain to harvest." -> That is expected; no phantom lot exists.
- "Oats at 18% moisture are moulding in the bin." -> Turn up airflow or dry now.
- "The buyer paid feed price: test weight is low." -> Accept, or find a feed outlet.
- Every refusal keeps the lot selected and names the next valid outlet.

## Workers and automation

- Planting, baling and hauling are work orders with crew and machine queues.
- The plan queue can stage plant -> terminate companion -> harvest -> bale -> dry.
- A skipped aeration duty appears as a missed task with the bin it affected.

## Accessibility and comfort

- Keyboard path: Crops desk -> oats field -> action -> confirm.
- Test weight, mould grade and companion status are icon plus text, never colour alone.
- Numbers in bu/ac, bu of seed, lb/bu, %, ¢/bu and dollars, tabular; seed and yield always name their basis.
- Reduced motion freezes the boot-to-head animation; sound is opt-in.
- Plain copy for test weight, nurse crop, boot and mould grade, with first-use tooltips.
- **Mobile and a11y gates:** the field page, nurse-crop card and bin page hold at 360 px with no horizontal scroll; the airflow stepper and bale controls are 44 px targets; axe reports no serious or critical violations with the bin dialog open; the 32 lb/bu basis is in the visible label and the accessible name, not only a tooltip.

## Player mental model and learnability

- **Prerequisites:** oats are a cool-season crop; test weight affects price; seed is bought in bushels.
- **Likely misconception:** "a nurse crop will also give me a grain harvest." The card must say plainly that termination yields no grain or straw.
- **First success:** harvesting a clean grain lot and a dry straw lot in the same pass.
- **Teaching order:** seed bushels -> companion choice -> boot and frost -> harvest moisture -> high-airflow storage -> feed versus milling price.
- **Safe practice:** Practice mode where the nurse crop can be terminated or harvested and both outcomes are shown.

## Usability risks

- **Seed is shown per acre but charged in bushels** - prevention: the seed tile shows both, with the 32 lb/bu basis; recovery: the ledger line itemises the bushels.
- **Low test weight is mistaken for low yield** - prevention: the ticket separates bushels from test weight; recovery: the grade explanation shows the price effect.
- **A nurse crop is expected to produce grain** - prevention: the termination preview says "no grain, no straw"; recovery: the history explains the companion outcome.
- **Mouldy grain looks sellable** - prevention: the bin page shows mould risk and the feed-grade gate; recovery: dry and re-test, or route to feed.
- **A disabled "Harvest companion" option gives no reason** - prevention: it stays visible with "terminated - nothing left to harvest"; recovery: the card explains the companion outcome in the history.
- **The mould-risk estimate is read as a settled grade** - prevention: the bin card labels it an estimate and shows the moisture it was derived from; recovery: the sale ticket shows the actual grade and discount.

## Emotional experience and pacing

- **Before:** low stakes - a small grain, a short season.
- **During:** a quiet rhythm of boot watch, harvest and straw.
- **After:** either a pleasant feed-grade surprise or the mild regret of a mouldy bin.
- **Peak and ending:** the peak is the first straw bale landing; the ending is the bin check in August. Remove contempt for the "humble" crop.

## Juice and feedback moments

- **Seed bushels debit** (level 1): the seed tile drops by 2.5 bu/ac with a small counter; reduced motion: final number; sound: none.
- **Straw bale drops** (level 2): each bale lands with a soft thud and the straw lot grows; reduced motion: static count; sound: a dry thump, opt-in.
- **Mould warning** (level 2): an amber bin card with the airflow action; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- Should the nurse crop be its own field entity or a modifier on the oats field?
- How much test-weight detail does a student need to trust the price?
- Is the straw channel best taught alongside oats or in a separate byproduct lesson?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Seed is shown and charged in bushels at the 32 lb/bu basis on plant and replant.
- [ ] A terminated nurse crop mints no grain or straw.
- [ ] Test weight and mould grade are visible before the sale.
- [ ] High-airflow storage shows its effect on grade over time.
- [ ] Grain and straw settle once each.
- [ ] Seed is bounded to available bushels, defaults to acres x 2.5 bu/ac and shows the 32 lb/bu basis beside the field.
- [ ] Companion choices are a picker; an ineligible companion is disabled with its reason in text.
- [ ] The harvest dialog ends in a receipt with grain and straw lines and does not vanish into a toast.
- [ ] The bin dialog shows airflow's effect on the mould-risk estimate before drying is confirmed.
- [ ] At 360 px the nurse-crop card and bin page do not overflow horizontally and axe is serious/critical clean.

## Core dependencies (out of scope)

- The 32 lb/bu basis, seed-bushel population and grain-handling profile are catalog truth.
- Stand, stress, shatter and mycotoxin models are engine calibration.
- Settlement and straw byproduct accounting are engine settlement; the UI reconciles the tickets.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
