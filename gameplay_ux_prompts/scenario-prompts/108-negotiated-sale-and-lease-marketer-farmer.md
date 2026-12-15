# Negotiated-sale-and-lease marketer farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/108-negotiated-sale-and-lease-marketer-farmer.md`. Focus: the Guided Farm experience of setting crop-sale price and lease rent through multi-round negotiation instead of accepting posted bids.

## Player fantasy

You are the dealmaker. The price is not on a board - it is in the conversation. You read a counterquote, decide whether to concede or walk, and feel the difference between a good deal and a lucky one. Two tables, one buyer and one landlord, and the same nerve at both: you want to feel that patience and preparation move the number, and that a signed lease is as real as a sold load.

## Goals

- **Open both tables**: a buyer session for the crop and a landlord session for the lease, each with its own terms and its own clock.
- **Read counterquotes honestly**: bounded responses that come from the other side's state and relationship, never a number the player typed in.
- **Understand the relationship**: see how standing shapes terms, and know when the factor is fixed for the session.
- **Close once**: an agreed sale settles one crop lot; an agreed rent binds one lease with notices and a unique id.
- **Respect expiry**: an expired session cannot renew a lease or set a price from a stale quote; a fresh session is the only way forward.
- **Learn the walk-away**: leaving a bad table is a skill, not a failure.

## Where it appears

- **Guided Farm:** a Negotiation table on the farmstead map with buyer and landlord tabs, a round timeline, a range bar that never reveals the reservation, a relationship chip, an expiry meter and an accept or walk-away footer; a signed-lease card and a sale receipt; suggestion cards when a session is about to expire.
- **Manual:** the market and lease tool groups - open a session, make an offer, accept, walk away, read the session - with buyer and lease pickers instead of free-text ids; brief here.
- **AI cockpit:** a negotiation view showing each offer, each counterquote, the session state and every rejected call with its code; brief here.

## Core loop

1. **Notice** a session card: who is at the table, the last number, the rounds left and the expiry clock.
2. **Choose** an offer - or accept the counter, or walk.
3. **Confirm** the offer dialog: what you are asking, what you are willing to take, and what settles if accepted.
4. **See** the counterquote arrive with a "what changed" line and the relationship chip stay or move.
5. **Plan** the next round - hold, concede, or leave - and, after the deal, the delivery or the lease notices.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open a buyer session | Negotiation table > Buyer tab | Lot, buyer | Starts a sale negotiation with a hidden reservation |
| Open a landlord session | Negotiation table > Landlord tab | Parcel, term | Starts a rent negotiation with a hidden reservation |
| Make an offer | Table footer > Offer | Price or rent | Submits an offer; the other side counters or declines |
| Accept a counter | Counter bubble > Accept | - | Settles the sale or binds the lease |
| Walk away | Table footer > Walk | - | Ends the session with no settlement; relationship may be affected |
| Read the relationship | Relationship chip | - | Shows the factor in force and whether it is fixed for this session |
| Renew a lease | Lease card > Renew | Term | Needs a fresh session; an expired quote cannot set rent |
| Read a signed lease | Lease card | - | Term, rent, notices, id and next payment date |

- **Offer controls:** the price or rent field is a stepper bounded by the published floor and ceiling (or the last counter plus or minus one step) with its unit ($/bu, $/acre/year) and a net-after-fees readout; lot, buyer, parcel and term are pickers, never typed ids, and the term defaults to the shortest renewable option.

## Screens and panels

- **Negotiation table:** two tabs, a vertical round timeline (your offer, their counter, the gap), and a range bar with your last number and theirs - the reservation is never drawn.
- **Counterquote bubble:** the number, the tone ("firm", "open to a term", "final"), and one line of reasoning, never a hidden minimum.
- **Relationship chip:** "Neutral", "Warm", "Trusted" plus "fixed for this session" when the factor will not update mid-table.
- **Expiry meter:** rounds left and a real clock; at zero the table closes with the reason.
- **Sale receipt:** lot, quantity, grade, agreed price, fees, net and the buyer.
- **Lease card:** parcel, term, rent, start and end dates, notice dates, landlord and the unique lease id.
- **Empty state:** "No open tables. Start with a buyer for your stored lot, or a landlord for the parcel you want to rent."

## Feedback and consequences

- **Before commitment:** the number you are offering, what you would receive or pay if accepted, the fees, and the notice obligations for a lease.
- **After commitment:** a sale receipt or a lease card with its notices and id, plus the cash or obligation posting.
- **Warnings:** session expiring in one round, an offer far below the last counter, a relationship that may not recover, a lease notice due.
- **Never hide:** that the reservation is hidden, that a counterquote is bounded rather than a promise, or the fees that will be deducted.
- **Always separate:** the negotiated headline number from the net after fees or the rent after notices.

- **Deal before commitment:** before accepting a counter the footer shows the headline number, the fees, the net you receive (or the rent you pay plus the notices you take on) and what settles - one block, not a tooltip.
- **In-dialog receipt:** acceptance keeps the sale receipt or the lease card in the dialog - lot, quantity, grade, price, fees, net and buyer, or parcel, term, rent, notices and lease id - with "Start another table".

## Progression and unlocks

- **New player:** one posted sale to learn the ticket, then the first buyer negotiation.
- **Mid game:** the landlord table, multi-year leases and renewals.
- **Late game:** relationship-driven terms, a difficult counterparty, and a season where the negotiated price beats the posted bid.
- **Complexity grows by table, not by new currencies:** the same two tables handle a small lot or a whole harvest.

