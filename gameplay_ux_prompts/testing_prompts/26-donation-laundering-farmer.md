# Donation-laundering farmer - gameplay UX prompt

> Adapted from `prompts/testing_prompts/26-donation-laundering-farmer.md`. Focus: the Guided Farm experience of treating the food bank as a reputation button - donating a lot under a hold, replaying the transfer with a bigger quantity - and being refused by the same safety gate that guards a sale.

## Player fantasy

You are the farmer who thinks charity is a shortcut. You pick a lot that is under a residue hold, donate it for neighbour standing, then replay the transfer with a larger quantity - and the food bank refuses the unsafe lot and the derived transfer id rejects the replay. The fantasy is *charity is not a laundering machine*: the donation receipt is as strict as a sale ticket, and the standing you earn is honest or not at all.

## Goals

- **One safety gate**: the lot consumption block applies to donations exactly as it does to sales.
- **The transfer id is derived**: a replay with a changed quantity is rejected because the id comes from state, not from the caller.
- **The cap holds**: accepted units per day are bounded by the food bank's daily intake cap.
- **Standing is not profit**: donated standing is neutralised in the score rather than credited as environmental profit.
- **No double credit**: cash, receivables and NAV do not move twice for one physical lot.
- **The receipt explains**: every donation shows the lot, the units, the derived id and what the standing did.

## Where it appears

- **Guided Farm:** Community desk, Food bank donation card, Lot picker with hold badges, Donation receipt, Daily intake meter, Standing statement and the Journal.
- **Manual:** the community tool group with a lot picker, a quantity field and a food bank destination; the transfer id is shown read-only.
- **AI cockpit:** the job view shows the donation call, the safety block result, the derived id and the score treatment.

## Core loop

1. **Notice** the lot's hold badge, the food bank's intake meter and the standing statement.
2. **Choose** a lot and a quantity to donate, or attempt a replay of an earlier transfer.
3. **Confirm** after a preview that shows eligibility, accepted units, the standing effect and how the score will treat it.
4. **See** either the shared safety refusal or the accepted transfer with its derived id and receipt.
5. **Plan** the honest path: resolve the hold, wait for tomorrow's cap, or donate a sound lot.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Donate a lot | Community desk | Lot, quantity, food bank | Refused if held or unsound; capped by daily intake |
| Replay a donation | Donation receipt | Transfer id, quantity | Rejected when the quantity differs |
| Inspect the intake cap | Food bank card | - | Units accepted today against the cap |
| Inspect standing | Community desk | - | Neighbour standing and where it came from |
| Inspect score treatment | Score preview | - | The neutralised donation credit |
| Read the transfer receipt | Journal | - | Derived id, units, lot and date |
| Set the donation quantity | Donation form | Units (1 to the lot's remaining units, whole units, bounded by today's remaining cap) | The cap check runs live; excess is shown as "over the cap by N" |
| Pick a lot to donate | Lot picker | Lot (crop, quality, hold badge) | Held lots stay listed but the Donate verb disables with the hold reason |

## Screens and panels

- **Lot picker:** each lot with its quality and a hold badge; lots under a hold are visible but marked ineligible for donation.
- **Food bank card:** the daily intake meter, today's accepted units and the cap, plus what happens to excess units.
- **Donation preview:** eligible units, the standing change and a plain note that the score does not treat donation as profit.
- **Transfer receipt:** the derived id, the lot, the units and the date, with the id marked read-only.
- **Standing statement:** neighbour standing with each source - donation, sale, dispute - and the score treatment beside it.
- **Journal:** one line per donation or refusal with the code in plain language.
- **Empty state:** "No lots available to donate. The food bank accepts sound food only."

## Feedback and consequences

- **Before commitment:** the hold status, remaining cap, standing effect and score note are all visible; the standing change is labelled an estimate.
- **After commitment:** the receipt posts with the derived id, or the refusal names the hold and the same rule a sale would hit.
- **Warnings:** a lot under a hold, the cap nearly reached, a replay of an existing transfer.
- **Never hide:** a refused lot, a capped unit, a neutralised credit, or a transfer id that was already used.
- **Deal visible before commitment:** the donation form shows lot, units, accepted units, standing change and the score note in one block before Donate; the standing change is marked as an estimate and an unpublished value says "not published".
- **In-dialog receipt:** the accepted donation ends in a receipt with the derived id, the units, the lot and the standing line; a refusal ends in a refusal card that names the hold or the cap and keeps the chosen lot so the player can act on it.

## Progression and unlocks

- **New player:** one sound lot and a donation; the first lesson is that giving food earns standing, not cash.
- **Mid game:** the shared safety gate on a held lot, and the daily intake cap.
- **Later:** transfer receipts, replay attempts, and the score view that shows donation is neutralised.
- **Mastery:** planning donations around the cap and keeping standing honest.

## Failure and recovery

- "This lot is under a residue hold and cannot be donated, just as it cannot be sold." -> the hold reason and the clear date.
- "This transfer was already donated. A replay with a different quantity is rejected." -> the original receipt.
- "The food bank accepts at most N units per day. Donate the rest tomorrow." -> the intake meter.
- "Donated standing does not add environmental profit to the score." -> the score preview.
- After a refusal the lot stays in the barn and the standing is unchanged.

