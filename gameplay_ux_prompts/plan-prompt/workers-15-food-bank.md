# Food bank (Milltown Food Bank) - gameplay UX prompt

> Adapted from `prompts/plan-prompt/workers-15-food-bank.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Not everything you grow is sellable, but some of it is still good food. You sort the sound-but-unsellable lots, check them for safety and traceability, and give them to the food bank instead of letting them rot. You do it because it is right and because your community notices, and you never confuse it with a sale.

## Goals

- Make donation a first-class, safe, non-cash outlet for unsellable but sound produce.
- Protect the player from donating something unsafe or untraceable.
- Teach the difference between a gift and a sale: no cash, no receivable, no ticket.
- Turn generosity into standing with a clear, bounded effect.
- Make the donation record durable and inspectable.

## Where it appears

- **Guided Farm:** the Food Bank card in Neighbours, the Donate action on eligible lots, the donation receipt in the journal and the standing history.
- **Manual:** the community donation and neighbour trade tools in the tool browser.
- **AI cockpit:** a donation job view with lot eligibility, safety checks, standing effect and the non-cash guarantee.

## Core loop

1. **Notice.** A lot says "Unsellable: grade below market" and the food bank card shows "Accepting donations today".
2. **Choose.** Open the lot and pick Donate to the food bank.
3. **Check.** Safety chips show residue hold, traceability and soundness. The intake capacity meter shows room.
4. **Confirm.** The preview says exactly: no cash, no ticket, standing gain, lot removed.
5. **See.** A receipt appears in the journal and the standing history, and the lot leaves inventory without revenue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Donate a lot | Lot card → Donate, or Food Bank card | lot, quantity | Safety-gated donation with a receipt |
| Check eligibility | Lot card → Status | none | Why the lot can or cannot be donated |
| Read a receipt | Journal, or Records → Donations | receipt | Lot, quantity, standing gain and "no cash" |
| Donate cash | Food Bank card → Cash gift | amount | Charitable cash entry, clearly separate from produce |
| View standing | Food Bank card | none | Standing band and donation history |
| Donate to the town | Town card → Donate | lot or cash | Town-facing donation within its range |
| Set the donation quantity | Donate dialog | quantity, bounded by the lot and today's intake room | Standing preview updates; the maximum is the smaller of the two |

## Screens and panels

- **Food Bank card:** name, kind badge, distance and bearing, standing band, today's intake capacity and the "Accepting" or "Closed" state.
- **Donate dialog:** lot details, a safety checklist (residue hold, traceability, soundness), quantity, and a preview that states "No cash. +N standing. Lot removed."
- **Donation receipt:** a simple record with date, lot, quantity, standing change and a "not a sale" stamp.
- **Standing history:** a timeline of donations and their effects.
- **Lot status panel:** a clear reason when a lot is blocked, plus a recovery action (regrade, recondition, dispose).
- **Empty state:** "No lots eligible for donation. Sell or dispose of your stock first."

## Feedback and consequences

- **Before commitment:** the exact safety gate results and the standing effect. The preview must never look like a payout.
- **Warnings:** "This lot has a residue hold and can't be donated." "Traceability record is missing." "Today's intake is full."
- **After commitment:** a receipt, a standing delta, and a lot removal from inventory with no revenue line.
- If a lot is unsafe, the rejection is specific and non-destructive; the lot stays where it was.
- **The deal, visible before commitment:** the preview restates lot, quantity, standing gain and "No cash" directly above the confirm button, and the button says Donate, never Sell or Submit.
- **In-dialog receipt:** the donation receipt renders in the dialog with the "not a sale" stamp and a "Donate another" action, then links to the journal copy.

## Progression and unlocks

- **First unsellable lot:** the food bank card appears with a short explainer.
- **After the first donation:** standing history and the town donation option.
- **After a blocked donation:** the safety gate explainer and recovery actions.
- **Later:** multiple outlets and a comparison of donate versus dispose.

## Failure and recovery

- **Unsafe lot:** "This lot can't be donated: residue hold. Regrade or dispose of it." Buttons: Regrade, Dispose.
- **Untraceable lot:** "The trace record is incomplete." Button: Rebuild record if possible, or dispose.
- **Capacity full:** "The food bank is full for today. Try tomorrow or another outlet." Button: Remind me tomorrow.
- **Attempted sale disguised as a donation:** the UI has one path, and the receipt always says "not a sale".
- **Replayed donation:** blocked with "This transfer was already recorded" and the receipt shown.

## Workers and automation

- Donation is a player or AI-cockpit decision; no worker is required. If an automated routine is offered, it can only donate lots that pass the same safety gates, and it reports each transfer.
- Hauling a donation can reuse a logistics job, but the donation record stays separate from any sale ticket.
- AI mode shows the lot choice, the gate results and the non-cash outcome.

## Accessibility and comfort

- The safety checklist uses icon plus text for each gate.
- The "No cash" guarantee is stated in words at the top of the dialog, not only in fine print.
- Receipts are readable as a list and downloadable as text.
- Standing is shown as a number and a band.
- Reduced motion removes the receipt animation; the record stays.
- Confirmation is one clear button; there is no accidental sale-like CTA.
- The donate dialog is keyboard-complete with focus on the first safety chip, the card and dialog fit 360 px with no horizontal overflow, and Donate keeps a 44 px target.
- Axe is clean of serious/critical violations in the donate dialog, and the confirm button's accessible name is "Donate to Milltown Food Bank" - it never reads like a sale.

## Player mental model and learnability

- **Prerequisites:** the student can tell a sold lot from an unsellable one and knows what a residue hold is.
- **Likely misconception:** donation is a sale with a discount. A donation gives no cash and no receivable; it gives standing only, and unsafe or untraceable lots are refused.
- **First success:** donate one sound, traceable, unsellable lot and read the receipt stamped "not a sale".
- **Teaching order:** the eligible lot, the safety checklist, the non-cash preview, the receipt, then capacity.
- **Safe practice:** the first donation is a small lot and a refusal leaves the lot untouched.

## Usability risks

- **Expecting cash from a donation** - prevention: the preview says "No cash. +N standing. Lot removed." at the top; recovery: the receipt repeats it.
- **Donating an unsafe lot** - prevention: the safety chips block on residue hold or missing traceability; recovery: `Regrade` or `Dispose`.
- **Ignoring intake capacity** - prevention: the card shows the intake meter and the Closed state; recovery: `Remind me tomorrow` or another outlet.
- **Confusing a cash gift with produce** - prevention: separate actions and lines; recovery: the donation history lists them apart.
- **A safety chip disabled with no visible reason** - prevention: each blocked chip names its gate ("Residue hold until day 6") in text; recovery: the block links to Regrade or Dispose and leaves the lot untouched.
- **Typing a quantity above today's intake room** - prevention: the field is bounded by the room and shows "120 of 200 accepted today"; recovery: the value clamps with the reason and the reminder option stays available.

## Emotional experience and pacing

- **Before:** the small disappointment of an unsellable lot.
- **During:** a careful safety check.
- **After:** warmth from a genuine gift and a standing gain.
- **Peak and ending:** the receipt with "not a sale" is the ending. Remove the feeling that good food was wasted.

## Juice and feedback moments

- **Donation confirmed** (level 2): the lot leaves inventory and the standing number rises with the receipt; reduced motion: instant receipt; sound: none.
- **Safety gate blocked** (level 1): the chip states the reason and the recovery action; reduced motion: same; sound: none.
- **Standing history entry** (level 1): the timeline gains the donation line; reduced motion: same; sound: none.

## Open questions

- Is standing alone a satisfying reward for a donation?
- Do students distinguish donating produce from donating cash?
- Should the food bank ever show the community benefit beyond the standing number?

## Acceptance criteria

- [ ] A student can donate an unsellable sound lot without reading JSON.
- [ ] The preview clearly states that no cash is received.
- [ ] An unsafe or untraceable lot is refused with a specific reason and a recovery action.
- [ ] A donation produces a durable receipt and a standing change.
- [ ] A donated lot cannot also be sold, and never appears as a receivable.
- [ ] Intake capacity is visible and enforced.
- [ ] No raw tool name, JSON or lot id appears on the donate dialog; the confirm button says Donate and names the outlet.
- [ ] Quantity is bounded by the lot and today's intake room, unit-labelled, and the standing preview is labelled as an estimate until the receipt posts.
- [ ] Every blocked safety chip names its gate in text and offers a recovery action; the lot is untouched on refusal.
- [ ] The receipt renders in-dialog with the "not a sale" stamp and a "Donate another" action.
- [ ] At 360 px the dialog does not overflow horizontally, axe is clean of serious/critical violations, and a test names the replay block.

## Core dependencies (out of scope)

- Safety gate rules, standing deltas, intake caps and phases, distance limits and replay protection are engine rules. The UX presents them.
- The food bank catalog entry is catalog data; the UX reads it.
- No charity narrative beyond the standing mechanic, and no home-life dimension, is simulated.
