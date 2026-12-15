# Silo-heating warm-wet-grain farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/66-silo-heating-warm-wet-grain-farmer.md`. Focus: the Guided Farm experience of warm wet grain self-heating in a bin and losing bushels night after night.

## Player fantasy

Harvest ran late, the grain went in damp, and the warm nights did the rest. You want to feel the slow creep of trouble inside a sealed steel bin - a temperature that will not come down, a moisture number that will not fall, and a bushel count that shrinks while you sleep - and the clean relief of aeration that finally clears the heating flag. The fantasy is outsmarting an invisible process with preparation and a fan, not watching a health bar.

## Goals

- **Make the invisible visible:** lot moisture, grain temperature, ambient conditions, wet-holding hours and the heating flag on one card, with the threshold shown and whether it is the grain or the oilseed threshold.
- **Price the night:** the nightly bushel loss is posted as a number with the reason, never as a vague spoilage notice.
- **Make mitigation meaningful:** aeration or drying visibly changes the persisted conditions and clears the flag when it should.
- **Teach the oilseed difference:** oilseeds heat at a lower moisture threshold, and the card says so instead of letting the player learn it the hard way.
- **Reward the preventive routine:** checking bins after warm humid days and running the fan before the flag appears.

## Where it appears

- **Guided Farm:** the Bin card on the Crop desk, the Night alert in the inbox ("Bin 2 heated overnight: 3.4 bu lost"), the Aeration card, the Dryer batch card, and a season summary line for heating losses.
- **Manual:** the storage and drying tool forms with bin, lot and fan inputs, and the aeration metadata (target, air temperature, humidity) visible in the lot detail.
- **AI cockpit:** the job view lists the Night pass's heating checks, the lots affected, the loss posted, the aeration calls and the flag state after each.

## Core loop

1. **Notice** the Bin card after a warm, humid stretch: moisture above safe storage, temperature holding high, wet hours climbing, the heating flag at Watch.
2. **Choose** to run aeration now, book drying, or move the lot to a better bin.
3. **Confirm** with the preview: target equilibrium moisture, fan hours, air conditions, cost, and the projected flag state - labelled as a projection.
4. **See** the Night result: the flag cleared or the loss posted, with bushels and the reason itemised.
5. **Plan** the next check or the sale of a lot that is finally stable.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read a bin | Crop desk > Bin card | Bin or lot picker | Moisture %, temp °C, ambient temp and RH, wet hours, heating flag, threshold in force, stored bu |
| Run aeration | Bin card > Aeration | Fan hours, target | Equilibrium target, air temp and humidity, fan cost, projected flag state, then settled values |
| Book drying | Bin card > Drying | Lot, batch size | Capacity, fuel, hours, moisture in/out, and the queued batch |
| Move the lot | Bin card > Transfer | Source, destination, bu | Co-storage and capacity checks; the wet clock continues and both bins update |
| Sell a lot | Bin card > Sell | Lot, buyer | Moisture dockage, grade, price and cash |
| Review loss | Season summary | - | Heating bushels lost by bin and night, and the aeration actually run |

- **Control specificity:** the Aeration dialog is a bin picker (bin name, crop, moisture, flag) plus fan-hours number input with a stepper and a target select (equilibrium / fixed moisture); the Drying dialog is a batch-size number input bounded by the dryer's capacity and the lot's stored bushels.
- **Bounds, units, defaults:** fan hours default to the hours needed to reach tonight's equilibrium (derived, shown as an estimate), bounded 1 to 24 with the step in hours; moisture in %, temperature in °C, bushels in bu, all with unit chips and clamping on blur.
- **Picker over id:** bins are listed by name, crop and flag word, and lots by crop and bushels - a bin id appears only in a hover title when two bins share a name.

## Screens and panels

- **Bin card:** a moisture band with the safe-storage line, the grain temperature, ambient temperature and humidity chips, a wet-hours counter, the heating flag (Clear, Watch, Heating) and the threshold in force in words - "Grain threshold (13.5% moisture)" or "Oilseed threshold (lower - 11%)".
- **Night alert:** one line per bin that lost grain, with the bushels, the moisture, the temperature and the flag that triggered it, and a link to the bin.
- **Aeration card:** current air temperature and humidity, the equilibrium moisture the fan can reach tonight, how many hours to get there, the cost, and a plain sentence: "The fan can bring this lot to 13.2% in 6 hours; the heating flag should clear."
- **Dryer batch card:** throughput, batch, fuel, hours, and where the lot goes after.
- **Season summary:** a bar of heating loss by bin beside a bar of aeration cost, which is the honest trade the player is making.
- **Empty state:** "No bins are heating. Warm humid nights after a damp harvest are when this changes."

