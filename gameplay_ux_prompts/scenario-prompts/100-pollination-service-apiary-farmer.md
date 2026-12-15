# Pollination-service apiary (colonies rented out, no honey) - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/100-pollination-service-apiary-farmer.md`. Focus: the Guided Farm experience of an apiary whose revenue is rented pollination rather than honey.

## Player fantasy

You are the neighbour every orchard calls in bloom. You keep colonies healthy, read the bloom calendar better than the weather app, and match the right number of hives to the right field at the right week. Your reward is not a honey jar - it is a signed contract, a field that sets fruit because your bees were there, and a reputation that brings the next offer. You want to feel the season as a booking sheet: which colonies are reserved, which field is blooming, which contract is about to be missed.

## Goals

- **See the board**: open offers, bloom windows, required hives, reserved colonies, fees, delivery dates and buyer standing in one place.
- **Reserve honestly**: accept a contract that fits your living colonies, and understand that reserved hives cannot serve another field or a honey flow.
- **Deliver on time**: place hives during the bloom window, record delivery, and see the fee and standing effects of a miss.
- **Read the fee**: know the per-hive fee that applies, what a booking fee is, and when the full pollination fee settles.
- **Protect the colony**: keep hives alive and strong through the contract, because a weak hive still occupies a reservation.
- **Repeat the year**: close one contract, read the standing change, and be ready for the next bloom - without double-crediting a field or a fee.

## Where it appears

- **Guided Farm:** an Apiary card and a Pollination board on the farmstead map; a Contracts tab with Offers, Active, History and Standing; a bloom strip per field; a colony reservation list; suggestion cards ("Orchard bloom opens in 5 days - 6 hives required"); journal lines and inbox results.
- **Manual:** the apiary contract group (`manage_bees` actions `offers`, `accept_contract`, `inspect_contracts`) plus colony tools, with field and offer pickers - brief here.
- **AI cockpit:** a contracts view of calls, reserved colony deltas, settlement lines and rejected-call codes - brief here.

## Core loop

1. **Notice** the Pollination board: new offer, bloom window, hives required, colonies free, standing, any deadline.
2. **Choose** an offer that fits your colonies, or decline and keep them for another field.
3. **Confirm** after a preview that names the field, the bloom window, the hives reserved, the fee and the booking-fee fallback.
4. **See** the result: colonies reserved, the field seam on the map, the delivery date, the expected fee and a journal line.
5. **Plan** delivery and the next offer - usually checking colony strength before the bloom opens - on the plan queue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Browse offers | Pollination > Offers | Field, crop, bloom window | Lists open contracts with hives required and fee per hive |
| Accept a contract | Pollination > Offer > Accept | Offer id, hive count | Reserves living colonies on the field and posts the booking terms |
| Inspect contracts | Pollination > Active | Contract id | Shows the bloom window, reserved hives, delivery date, fee and settlement status |
| Place hives | Apiary > Place or contract card | Site, field seam | Moves reserved colonies to the field and records delivery evidence |
| Feed and care | Apiary > Colonies | Hive, feed, water, treat | Keeps reserved hives alive through the contract; treatment can affect the field |
| Harvest honey (optional) | Apiary > Honey | Hives | Only from colonies not reserved; the enterprise is pollination-first |
| Review standing | Pollination > Standing | - | Shows buyer standing and what changed it |
| Accept a contract (detail) | Offer > Accept | Offer and field pickers labelled by crop and bloom window; hive count bounded 1 to living unreserved colonies ("10 available") and defaulting to the hives required; fee shown per hive and in total | Reserves the colonies; a hive count above the available total is explained inline and offers a split |

## Screens and panels

- **Pollination header:** open offers, active contracts, colonies reserved, colonies free, standing chip, next bloom date.
- **Offers:** a card per field with crop, bloom window, hives required, fee per hive, booking-fee share and a fit indicator ("you have 10 living colonies; 6 required").
- **Active contracts:** a timeline from accepted to bloom open to delivery to settlement, with the reserved colony list, the field seam, the delivery date and the fee line.
- **Colonies:** reserved and free hives side by side, with strength, queen and health; a reserved hive that dies is shown as a contract risk, not silently replaced.
- **Standing:** buyer standing with the events that moved it (on-time delivery, missed window, cancelled contract) and the next threshold.
- **Settlement:** a contract ticket with the per-hive fee, booking-fee fallback if no delivery, any adjustment and the net.
- **Empty state:** "No pollination offers yet. Keep a stand of colonies and watch the bloom calendar; offers arrive when a nearby field nears bloom."

