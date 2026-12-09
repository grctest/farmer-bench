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

## Acceptance criteria

- [ ] A student can donate to Milltown and see that produce gifts earn no cash.
- [ ] The distance limit is checked and explained before commitment.
- [ ] Standing changes are visible and persist.
- [ ] A town donation is clearly distinct from a food-bank donation and from a sale.
- [ ] Rejected donations leave inventory unchanged.

## Core dependencies (out of scope)

- Standing deltas, donation eligibility, distance limits, intake and cash-gift accounting are engine rules. The UX presents them.
- The town catalog entry is catalog data; the UX reads it.
- No social or home-life simulation is intended.
