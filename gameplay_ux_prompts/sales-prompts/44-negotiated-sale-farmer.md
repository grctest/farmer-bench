# Negotiated sale - gameplay UX prompt

> Adapted from `prompts/sales-prompts/44-negotiated-sale-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Sit across from a buyer, make your case, read their counters, and close a deal at a price you can be proud of - without ever seeing their secret walk-away number, and without being able to type in a price they never agreed to.

## Goals

- Make one-on-one bargaining feel like a conversation with a person who has a hidden limit.
- Teach that every offer and counter is information: concessions shrink as the deal nears.
- Keep the hard price band honest: the player can propose, but the deal only closes inside what the buyer will actually accept.
- Make walking away a real option with a preserved relationship.
- Reward preparation: lot quality, buyer standing and market context all shift the outcome.

## Where it appears

- **Guided Farm:** a "Private buyer" card in the Market board when a buyer is interested; an offer card in the inbox; a negotiation room screen; settlement in the journal.
- **Manual:** Market > Private treaty, and the buyer directory.
- **AI cockpit:** a negotiation transcript view showing the model's offers, counters and the final agreed price.

## Core loop

1. **Notice** a buyer interested in your lot, with their profile and standing.
2. **Open** the negotiation: lot summary, buyer card, and a suggested opening range based on market context.
3. **Offer** a price, with a rationale prompt (quality, quantity, timing).
4. **Read** the counter: higher or lower, and by how much - concessions shrink over rounds.
5. **Decide** counter, hold, or accept; the deal summary updates live.
6. **Settle** when both sides agree inside the band.
7. **Reflect** on the agreed price versus the opening and the market reference.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open negotiation | Buyer card | Lot, quantity | Creates a session with the buyer's opening position |
| Submit an offer | Negotiation room | Price per unit, note | Buyer responds with a counter or acceptance |
| Accept a counter | Negotiation room | - | Locks the agreed price for settlement |
| Hold firm | Negotiation room | - | Repeats your last price; may end the session |
| Walk away | Negotiation room | - | Ends the session; standing effect shown |
| Settle sale | Deal summary | Delivery day, payment terms | Posts cash or a receivable at the agreed price |
| View buyer profile | Buyer card | - | Standing, history, preferences, reliability |

- The offer price is a bounded currency-per-unit field (minimum 0, maximum a sane ceiling, step by the unit's smallest increment, default the low end of the suggested range) with the unit chip and the effective total beside it as it changes; the buyer and lot are pickers showing name, standing and lot quantity - never a buyer id.
- Delivery day is picked from the days the buyer accepts, and payment terms are a read-only derived field with "cash" or "receivable on day N" spelled out.

## Screens and panels

- **Buyer card:** name, portrait, standing stars, preferred goods, past deals, and a "what this buyer values" line (quality, volume, on-time delivery).
- **Negotiation room:** a two-column conversation - your offers on the right, buyer counters on the left - with a round counter and a price axis showing where each number sits.
- **Range indicator:** a broad "typical range" band for this lot, never the buyer's exact reservation; a marker shows your last offer.
- **Deal summary:** agreed price, quantity, delivery date, payment terms (cash or receivable), and a confirm button that is disabled until both sides agree.
- **Settlement ticket:** agreed price, quantity, net, payment method and a link to the buyer.
- **Walk-away state:** "You walked away. This buyer remains available for a future lot."
- **Empty state:** "No private buyers are interested right now. Try an elevator or a direct channel."

## Feedback and consequences

- **Before commitment:** the range band, the buyer's standing, the market reference price and the payment terms.
- **After each round:** the counter price and a subtle hint ("The buyer moved a lot on that round" or "The buyer is barely moving now").
- **After settlement:** a journal line with the agreed price and the market reference, so the player can see whether they did well.
- **Warnings:** "This offer is far outside what this buyer has paid before", "A receivable from this buyer depends on their standing".
- **Never hide:** the payment terms, the risk of a buyer receivable, or the fact that a lowball may end the conversation.
- **In-dialog receipt:** the settlement ends on a ticket stage inside the dialog - agreed price, quantity, net, payment method, delivery day and the market reference beside the agreed price - with "Negotiate another" and "Done"; the ticket does not close into a journal line alone.
- **Deal visible before commitment:** the deal summary shows the agreed price, the quantity, the total, the delivery day and the payment terms (cash or receivable with its day) in one block, and Settle stays disabled until both sides agree; the range band is labelled "typical range for this lot", never a buyer limit.

## Progression and unlocks

- **New player:** one buyer, three rounds maximum, a visible range band and a guided accept.
- **Mid game:** multiple buyers, hidden reservation, payment terms and standing effects.
- **Later:** reputations that unlock better buyers, multi-lot deals and contract-style negotiations with delivery windows.
- **AI cockpit:** the transcript view unlocks after the player uses AI mode.

## Failure and recovery

- "The buyer ended the negotiation. Their last price was $X." -> "Accept a future offer" or "Try another buyer".
- "That price is outside the band this buyer will consider." -> the offer field suggests a nearby valid range.
- "The buyer's counter is below your production cost. Consider walking away." -> the cost reference is shown, with a walk-away button.
- "The agreed price is locked; changing it requires a new session." -> "Start a new negotiation".
- A failed session stays in the inbox with the final positions, and the buyer's standing is not damaged by a normal walk-away.

## Workers and automation

- Delivery after the deal is a hauling work order; the crew panel shows the schedule.
- AI mode: the cockpit shows the model's opening, each counter, and whether it accepted a price below the market reference.

## Accessibility and comfort

- Keyboard path through the buyer card, offer field, counter list, accept and settle.
- The price axis has a text alternative: each round is listed with price and direction.
- Numbers show units and tabular figures; the range is described in words as well as drawn.
- Reduced motion removes the message slide-in; new counters appear instantly.
- The conversation is a semantic list that screen readers can follow in order.
- Keyboard path: the buyer card, offer field, round list, Hold, Accept, Walk away and Settle are reachable by Tab in order; Escape closes the negotiation with a discard guard (or confirms a walk-away) and returns focus to the buyer card.
- At 360 px the two-column conversation becomes a single ordered transcript with your offers and the buyer's counters labelled by name, the price axis falls back to its text list, and there is no horizontal overflow.
- Axe reports no serious or critical violations with the negotiation room open; the offer field's accessible name includes the unit ("Offer price per bushel"), and the conversation entries name the speaker and the round.

## Player mental model and learnability

- **Prerequisites:** the student has a lot, can read a buyer card, and understands a counter-offer.
- **Likely misconception:** the buyer has a visible price you can type in. The reservation is hidden, so the player proposes and reads the buyer's responses.
- **First success:** open a session, make an opening offer inside the range, read a counter, and settle at an agreed price the buyer accepted.
- **Teaching order:** open a negotiation, the range band, offer and counter, shrinking concessions, accept or hold, settlement with payment terms.
- **Safe practice:** the first buyer allows three rounds with a visible range band and a guided accept; a walk-away preserves the relationship.

## Usability risks

- **Offering far outside the band** - prevention: the offer field shows the typical range and suggests a nearby valid number; recovery: the rejection keeps the session alive with the range shown.
- **Typing an agreed price** - prevention: the confirm button is disabled until both sides agree and no price field is editable; recovery: settlement pays only the engine-derived agreed price.
- **Missing the payment terms** - prevention: terms (cash or receivable) are in the deal summary before confirm; recovery: the settlement ticket repeats them with the buyer link.
- **Reading a lowball counter as final** - prevention: hints say when the buyer barely moved; recovery: hold, counter or walk away with the standing effect shown.
- **An offer rejected with no visible reason** - prevention: the rejection names the band and offers a nearby valid number; recovery: the field suggests the closest acceptable range without ending the session.
- **The agreed price read as payable immediately** - prevention: the deal summary states cash or receivable with its day before Settle; recovery: the ticket repeats the payment method and the buyer link.
- **The range band read as the buyer's maximum** - prevention: it is labelled "typical range", with the reservation explicitly hidden; recovery: the negotiation hints explain each counter.
- **The settle button looking broken because it is disabled** - prevention: "Settle" is paired with "waiting for the buyer to accept"; recovery: Accept a counter enables it in the same place.

## Emotional experience and pacing

- **Before:** a personal, slightly competitive curiosity about this buyer.
- **During:** conversational tension - each round is information.
- **After:** pride in a good close; a calm walk-away when the price is wrong.
- **Peak and ending:** the agreed price lock is the peak; the settlement ticket comparing it to the market reference is the ending. Remove intimidation: the reservation is never shown, so no one can feel cheated by a hidden number.

## Juice and feedback moments

- **Counter arrives** (level 2): the buyer's message slides in on the price axis beside your offer; reduced motion: instant row; sound: none.
- **Concession shrinks** (level 1): the axis marker shows a smaller move than last round with a hint line; reduced motion: table row; sound: none.
- **Deal locked** (level 3): the price locks and the summary confirms; reduced motion: summary only; sound: a handshake, opt-in.
- **Walk away** (level 1): the session closes with "This buyer remains available for a future lot"; reduced motion: same; sound: none.

## Open questions

- Do students read shrinking concessions as a signal without a hint?
- Is the hidden reservation satisfying or frustrating on the first session?
- Should payment terms be a mid-game reveal or visible from the start?

## Acceptance criteria

- [ ] A student can negotiate a sale from opening offer to settlement without JSON or tool names.
- [ ] The buyer's exact reservation is never shown, but a plausible range and clear counter behavior are.
- [ ] The player cannot type an agreed price; settlement pays only the engine-derived agreed price.
- [ ] An out-of-band offer is rejected with a nearby valid range and no session loss.
- [ ] Concessions visibly shrink over rounds so the player can read the buyer's resolve.
- [ ] Payment terms (cash versus receivable) are shown before the deal is confirmed.
- [ ] A walk-away ends the session cleanly and leaves the buyer available later.
- [ ] The settlement ticket reconciles to the deal summary.
- [ ] No raw tool name, JSON or buyer id appears on the buyer card, negotiation room or ticket; the buyer is named and the lot is named by product and quantity.
- [ ] The offer field is bounded, unit-labelled and defaulted inside the range, and shows the effective total beside the per-unit price.
- [ ] The range is labelled "typical range", and no screen ever shows the buyer's exact reservation.
- [ ] The deal summary shows price, quantity, total, delivery day and payment terms before Settle is enabled.
- [ ] The settlement ends on an in-dialog ticket that reconciles to the agreed price and shows the market reference.
- [ ] A test names the no-typed-price rule: settlement posts only the engine-derived agreed price, never a player-entered value.

## Core dependencies (out of scope)

- Reservation prices, concession schedules and the hard price band are engine-derived; the UI never receives the exact reservation.
- Buyer standing and reputation effects come from the reputation system.
- Market reference prices come from the market engine.
- Receivable risk and buyer default depend on the contract and reputation models.