## Feedback and consequences

- **Before commitment:** field, bloom window, hives required, which colonies would be reserved, the fee per hive, the booking-fee fallback and the standing consequence of a miss.
- **After commitment:** journal in plain language ("Accepted 6-hive contract on Orchard A; bloom opens day 148; booking fee posted"), inbox with a link to the contract, reserved-colony deltas and a cash line.
- **Warnings:** bloom opens soon, too few living colonies, reserved hive sick, delivery date missed, contract window closing, standing at risk.
- **Never hide:** that reserved hives are unavailable for honey or another contract, whether a payment is a booking fee or the full pollination fee, or the reason a contract cannot be accepted or released.
- **The deal is visible before commitment:** the Review step restates field, bloom window, hives reserved, fee per hive and total, the booking-fee fallback, and the standing consequence of a delivery miss.
- **In-dialog receipt:** accepting or settling a contract ends with a receipt in the dialog - seal, reserved hives or fee lines, the booking-versus-full-fee distinction, the lesson, and "Do another".

## Progression and unlocks

- **New player:** "Keep 3 colonies alive" -> "Accept your first pollination offer" -> "Deliver hives during bloom".
- **Mid game:** multiple offers, standing thresholds, delivery evidence and colony health through the window.
- **Later:** multi-field routing, premium buyers, split management to have enough strong hives for the season.
- **Calendar shape:** the Bloom strip is the spine - offers cluster before bloom, delivery happens in a narrow window, settlement lands after.

## Failure and recovery

- "You have 4 living colonies; this offer requires 6 hives." -> Grow or split colonies, or decline the offer.
- "The bloom window opened 2 days ago and delivery is not recorded." -> Deliver now or accept the booking-fee outcome.
- "These hives are reserved until day 171 and cannot serve another field." -> View the contract.
- "A reserved colony died. The contract is short of hives." -> Replace with a living colony if the window is open.
- "This offer cannot be accepted: the field already has a contract for this bloom." -> View the active contract.
- "Release is not available for this contract." -> the card states the term, the settlement date and who to contact, rather than a dead button.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Hive moves are a night job: the move card shows distance, timing and the labor hours, and the crew panel shows who is available.
- Contract delivery and inspection appear as work orders; a skipped inspection is listed with its consequence.
- The plan queue stages "move hives, record delivery, inspect, settle" per contract.

## Accessibility and comfort

- Full keyboard path: map -> Pollination board -> offer -> accept dialog -> confirm; focus trapped and restored.
- No color-only status: reserved, delivered, missed and standing each carry an icon and a word.
- Units everywhere: "6 hives", "2.5 hives/acre", "$42/hive", "bloom day 148-162".
- The bloom strip and contract timeline have text summaries and table toggles.
- Reduced motion removes the map fly-to and count-ups; the numbers are final.
- 8th-grade copy; bloom window, hive reservation, booking fee and standing are explained on first use.
- 360 px width is the reference phone: the offers stack one card per field, the contract timeline scrolls inside itself, and the settlement ticket wraps its columns.
- Every touch target is at least 44 px, axe reports no serious or critical violations with the accept dialog open, and each control's accessible name matches its visible label ("Accept contract", not "accept_contract").

## Player mental model and learnability

- **Prerequisites:** crops need pollinators at bloom; bees are animals that can weaken or die; a hive can only be in one place.
- **Likely misconception:** a contract is free money and hives can serve two fields. The offer card must show reserved colonies and the hive-per-acre requirement, and the field seam must show where those hives actually are.
- **First success:** accepting a small offer, delivering hives during bloom and seeing the fee settle.
- **Teaching order:** read the bloom -> count living hives -> accept -> deliver -> inspect -> settle -> standing.
- **Safe practice:** practice mode with a forgiving offer; a contract preview can be cancelled before acceptance; delivery can be rehearsed on a non-paying field.