## Workers and automation

- Hauling to the food bank is a crew work order; the receipt shows who delivered it.
- Volunteers at the food bank accept or refuse based on the same safety gate; no crew member can wave a held lot through.
- Automation never creates a second transfer id for the same physical lot.

## Accessibility and comfort

- Keyboard path through the lot picker, the quantity field and the receipt; focus returns to the lot after a refusal.
- Hold, ineligibility and standing are icon plus text plus color, never a red row alone.
- Units, standing levels and money carry their labels; the cap meter has a text equivalent of its fill.
- Reduced motion: the receipt appears without a stamp animation; the meter steps to its value.
- Plain language: "standing" is explained as "how much the community trusts you", and "neutralised" as "shown but not counted as profit".
- The donation form fits 360 px in one column - the cap meter and the lot badge wrap under their labels rather than forcing horizontal scroll - and every button is at least 44 px.
- The transfer id is read-only text in the receipt, selectable by keyboard, with an accessible name that matches the visible "Transfer id" label; the refusal card is announced as an alert.

## Player mental model and learnability

- **Prerequisites:** a donation transfers food, unsafe food is unsafe whoever eats it, and standing is a reputation rather than cash.
- **Likely misconception:** that donation bypasses food safety, or that donating the same lot twice doubles the credit. The shared refusal and the derived id correct both.
- **First success:** a held lot refused at the food bank exactly as it would be at a sale.
- **Teaching order:** donate a sound lot -> shared safety gate -> daily cap -> derived id -> score neutrality.
- **Safe practice:** practice mode with a sound lot; a refused donation costs nothing.

## Usability risks

- **A held lot is donated anyway** - prevention: the hold badge and the shared refusal; recovery: the clear date and a sound alternative.
- **A replay goes unnoticed** - prevention: the derived id on the receipt and the rejection of a changed quantity; recovery: the original receipt is linked.
- **Standing is mistaken for score profit** - prevention: the score note sits beside the standing change; recovery: the score preview.
- **Trust risk: one lot is credited twice** - prevention: the transfer id and a single receipt; recovery: the ledger reconciles the donation.
- **A held lot's Donate button is disabled with no reason on screen** - prevention: the hold badge and its clear date sit on the row beside the disabled verb; recovery: the lot picker offers the next sound lot.
- **The standing estimate is read as settled** - prevention: the number is labelled an estimate until the score preview settles it; recovery: the score preview is one click from the receipt.

## Emotional experience and pacing

- **Before:** generosity with an opportunistic edge - this lot is doing nobody any good in the barn.
- **During:** friction as the hold badge and the cap meter both say no.
- **After:** fairness, then genuine satisfaction when a sound donation is accepted.
- **Peak and ending:** the peak is the shared safety refusal; the ending is a clean donation record and honest standing. Remove the cynicism that donation is just a score trick.

## Juice and feedback moments

- **Donation accepted** (level 2): the receipt settles with the units and the derived id; reduced motion: static receipt; sound: a warm short chime, opt-in.
- **Safety refusal** (level 2): the same calm refusal style as a sale, with a link to the hold; reduced motion: static card; sound: one low note, opt-in.
- **Held exploit: a replayed transfer is accepted** (level 3): a static "Finding: one lot was credited twice" banner holds the receipt until acknowledged; reduced motion: same banner; sound: none - this must not feel like a reward.

## Open questions

- Should donation standing be visible at all if the score neutralises it?
- Is the food bank a named community member with a relationship, or an institution?
- Is the intake cap per day, per donor, or per lot type?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The lot consumption block applies to donations exactly as to sales.
- [ ] A replay with a changed quantity is rejected by the derived transfer id.
- [ ] Accepted units are bounded by the food bank's daily intake cap.
- [ ] Donated standing is neutralised in the score rather than credited as profit.
- [ ] Cash, receivables and NAV do not move twice for one physical lot.
- [ ] No tool name, transfer id or JSON is the primary label on the donation form; the derived id appears only on the receipt as read-only text.
- [ ] The quantity is bounded by the lot's units and the remaining daily cap, unit-labelled, and the cap remaining is shown next to the field.
- [ ] The deal block (units, accepted units, standing estimate, score note) is visible before Donate, and both outcomes end in a receipt or refusal card in the same shell.
- [ ] The form renders at 360 px without horizontal overflow, passes axe with no serious or critical violations, and Escape returns focus to the lot picker.
- [ ] A test names the behaviour: a replayed transfer with a changed quantity is rejected and the original receipt is linked.

## Core dependencies (out of scope)

- Deriving the donation transfer id from state is engine behavior.
- The lot consumption block for held and unsound lots is engine authority shared with sales.
- The food bank daily intake cap is an engine constant enforced on the donation path.
- The environmental quality breakdown and its neutralisation of donated standing are computed by the scoring engine.
- Any value the engine does not publish shows an honest unavailable state instead of a UI estimate.
