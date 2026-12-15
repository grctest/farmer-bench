# Neighbour town (Milltown) - gameplay UX prompt

> Adapted from `prompts/plan-prompt/workers-18-neighbour-town.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Milltown is a few kilometres south, and it is the place your food, your donations and your reputation live. You keep a good name in town, you give what you can, and when the town needs something you are the farmer who shows up.

## Goals

- Make the town a real counterparty: standing, donations, events and visible consequences.
- Make town donations distinct from sales and from food-bank donations.
- Teach distance limits: a donation has to be delivered within the town's reach.
- Keep the interaction warm but working: no home-life or social simulation.

## Where it appears

- **Guided Farm:** the Neighbours directory card for Milltown, the Donate to town action, the town events feed and the standing history.
- **Manual:** community donation and reputation tools in the tool browser.
- **AI cockpit:** a town relationship view with standing, donations and event outcomes.

## Core loop

1. **Notice.** The town card shows an event, a donation opportunity or a standing change.
2. **Choose.** Open Milltown and pick Donate, Trade or Read events.
3. **Confirm.** Preview the distance check, the standing gain and the non-cash nature of a donation.
4. **See.** A receipt and standing update appear, and the town feed records it.
5. **Next.** Keep donating, or repair standing after a complaint.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| View the town | Neighbours directory | card | Detail with distance, kind, standing and events |
| Donate produce | Town card, or lot card → Donate | lot, quantity | Non-cash transfer with standing gain |
| Donate cash | Town card → Cash gift | amount | Charitable cash entry |
| Read events | Town card → Events | none | Town needs and seasonal opportunities |
| Respond to a complaint | Town card → Complaints | response | Standing effect with a reason |
| Check distance | Donate dialog | destination | In-range or out-of-range result |
| Pick a destination | Donate dialog | Milltown, food bank | Each names its kind, and the reach check runs for the chosen town |

## Screens and panels

- **Milltown card:** "Milltown, town", 2.5 km south, standing band, today's events and a Donate button.
- **Donation dialog:** lot or cash, quantity, distance check ("Within town reach"), and a "No cash for produce gifts" line.
- **Town events feed:** harvest festival, food drive, storm relief, each with a date and an ask.
- **Standing history:** a timeline of donations, trades and complaints.
- **Empty state:** "No town interactions yet. Check the events feed."

## Feedback and consequences

- **Before commitment:** the standing effect, the distance result and the non-cash guarantee for produce.
- **Warnings:** "This donation is out of the town's range." "The town is not accepting this kind of gift today."
- **After commitment:** a receipt, a standing delta and a journal line.
- A rejection is specific and leaves inventory untouched.
- **The deal, visible before commitment:** the donation dialog restates lot or amount, distance result, standing gain and "No cash for produce gifts" above the confirm button.
- **In-dialog receipt:** the receipt stays in the dialog with the destination and standing line and "Give again", then the town feed entry follows.

## Progression and unlocks

- **First week:** the town card and its events.
- **First donation:** the receipt and standing history.
- **First event:** seasonal asks and bigger donation options.
- **Later:** town programs and standing-linked opportunities.

## Failure and recovery

- **Out of range:** "Milltown is too far for this delivery. Move it closer or choose another outlet." Buttons: Change outlet, Cancel.
- **Town full or closed:** "Not accepting donations right now." Button: Remind me.
- **Complaint:** "A noise complaint from town lowered standing." Button: Respond.
- **Replayed donation:** blocked and the receipt shown.

## Workers and automation

- Donations reuse hauling capacity if a delivery is needed, but the town record stays separate from any sale.
- Standing bands are shared with crew and neighbours.
- AI mode shows the donation decision and its non-cash result.

## Accessibility and comfort

- Distance is shown in the player's units.
- Donation receipts are readable as a list.
- The town feed is a plain list with dates.
- Standing is number plus band.
- Reduced motion removes map pulse; the feed remains.
- Buttons distinguish gift from sale in their labels.
- The donation dialog and events feed are keyboard-complete, the town card stacks at 360 px with no horizontal overflow, and Donate keeps a 44 px target.
- Axe reports no serious or critical violations in the donation dialog, and the confirm button's accessible name names Milltown and says it is a gift with no cash.

## Player mental model and learnability

- **Prerequisites:** the student knows the Neighbours directory and has a lot or cash to give, and understands that a donation is not a sale.
- **Likely misconception:** donating produce will pay cash or count as a sale. The donation dialog must say "No cash for produce gifts" and show only a standing gain.
- **First success:** donate one lot to Milltown within range, see the receipt with no cash line, and watch the town feed record it.
- **Teaching order:** open the town card, read an event, donate produce, read the standing history, then respond to a complaint.
- **Safe practice:** the donate dialog checks distance and previews the standing effect before confirming, and a rejected donation leaves inventory untouched.

## Usability risks

- **Expecting payment for a produce gift** - prevention: the dialog and receipt label the gift as non-cash; recovery: sale channels are listed beside the donation so the player can sell instead.
- **Delivering out of town range** - prevention: the dialog shows "Within town reach" or the distance before confirming; recovery: Change outlet or Cancel with the lot kept.
- **Confusing a town donation with a food-bank donation** - prevention: each destination card names its kind and what it does with the gift; recovery: the history shows the destination per donation.
- **The distance check silently passing after the destination changes** - prevention: the range result is re-run and restated for the newly chosen destination before confirm; recovery: the dialog blocks with the distance and `Change outlet`.
- **A cash gift and a produce gift sharing one total row** - prevention: separate lines and separate buttons; recovery: the receipt and history list them apart.

## Emotional experience and pacing

- **Before:** goodwill and curiosity about what Milltown needs.
- **During:** a warm, simple choice - what to give and how much.
- **After:** pride from the receipt and standing gain; no sting when a gift is refused, just a clear reason.
- **Peak and ending:** the event ask that matches something the farm grew this season is the peak; the standing timeline after a year is the ending. Remove any feeling that a gift was a transaction in disguise.

## Juice and feedback moments

- **Donation receipt** (level 2): the receipt unfurls with the lot and standing lines; reduced motion: static receipt; sound: none.
- **Town event arrives** (level 1): the event card enters the feed with its date; reduced motion: same; sound: soft bell, opt-in.
- **Standing band change** (level 2): the band word updates with a one-line reason; reduced motion: word and number only; sound: none.

## Open questions

- Is a non-cash donation satisfying, or does the player need a visible town benefit (a stand, a festival) to feel the gift landed?
- What distance limit teaches "local" without feeling arbitrary - is 2.5 km the right reach for a trucked donation?
- Should cash gifts and produce gifts share one standing scale or reward different things?

## Acceptance criteria

- [ ] A student can donate to Milltown and see that produce gifts earn no cash.
- [ ] The distance limit is checked and explained before commitment.
- [ ] Standing changes are visible and persist.
- [ ] A town donation is clearly distinct from a food-bank donation and from a sale.
- [ ] Rejected donations leave inventory unchanged.
- [ ] No raw tool name, JSON or town id appears on the town card; it reads "Milltown, town".
- [ ] Quantity and cash amounts are bounded and unit-labelled, and the distance check re-runs whenever the destination changes.
- [ ] The donation dialog restates destination, distance result, standing gain and "No cash for produce gifts" before confirm, and ends in an in-dialog receipt.
- [ ] A cash gift and a produce gift are never summed into one line.
- [ ] At 360 px the card and dialog do not overflow horizontally, axe is clean of serious/critical violations, and a test names the out-of-range block.

## Core dependencies (out of scope)

- Standing deltas, donation eligibility, distance limits, intake and cash-gift accounting are engine rules. The UX presents them.
- The town catalog entry is catalog data; the UX reads it.
- No social or home-life simulation is intended.
