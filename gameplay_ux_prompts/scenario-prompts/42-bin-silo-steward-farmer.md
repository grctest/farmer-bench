# Bin-and-silo steward farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/42-bin-silo-steward-farmer.md`. Focus: the Guided Farm experience of keeping stored grain sound from the first load to the final sale.

## Player fantasy

You are the guardian of the grain after the field is done. The combine is quiet, but the crop is not safe: it breathes, heats, and loses value while you sleep. You want to feel the bin as a living thing you check, air and trust - and to sell only what is still good.

## Goals

- **Know every lot**: moisture, temperature risk, days held, grade and value in one place.
- **Prep before fill**: clean and bait a bin, and see the prep multiplier and cost before it posts.
- **Move grain safely**: store, transfer, and never mix wet with dry without a warning.
- **Aerate to equilibrium**: run fans toward a target moisture and watch the value change honestly.
- **Watch wet-holding clocks**: a wet lot has a countdown; act before the clock runs out.
- **Fix what fails**: inspect and repair a failed bin or silo without paying twice.
- **Sell at the right time**: read grade and dockage on the ticket and compare outlets.

## Where it appears

- **Guided Farm:** a Storage desk with a bin strip; a lot passport per bin; an Aerate panel; a Prep drawer; a Safety card (heating, mycotoxin, failed asset); a Delivery wizard; suggestion cards ("Bin 2 has been wet for 5 days"); journal and inbox.
- **Manual:** the storage, logistics, infrastructure and observability tool groups - storage status, bin safety, prep, move, aerate, store grain, sell, schedule delivery - with bin and lot pickers.
- **AI cockpit:** a storage view of calls and deltas - moisture, wet-holding days, heating risk, prep state, shrink postings, rejected calls with codes.

## Core loop

1. **Notice** the bin strip: each bin with its lot, moisture, days held, risk badge and the next enabling action.
2. **Choose** prep, move, aerate, inspect, repair or sell.
3. **Confirm** after a preview: fan hours and cost, expected moisture change, value before and after, or the sale net.
4. **See** the result: the lot passport updates, the journal posts, and the value line settles.
5. **Plan** the next check - another fan run, a delivery booking, a repair - on the plan queue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read storage status | Storage desk > Bin strip | - | Lot moisture, days held, risk, capacity, prep state, failed flags |
| Prep a bin | Bin > Prep | Bin, bait toggle | Posts owner hours and cash, sets prep freshness and the spoilage multiplier |
| Store grain | Bin > Fill or Delivery > Unload | Lot, bin | Moves grain within capacity; refuses moisture spread |
| Move a lot | Bin > Move | Source, destination | Transfers the lot with capacity and handling checks |
| Aerate | Bin > Aerate | Bin, fan hours | Runs the fan toward equilibrium; posts energy cost and value change |
| Inspect asset | Infrastructure > Bin | Bin | Reveals failed or worn state |
| Repair asset | Infrastructure > Repair | Bin | Posts the repair quote once and restores function |
| Sell a lot | Bin > Sell / Delivery wizard | Lot, outlet, quantity | Itemized ticket: base, grade, moisture, dockage, fees, net |

- Bin, lot, outlet and infrastructure asset are pickers with context (bin with fill and moisture, lot with quantity, outlet with its moisture limit), never typed ids; a lot above an outlet's limit is grouped under "Not accepted" with the limit written out.
- Fan hours is a bounded stepper (1 to the engine maximum, default from the current moisture gap) with an hour unit and the estimated cost under it; sale quantity is bounded by the lot; the bait toggle states what it costs before it is flipped.

## Screens and panels

- **Bin strip:** a row of bin tiles - name, fill bar, lot moisture, days held, risk badge (ok, watch, heating, failed), and a mini grade tag; clicking opens the passport.
- **Lot passport:** quantity, moisture, grade, days held, value, handling history, and the risk explanation in one sentence.
- **Aerate panel:** current and target moisture, fan hours needed (estimate), cost, expected value change, and a "this is an estimate until the night settles" note.
- **Prep drawer:** empty-bin check, bait toggle, owner hours, cost, and the prep quality that will apply.
- **Safety card:** heating, mycotoxin suspicion, failed asset - each with the cause and the enabling action; never a bare red badge.
- **Delivery wizard:** outlet comparison with base price, estimated discounts, freight and net - every line marked estimate or settled.
- **Empty state:** "No grain in storage yet. Store a harvested lot to start the bin strip."