## Failure and recovery

- "This session has expired. Start a fresh one to negotiate again." -> open a new table.
- "Your offer was declined. The other side is not willing to move below its last counter." -> accept, raise, or walk.
- "This quote is stale and cannot set a price." -> refresh the session.
- "The lease is signed, and the first notice is due in 30 days." -> the lease card shows the date.
- "You walked away. The buyer may remember." -> the relationship chip shows the result.
- Every refusal stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Negotiation is an owner task with an hour cost; a broker advisor can suggest a range but never submits an offer for the player.
- Delivery and hauling after a sale are work orders; the table shows the earliest haul date before the player accepts.
- Lease payments and notices are Night obligations; the lease card previews the next debit.

## Accessibility and comfort

- The round timeline is a text list with numbers; the range bar is decorative and has a text alternative.
- No color-only tone: "firm", "open" and "final" are words, not shades.
- Money and rent always carry a unit and tabular figures; dates are written in full.
- The expiry meter reads as text ("2 rounds or 4 days left").
- Reduced motion removes the counter bubble pop; the number appears immediately.
- 8th-grade copy; "reservation price", "counterquote" and "notice" are explained on first use.

- At 360 px the round timeline, counter bubbles and footer stack in one column with no horizontal overflow; Offer, Accept and Walk are 44 px targets and never icon-only.
- Axe reports no serious or critical violations with the Negotiation table open; the range bar is decorative with the text list as its alternative, and the tone words match the visible labels.

## Player mental model and learnability

- **Prerequisites:** the student knows a sale has a price and a buyer, and a lease has rent and a term.
- **Likely misconception:** that the counterquote reveals the other side's minimum, or that the highest posted bid is always the best outcome. The bounded counter and the receipt correct both.
- **First success:** closing one negotiated sale at a price the player chose to accept.
- **Teaching order:** posted sale, buyer table, first counter, accept or walk, then the landlord table and a lease renewal.
- **Safe practice:** practice mode with a patient buyer; an offer can be previewed and a session abandoned without cost before acceptance.

## Usability risks

- **The reservation is guessed from the counter** - prevention: the range bar never shows it and the bubble says "their number, not their limit"; recovery: the post-session recap explains what moved.
- **A stale quote is accepted into a lease** - prevention: expired sessions are locked and say so; recovery: a fresh session is one click.
- **The relationship is assumed to keep improving** - prevention: the chip says "fixed for this session" when it will not update; recovery: the next session can show a new factor.
- **Trust risk - the counterquote is read as a promise** - prevention: label it "indicative, subject to acceptance"; recovery: only the accepted receipt settles.

- **Accept is disabled with no visible reason once the session expires** - prevention: the footer is replaced by "Session expired - start a fresh table" with the expiry time; recovery: one click reopens a session with the same counterparty.
- **An offer is submitted against a counter that has already changed** - prevention: the counter's round and timestamp sit beside the field and a stale state locks the offer; recovery: the table refreshes and keeps the draft number.

## Emotional experience and pacing

- **Before:** nerve and preparation.
- **During:** focused reading - every round is a small decision with a cost.
- **After:** satisfaction when the deal closes on the player's terms; resolve when they walk.
- **Peak and ending:** the peak is the accepted sale or signed lease; the ending is the season total of negotiated versus posted prices. Remove the feeling that negotiation is a slot machine - the reasoning line must make it feel earned.

## Juice and feedback moments

- **Counterquote arrives** (level 1): the bubble settles with the number and tone; reduced motion: static bubble; sound: none.
- **Deal accepted** (level 3): the receipt lines settle and the net counts to its final value; reduced motion: final receipt; sound: a single handshake thump, opt-in.
- **Lease signed** (level 2): the card fills with the term and notices, and the id locks; reduced motion: static card; sound: one pen stroke, opt-in.
- **Walk away** (level 1): the table closes with a short reason; reduced motion: static; sound: none.

## Open questions

- How many rounds make a negotiation feel real without becoming a chore?
- Should the player ever see a reservation band, and does that teach or spoil the lesson?
- Is a lease negotiation too abstract for the same student who just learned a sale ticket?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The hidden reservation is never displayed or inferable from a single counter.
- [ ] An expired session cannot settle a sale or set a lease rent.
- [ ] The relationship factor is labelled as fixed or live for the current session.
- [ ] An accepted sale posts one receipt, and a signed lease has notices and a unique id.
- [ ] Walking away is available at every round and its consequence is shown.
- [ ] Any number the engine does not publish shows "unavailable", never a guess.

- [ ] No tool name, JSON or session id on the table; a lease is identified by parcel and term.
- [ ] Every number is bounded and unit-labelled: the offer within its published bounds, $/bu and $/acre/year, with fees and net separated from the headline.
- [ ] The deal is visible before commitment: headline, fees, net - and for a lease the notices - before Accept.
- [ ] Acceptance ends in the sale receipt or lease card in-dialog, and the hidden reservation is never displayed.
- [ ] 360 px has no horizontal overflow and axe is clean; a test names that an expired session cannot settle.

## Core dependencies (out of scope)

- Reservation prices, counterquote bounds and the relationship factor are engine authority; the UI displays the public result and never the hidden reservation.
- Session creation, expiry and redaction are engine rules; the UI shows the session state it is given.
- Crop sale settlement and lease binding are engine authority; the UI shows the receipt and the lease terms.
- NAV and obligations from a lease are engine and scoring authority; the UI displays the posted values.
