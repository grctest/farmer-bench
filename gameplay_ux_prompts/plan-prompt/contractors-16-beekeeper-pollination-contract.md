# Beekeeper pollination contract - gameplay UX prompt

> Adapted from `prompts/plan-prompt/contractors-16-beekeeper-pollination-contract.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Your pumpkins are flowering and the bees in your own hives aren't enough. The neighbour's apiary down the road has colonies to spare, so you strike a deal: rent their bees for the bloom, place them on the field, and watch the fruit set improve. But those hives stop working your farm while they're out on contract - and spraying a blooming field with rented bees next to it would be a costly mistake.

## Goals

- Let the player rent living colonies from a neighbour apiary for a bloom window and see pollination improve.
- Make the deal legible: per-hive fee, living-colony capacity, hive count for the crop, one contract per field per year.
- Be honest about timing: a contract accepted outside the bloom may pay but not pollinate; the bloom-confidence label says which case you're in.
- Teach the trade-off: rented colonies stop contributing on-farm.
- Protect the bees: warn before spraying a blooming field near rented hives.
- Settle the fee once and show it in cash and NAV.

## Where it appears

- **Guided Farm:** Farm-map neighbour marker "Willow Creek Apiary" (west, relationship meter); Pollination panel with offers; bloom timeline on the field card; hive-count stepper; contract inspector; settlement card; spray form bee-hazard warning.
- **Manual:** manage_bees actions `offers`, `accept_contract`, `inspect_contracts`; apiary holdings and colony lots; field bloom data; ledger contract fee.
- **AI cockpit:** the trace shows the agent reading offers, checking bloom and living colonies, accepting one contract, verifying colonies on the field, and reconciling settlement. A decision line records the bloom-confidence string.

## Core loop

1. **Notice** - a pollination-sensitive crop is approaching bloom and the field card shows "Pollination: low".
2. **Check** - open the field: crop, acres, bloom forecast, recommended hives and your own apiary's colonies.
3. **Browse offers** - the neighbour's offers list start/end days, hives available and the per-hive fee. Capacity is living colonies not already reserved.
4. **Accept** - choose a field, a hive count and one offer. The preview shows total fee, bloom confidence, colony placement and the on-farm contribution you give up.
5. **Afterwards** - colonies appear on the field through the apiary seams; the field's pollination outlook rises. At settlement the fee posts once. Next: inspect the contract, protect the hives from sprays, or plan next year's offers.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open pollination panel | Field card / More Tools | - | Offers and active contracts |
| Inspect apiary | Map marker / Records | - | Neighbour identity, distance, standing, colonies |
| Browse offers | Panel | Crop, field | Offer cards with window and fee |
| Estimate hives | Panel | Crop, acres | Recommended hive count |
| Choose hive count | Accept wizard | Positive integer <= capacity | Updates fee and coverage |
| Accept contract | Offer card | Field, hives, offer | Reserves colonies; creates contract |
| Inspect contract | Contract card | - | Colonies placed, field, window, fee, status |
| Cancel / lapse | Contract card | Confirmation | Colonies return; fee outcome stated |
| Spray with care | Spray form | Field, product | Bee-hazard warning and yield factor |

- **Hive count control:** a bounded spin button - whole hives only, minimum 1, maximum the living colonies still unreserved on the chosen offer, defaulted to the recommended count for the crop and acreage; the coverage bar and the fee total update as it changes, and it announces "12 of 30 hives, recommended 14".
- **Pickers over ids:** field, offer and apiary are pickers labelled with human text (crop, bloom window, colonies left, distance); an offer or contract id appears only in a hover title or the inspector's disclosure, never as the primary label.
- **Money and units:** fee per hive and total are dollars with grouped digits and a "/hive" unit; acres and hives are integers; the bloom-confidence string is words, not a code.

## Screens and panels

- **Willow Creek Apiary card:** name, "Beekeeper", 0.6 km west, relationship meter (starts at 50), living colonies and a note that the apiary is a neighbour, not a hireable specialist - the contract is the service.
- **Pollination offers board:** cards with bloom window, days remaining, hives available out of maximum 30, fee per hive and an "Offer expires" chip.
- **Bloom timeline:** a horizontal strip on the field card showing green-up, bloom start/end and the contract window, with a confidence label: "Crop in bloom", "Projected bloom", "Calendar estimate" or "Nectar-season estimate".
- **Hive-count stepper:** +/- with capacity, recommended count for the crop and acreage, and a coverage bar ("0.5 hives/acre recommended for canola").
- **Accept preview:** total fee (per-hive x hives), colonies to be placed, on-farm contribution before/after, one-contract-per-field check and the settlement-confidence label.
- **Contract inspector:** contract ID, field, colonies assigned, placement status, bloom window, fee, and the settlement-risk label actually recorded.
- **Settlement card:** fee posted, bloom confidence earned, pollination effect, and a NAV line.
- **Spray bee-hazard warning:** before spraying a blooming field with rented or on-farm hives nearby, a warning with the expected yield factor and a "spray at dusk / cancel" choice.

## Feedback and consequences

- **Before accepting:** fee per hive, total, capacity left, bloom confidence, recommended hives, what you give up on-farm and the cancellation terms.
- **After accepting:** contract card and colony placement progress; the field shows "Rented colonies: N".
- **On-farm contribution:** the Holdings apiary card drops by the rented colonies while the contract runs, with a note explaining why.
- **Settlement:** one fee line, the earned bloom-confidence string, and the pollination result.
- **Spray warning:** appears before the spray is confirmed, not after.
- Never: a paid contract presented as guaranteed pollination. The confidence label is always visible.
- The accept dialog ends in an in-dialog receipt, not a toast: colonies reserved, hives placed, total fee, the confidence label recorded, and the on-farm colony count before → after, with "Do another" and "Done".
- The deal is visible before commitment: in the accept preview, per-hive fee x hives = total, cash before → after, colonies left after this contract, the one-contract-per-field check, and the on-farm contribution you give up - all before the confirm button.

## Progression and unlocks

- Unlocks with the first pollination-sensitive crop and an apiary on the map.
- First task: accept one contract for one field and inspect the settlement.
- Later layers: hive-per-acre planning, protecting rented hives from sprays, juggling on-farm versus rented colonies, and multi-year offers.
- Complexity grows with crop variety and colony management, not with hidden contract forms.

## Failure and recovery

- **No living colonies / over capacity:** "There are only N colonies available. Reduce the hive count or wait for a new offer."
- **Duplicate year:** "You already have a pollination contract for this field this year." with a link to inspect it.
- **Wrong phase / expired offer:** specific copy and the next offer.
- **Late accept (after bloom):** the preview warns "The bloom may be over; colonies may not pollinate" and requires a deliberate confirm.
- **Insufficient cash:** show the shortfall and the fee.
- **Cancelled or lapsed contract:** colonies return to on-farm contribution and the fee outcome is stated; no phantom rental.
- **Spray incident:** the warning is in the flow; if the player sprays anyway, the result is shown honestly, not hidden.

## Workers and automation

- No crew or machine is bound; the panel says the contract touches only apiary and field state.
- The neighbour apiary is a counterparty with standing; the contract card shows the relationship effect, if any.
- The plan queue can chain "accept contract -> schedule placement -> protect from spray" with a preview.
- In AI mode the agent may accept or decline an offer; the cockpit shows the bloom evidence and capacity check behind it.

## Accessibility and comfort

- Bloom windows use labels and dates, not colour bands alone; the confidence label is text.
- The hive stepper is a proper spin button with min/max and an announced recommended value.
- Money per hive and total in dollars; acres and hives as integers.
- The bee-hazard warning is announced and included in the confirm summary.
- Reduced motion replaces flying-bee animation with a static icon and a count.
- Contract cards expose all numbers as text for screen readers.
- The accept wizard is a labelled dialog: focus lands on the field picker, the hive stepper is reachable and adjustable by arrow keys, Escape closes with a discard guard, and focus returns to the offer card.
- At 360 px the offer card, bloom timeline and stepper stack in one column with no horizontal overflow; every tap target (stepper +/-, offer card, "spray at dusk") is at least 44 px.
- Axe reports no serious or critical violations with the accept preview open; the button named "Accept contract" reads exactly that, and the warning text matches its visible wording.

## Player mental model and learnability

- **Prerequisites:** the student has a blooming pollination-sensitive crop and either owns hives or sees an apiary on the map.
- **Likely misconception:** "paying for colonies guarantees pollination." The bloom-confidence label ("Crop in bloom", "Projected bloom", "Calendar estimate") says how likely the timing is, and it is always visible.
- **First success:** accept one contract for one field with a recommended hive count and inspect the settlement.
- **Teaching order:** bloom timing, hive capacity and fee, the on-farm contribution trade-off, then spray protection.
- **Safe practice:** the accept preview shows fee, colonies placed and what on-farm contribution you give up before reserving anything.

## Usability risks

- **Renting more hives than exist** - prevention: the stepper caps at living colonies available; recovery: "There are only N colonies available. Reduce the hive count or wait for a new offer."
- **Accepting late and paying for no pollination** - prevention: the preview warns "The bloom may be over; colonies may not pollinate" and needs a deliberate confirm; recovery: the contract inspector records the confidence actually earned.
- **Forgetting the one-contract-per-field rule** - prevention: the accept preview checks it; recovery: the duplicate message links to the existing contract.
- **Spraying a blooming field near rented hives** - prevention: the spray form warns with hive proximity and yield factor before confirm; recovery: the dusk-spray or cancel choice is offered.
- **Stepper stuck at zero with no explanation** - prevention: when no colonies remain the stepper shows its max as 0 with the reason "all colonies on this offer are reserved" and the Accept button disabled in view; recovery: the offer card links to the next offer or the apiary card.
- **Projected fee read as final settlement** - prevention: the total is labelled "estimated fee" whenever the bloom confidence is anything but "Crop in bloom"; recovery: the settlement card shows the fee actually posted beside the estimate.

## Emotional experience and pacing

- **Before:** hope - the pumpkins are flowering and the bees are not enough.
- **During:** a careful negotiation over timing, hive count and what the farm gives up.
- **After:** satisfaction when fruit set improves at settlement, or an honest lesson when the bloom was missed.
- **Peak and ending:** colonies appearing on the field is the peak; the settlement card with the earned confidence is the ending. Remove any feeling that a paid contract is guaranteed pollination.

## Juice and feedback moments

- **Colonies placed** (level 2): hive icons settle onto the field and the "Rented colonies: N" line updates; reduced motion: static count; sound: soft buzz, opt-in.
- **Settlement** (level 3): the fee line posts once and the pollination result is shown with the confidence string; reduced motion: final values; sound: none.
- **Spray bee-hazard warning** (level 1): the warning appears before confirmation with the yield factor; reduced motion: same; sound: none.
- **On-farm contribution drop** (level 1): the Holdings apiary card shows the lower colony count with a why note; reduced motion: same; sound: none.

## Open questions

- Do students understand that rented colonies stop working their own farm, or does it feel like a bug?
- Is the bloom-confidence label enough to communicate risk, or does it need a probability?
- Should the recommended hives per acre be adjustable, and does the stepper explain the coverage bar well?

## Acceptance criteria

- [ ] A student can rent hives for a blooming field and see colonies placed without reading an offer ID format.
- [ ] The per-hive fee, hive count and total are shown before accepting.
- [ ] Capacity reflects living colonies and cannot be exceeded.
- [ ] One contract per field per year is enforced with a helpful message.
- [ ] The bloom-confidence label is visible before acceptance and recorded at settlement.
- [ ] On-farm hive contribution visibly drops while colonies are rented.
- [ ] Spraying a blooming field with hives nearby warns before confirmation.
- [ ] The fee posts once, is inspectable in the contract and the journal, and counts in NAV.
- [ ] A cancelled contract returns colonies and does not leave a phantom charge.
- [ ] No raw tool name, offer id or JSON appears on the pollination board; ids live only in hover titles or the inspector disclosure.
- [ ] The hive stepper is bounded by living colonies, defaults to the recommended count, and shows the coverage in hives/acre.
- [ ] The accept preview shows total fee, cash after, colonies left and the on-farm contribution given up before the player confirms.
- [ ] Accepting ends in an in-dialog receipt with the confidence label recorded, and the dialog closes only from "Done".
- [ ] A 360 px render of the accept wizard has no horizontal overflow, and axe reports no serious or critical violations.

## Core dependencies (out of scope)

- Pollination yield math, colony health, apiary seams and bloom estimation from GDD are engine-owned. The UX makes their state legible.
- The live per-hive fee calibration and hive asset value come from calibrated livestock data; the UI must not hardcode a different price.
- Whether standing with the apiary should change contract terms is a core rule; the UX only reports the relationship honestly.