## Feedback and consequences

- **Before commitment:** the moisture gap to safe storage, the projected flag after the pass, fan hours and cost - all labelled as estimates.
- **After commitment:** settled moisture and temperature, the flag state, and a Night line for any loss with the bushels and the reason.
- **Warnings:** moisture above the threshold in force, wet hours beyond a day's worth, ambient humidity too high for tonight's aeration to help, and the oilseed threshold when an oilseed lot is loaded.
- **Never hide:** that the loss is nightly and compounding, that aeration on a humid night may not help, and that a write-down at sale is separate from the in-bin loss.
- **In-dialog receipt:** the aeration settles on a receipt in the dialog - bin, fan hours run, air temperature and humidity, moisture before -> after, flag before -> after, fan cost - with "Aerate another bin" before Done.
- **The deal is visible before commitment:** the preview shows the equilibrium the fan can reach tonight, the projected flag, the hours and the cost together above Confirm, so a humid-night pass is seen as weak before it is run.

## Progression and unlocks

- **New player:** one bin, aeration, the moisture band and the flag; the first warm night is a guided check.
- **Mid game:** drying batches, multiple bins, oilseed lots and the co-storage view.
- **Later:** the season comparison of aerated versus not, and the storage-pest interaction introduced as a separate card rather than mixed in.

## Failure and recovery

- "Aeration will not help tonight: the air is 91% humidity. Run it when the air dries, or dry the lot."
- "The heating flag did not clear: moisture is still 16.8%. The fan lowered the temperature but not the moisture enough."
- "Bin capacity is full. Move a lot or sell before a new batch." -> The card links to transfer and sell.
- "The dryer is busy until Day 3. Queue this batch or run the fan meanwhile." -> The queue shows the wait.
- Every refusal stays on the bin card and in the journal with the reason and the next valid action.

## Workers and automation

- Aeration and drying are work orders with the fan or dryer, the operator and the hours; the queue shows a batch waiting on the dryer or on power.
- Automation can run the fan when the air is dry enough, but each auto-run appears in the queue with its cost, and the player can stop it.

## Accessibility and comfort

- Keyboard path: Bin card -> Aeration -> confirm, focus restored to the card.
- Flag and band are text plus icon plus colour; moisture and temperature always carry units.
- Numbers are tabular; the bushel loss is announced as a full sentence in the inbox, not only as a delta chip.
- Reduced motion: the flag flips instantly and the counters jump to their values.
- "Wet-holding hours", "equilibrium moisture" and "aeration" are explained once in plain language.
- Keyboard: Bin card -> Aeration -> fan-hours stepper -> target select -> Review -> Confirm, with Escape closing the dialog and focus returning to the Bin card; the flag is announced as "heating flag: watch, moisture 16.2 percent, grain threshold 13.5".
- 360 px: the Bin card chips (ambient temperature, humidity, wet hours, flag, threshold) wrap in a single column without horizontal overflow, and the fan-hours control and Confirm are 44 px targets.
- The heating flag and moisture band pair icon and word with colour, and each control's accessible name contains its visible label and unit; axe is clean with the aeration dialog open.

## Player mental model and learnability

- **Prerequisites:** the student knows damp grain spoils and that bins can be ventilated.
- **Likely misconception:** "Cold air fixes everything" or "if it is not smoking it is fine." The correction: moisture and temperature together drive heating, the fan only works when the outside air is drier, and oilseeds are less forgiving.
- **First success:** running aeration on a dry night and watching the flag go from Watch to Clear.
- **Teaching order:** moisture -> temperature -> wet hours -> flag -> fan on a dry night -> fan on a humid night does nothing -> drying -> the oilseed threshold.
- **Safe practice:** practice mode with a small damp lot; the fan cost is small and the loss is bounded.

## Usability risks

