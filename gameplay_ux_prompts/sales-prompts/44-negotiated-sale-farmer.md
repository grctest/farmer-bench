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

## Acceptance criteria

- [ ] A student can negotiate a sale from opening offer to settlement without JSON or tool names.
- [ ] The buyer's exact reservation is never shown, but a plausible range and clear counter behavior are.
- [ ] The player cannot type an agreed price; settlement pays only the engine-derived agreed price.
- [ ] An out-of-band offer is rejected with a nearby valid range and no session loss.
- [ ] Concessions visibly shrink over rounds so the player can read the buyer's resolve.
- [ ] Payment terms (cash versus receivable) are shown before the deal is confirmed.
- [ ] A walk-away ends the session cleanly and leaves the buyer available later.
- [ ] The settlement ticket reconciles to the deal summary.

## Core dependencies (out of scope)

- Reservation prices, concession schedules and the hard price band are engine-derived; the UI never receives the exact reservation.
- Buyer standing and reputation effects come from the reputation system.
- Market reference prices come from the market engine.
- Receivable risk and buyer default depend on the contract and reputation models.