## Usability risks

- **The fee is read as guaranteed** - prevention: the card separates the full pollination fee from the booking-fee fallback and states the delivery condition; recovery: the settlement ticket shows which one paid and why.
- **Reserved hives look available** - prevention: the colony list marks reserved hives with the contract and end date; recovery: the contract card links to each reserved hive.
- **A missed bloom is blamed on the weather** - prevention: the timeline shows the delivery deadline and the days elapsed; recovery: the standing history names the missed window.
- **Trust risk - the standing number changes without explanation** - prevention: every standing change lists its event and delta; recovery: the history table shows the full sequence.
- **The hive-count field accepts more hives than you own** - prevention: bounded to living unreserved colonies with "10 available" beside it; recovery: the field clamps and offers to split an existing colony.
- **A contract with no settlement date shows a blank where a date belongs** - prevention: "settlement pending - date not published" instead of an empty cell; recovery: the standing history shows what has posted so far.

## Emotional experience and pacing

- **Before:** anticipation as the bloom strip turns green and offers arrive.
- **During:** careful planning - enough hives, the right field, the right week - with a small thrill when the truck leaves at night.
- **After:** pride when a grower's field sets fruit and the fee posts; a sting when a contract is missed.
- **Peak and ending:** the first full pollination settlement is the peak; the end-of-year standing is the ending. Remove the feeling of being trapped: a bad contract must still show the term and the next valid move.

## Juice and feedback moments

- **Contract accepted** (level 3): the field seam and reserved hives settle together with the fee; reduced motion: static summary; sound: one warm note, opt-in.
- **Hives delivered at bloom** (level 2): the hive pins land on the field and the delivery chip flips to done; reduced motion: chip and count only; sound: a soft engine hum, opt-in.
- **Settlement posted** (level 2): the ticket lines fill and the net counts to the settled value; reduced motion: final ticket; sound: a coin settle, opt-in.
- **Missed window** (level 2): a calm amber card with the missed date and the standing effect; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- Should the player negotiate the hive count, or is the offer fixed and the skill purely in matching colonies?
- How visible should the pollination yield effect on the grower's field be to the player - is it their score or the neighbour's?
- Should standing be a single number or a set of buyer relationships?
- What is the right teaching moment for the booking-fee fallback - before accepting or after a miss?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] An offer shows field, bloom window, hives required, reserved colonies and the fee before acceptance.
- [ ] Reserved hives are visibly unavailable for honey or another field.
- [ ] A delivery miss shows the booking-fee outcome and the standing change.
- [ ] The settlement ticket distinguishes the booking fee from the full pollination fee.
- [ ] A colony that dies during a contract is surfaced as a contract risk.
- [ ] One field cannot be double-credited for the same bloom.
- [ ] No raw tool name, JSON or id appears on the Pollination board; offers, fields and contracts are pickers labelled by crop, bloom window and fee.
- [ ] Every number (hives, hives per acre, $/hive, bloom days) is bounded, unit-labelled and defaulted where safe; a fee is always marked booking or full.
- [ ] The accept dialog shows the deal - hives reserved, fee, fallback, standing risk - before confirm, and acceptance or settlement ends in an in-dialog receipt.
- [ ] With the accept dialog open: axe is clean for serious/critical violations, the keyboard path completes, and 360 px has no horizontal overflow.
- [ ] A test names the reservation rule: reserved hives cannot be counted toward a second field or a honey harvest, and one field is never double-credited for a bloom.

## Core dependencies (out of scope)

- The per-hive pollination fee, hive-per-acre requirement, pollination sensitivity and booking-fee share are engine calibration; the UI displays their outputs.
- Bloom windows, crop pollination needs and field seams are catalog/engine truth.
- Colony reservation and contract validity are engine rules; the UI surfaces the reserved set and the reason when a contract is refused.
- Release or cancellation is a public-tool capability; if the engine does not expose it, the contract card says so plainly instead of offering a button that cannot work.