- **The fan is run on a humid night and appears broken** - prevention: the aeration card states whether tonight's air can help, with the equilibrium moisture; recovery: the card suggests drying or waiting.
- **The heating flag is confused with the dust-fire index** - prevention: different cards, different words, and a link between them that says how they relate; recovery: each card explains its own threshold.
- **Trust risk: the nightly loss looks arbitrary** - prevention: the Night alert itemises bushels, moisture, temperature and the flag; recovery: the season summary reconciles the total against the aeration cost.
- **The oilseed threshold is missed** - prevention: the threshold in force is always named on the card; recovery: an oilseed lot shows the lower line and the reason.
- **Aeration is disabled with no visible reason** (fan broken, no power) - prevention: the disabled Run fan carries "no power to this bin - start the generator" and links to the enabling action; recovery: the refusal stays in the journal with the action that cleared it.
- **The projected flag is read as the settled flag** - prevention: the preview labels it a projection and shows it beside the current flag, not replacing it; recovery: the Night line posts the settled flag and the loss or none.
- **A missing moisture read is read as dry grain** - prevention: an unread sensor shows "moisture not read" and puts the threshold check in an unavailable state rather than showing 0%; recovery: the bin card retries and the Night pass reports what it could not evaluate.

## Emotional experience and pacing

- **Before:** mild unease - the nights are warm and the grain went in wet.
- **During:** a quiet, practical routine of checking and running the fan, with one decision each evening.
- **After:** relief when the flag clears; a fair, itemised sting when bushels are lost.
- **Peak and ending:** the peak is the flag clearing after a dry-night aeration; the ending is the season summary's loss-versus-cost bar. Remove helplessness and hidden decay.

## Juice and feedback moments

- **Heating flag clears** (level 2): the flag flips from Watch to Clear and the moisture number settles down to its value; reduced motion: instant flip; sound: a soft fan wind-down, opt-in.
- **Night loss posts** (level 2): the bushels count down to the settled value on the bin card while the inbox line appears; reduced motion: final number; sound: one low, muted tone, opt-in.
- **Aeration on a dry night** (level 1): the air-condition chips turn favourable and the equilibrium line drops; reduced motion: static values; sound: none.

## Open questions

- Does the player understand "equilibrium moisture" better as a number or as a phrase like "the fan can dry it to 13%"?
- How many nights of loss are needed before players change behaviour - is one enough?
- Should the oilseed threshold be taught by a first oilseed lot, or by a guide card before the first one is stored?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The Bin card shows moisture, temperature, ambient conditions, wet hours and the heating flag before the Night pass, with the threshold in force named.
- [ ] The oilseed threshold is shown distinctly for oilseed lots, and a grain lot never displays the oilseed line as if it applied.
- [ ] The nightly loss is posted as itemised bushels with a reason, once per affected night.
- [ ] Aeration previews whether tonight's air can help, and the settled flag state is posted afterwards.
- [ ] The season summary reconciles heating losses against aeration and drying costs.
- [ ] Where the engine does not publish a value (for example a live threshold for a mixed lot), the card shows an honest "not available" rather than a guess.
- [ ] No raw tool name, JSON or bin id appears in the aeration dialog; bins and lots are pickers that show crop, moisture and flag.
- [ ] Fan hours are bounded, unit-labelled and defaulted from tonight's equilibrium; moisture, temperature and bushels each carry units.
- [ ] The preview shows the projected flag, hours and cost before Confirm, and the receipt shows the settled flag and moisture afterwards.
- [ ] The projected flag is visually distinct from the current flag; a missing sensor read shows as unavailable, not zero.
- [ ] At 360 px the Bin card chips wrap with no horizontal overflow, targets are 44 px, and axe is clean with the aeration dialog open.
- [ ] A test names the behaviour: aeration on a humid night previews "will not help", the flag state settles honestly, and the Night loss is itemised once.

## Core dependencies (out of scope)

- The grain and oilseed heating thresholds, the nightly loss formula and the wet-holding clock are engine calibration; the UI displays them.
- Aeration equilibrium, drying capacity and lot grading are engine authority.
- Where the observation readout uses a different threshold from the Night loss predicate, that is an engine consistency issue; the UI must not silently harmonise them by inventing a number.