## Feedback and consequences

- **Before commitment:** fan hours and energy cost, expected moisture drop, prep cost and multiplier, repair quote, sale net by outlet.
- **After commitment:** the passport updates, a journal line ("Aerated Bin 2 for 6 hours: moisture 15.8% -> 15.1%; value +$180; energy $42"), and the ledger line.
- **Warnings:** a wet lot's clock crossing a band, heating risk rising, a failed bin, mixing lots with different moisture, capacity nearly full.
- **Estimate versus settled:** aeration targets are estimates; the night shrink and grade results are settled and shown after the tick.
- **Never hidden:** the reason a lot lost grade, or why a sale was refused (moisture above the outlet limit, inspection defect).
- **In-dialog receipt:** aeration, prep, repair or sale ends on a receipt stage inside the dialog - the settled moisture after the night, the value line, the energy or repair cost posted, or the itemized delivery ticket - with "Do another bin" rather than closing into a toast.
- **Deal visible before commitment:** the aerate panel shows fan hours, energy cost, expected moisture drop and expected value change, marked estimate until the night settles; the delivery wizard shows each outlet's net, every line marked estimate or settled, before the delivery is confirmed.

## Progression and unlocks

- **New player:** one bin, one lot, aerate once and watch the value change.
- **Mid game:** prep, multiple bins, moves, and the wet-holding clock.
- **Later:** failed assets and repairs, elevator deliveries, multi-lot sales, and a full storage season.
- **Unlock rule:** the aerate panel opens with the first stored lot; the safety card appears only once a real risk exists.

## Failure and recovery

- "This bin is not empty. Prep needs an empty bin - move the lot first." -> the move action is one tap away.
- "Moisture spread too large to mix into Bin 4. Dry or aerate first." -> show the two moisture values side by side.
- "Bin 6 has failed. Grain is spoiling faster until it is repaired." -> repair quote and the spoilage multiplier in words.
- "This lot is above the elevator moisture limit. Dry or aerate before delivery." -> point to the aerate panel.
- Every rejection stays in the journal with the reason and the next valid action; inputs are kept.

## Workers and automation

- Bin checks, aeration and hauling are work orders with named crew and hours; the storage desk shows who is assigned.
- The fan controller automation, when owned, shows condition, last run and target moisture - and always has a manual run.
- The plan queue can stage "aerate -> inspect -> deliver".

## Accessibility and comfort

- Full keyboard path: map -> Storage desk -> bin tile -> passport -> action -> dialog -> confirm; focus is trapped and restored.
- No colour-only risk: each badge has a word and an icon (thermometer, drop, wrench).
- Units everywhere: %, bu, $/bu, days, kWh - tabular figures.
- The bin strip can switch to a table with the same fields for screen readers.
- Reduced motion stops the fill-bar animation; the settled numbers appear at once.
- 8th-grade copy; "aerate", "equilibrium moisture", "dockage" and "mycotoxin" are explained on first use.
- Keyboard path is complete: map -> Storage desk -> bin tile -> passport -> action -> dialog -> confirm, with the bin strip navigable by arrows, focus trapped in dialogs and returned to the bin tile on close.
- At 360 px the bin strip goes one tile per row, the passport and aerate panel stack, and no horizontal overflow appears; bin tiles and dialog buttons are 44px targets; axe is clean (no serious/critical) on the passport and aerate dialog; each risk badge's accessible name matches its visible word, and the moisture dial has a text value.

## Player mental model and learnability

- **Prerequisites:** grain can spoil; moisture and heat drive spoilage; air movement dries and cools; selling depends on quality.
- **Likely misconception:** grain in a bin is finished. The passport must show that storage is active work - moisture changes, clocks advance, grade can fall.
- **First success:** aerating one lot and seeing the moisture and value settle in the right direction.
- **Teaching order:** read the passport, aerate, prep, move, watch a clock, repair, sell.
- **Safe practice:** practice mode with a single safe bin; aeration is reversible, and a delivery can be previewed and cancelled before confirming.

## Usability risks

- **The aeration estimate is read as a promise** - prevention: the target is labelled an estimate and the night result is shown separately; recovery: the passport history lists estimate versus settled.
- **A wet lot's clock is ignored until grade falls** - prevention: the days-held counter and band names are on the tile, not hidden in the passport; recovery: the safety card names the lot and the enabling action.
- **A failed bin is repaired twice** - prevention: the repair action is idempotent and the quote is shown against the asset state; recovery: the journal links the single repair receipt.
- **The bin value is trusted while the sale ticket disagrees** - prevention: the passport value is labelled "holding value" and the ticket is the settlement; recovery: the delivery wizard reconciles the two lines.
- **A wet-holding clock that is not published reads as safe** - prevention: an unavailable clock says "not published" and the risk badge stays at watch, never ok; recovery: the safety card names the lot and the aerate action.
- **A failed bin's repair is disabled with no reason** - prevention: the repair button states why it cannot run ("needs $X; you have $Y") instead of greying silently; recovery: the quote stays visible and the journal links the single receipt.
- **Aeration cost is read as final before the night** - prevention: the energy cost is marked estimate and the settled line appears after the tick; recovery: the passport history shows estimate versus settled side by side.

## Emotional experience and pacing

- **Before:** responsibility - the crop is in your hands now.
- **During:** watchful, patient work - checking, airing, waiting for the clock.
- **After:** relief when the bin is stable and the ticket matches expectations; a sting when a lot loses grade.
- **Peak and ending:** the peak is a bin that stays sound through a hot week; the ending is the last lot sold with the storage season recap. Remove the feeling of helplessness: every risk has a visible cause and an action.

## Juice and feedback moments

- **Aeration settles** (level 2): the moisture dial moves to the settled value and the value line updates; reduced motion: final numbers with a brief highlight; sound: a low fan hum that fades, opt-in.
- **Bin prepped** (level 2): the prep chip turns to "ready" and the multiplier note appears; reduced motion: static chip; sound: none.
- **Risk clears** (level 2): the safety card steps from watch to ok with the reason; reduced motion: static card; sound: one soft tone, opt-in.
- **Delivery ticket settles** (level 3): base, discounts and net count down line by line; reduced motion: final ticket; sound: none.

## Open questions

- Should the wet-holding clock be a hard countdown or a risk gradient - and does a countdown make storage feel like a timer game?
- Is the bin strip the right place for grade, or should grade live only on the passport?
- How much of the drying-versus-aerating choice belongs to this persona before it becomes the dryer's job?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every bin shows moisture, days held and a named risk state, not just a colour.
- [ ] Aeration shows cost and expected change as an estimate before running, and the settled result after the night.
- [ ] Prep requires an empty bin and shows its cost and effect before posting.
- [ ] A failed bin shows the spoilage consequence and one repair quote.
- [ ] The delivery ticket itemizes grade, moisture, dockage and fees with estimate/settled markers.
- [ ] No raw tool name, engine id or JSON appears on the bin strip, passport or ticket; bins, lots and outlets are named as the player knows them.
- [ ] Fan hours, sale quantity and bait are bounded, unit-labelled and defaulted; an over-capacity or over-limit value explains itself at the field.
- [ ] Moisture, days held, risk state and outlet limits sit beside the choice, and holding value is visually distinct from the settled ticket.
- [ ] An action ends in an in-dialog receipt, and a test names it: aerating a lot moves the estimate, and the night posts a separate settled moisture and value line.

## Core dependencies (out of scope)

- Grain shrink, heating and spoilage math is engine authority; the UI displays it.
- Prep multipliers, aeration equilibrium, wet-holding clocks and failed-asset factors are engine models.
- Elevator grading, dockage and settlement are engine truth; the UI never recomputes them.
- Bin capacity and infrastructure condition are engine state.
