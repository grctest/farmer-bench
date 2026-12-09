# Cash bid and weight advice - gameplay UX prompt

> Adapted from `prompts/sales-prompts/03-cash-bid-weight-advice-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The student feels like a livestock marketer standing in the barn office: a buyer's bid crackles over the radio, the scale says the animals are still gaining, and the farmer has to decide whether to take the money today or feed them a few more days.

## Goals

- Make noisy cash bids readable: a bid is a quote with a spread, a time and a source, not a magic number.
- Teach weight classes in plain language: too light to sell, still finishing, ready to go.
- Turn "sell or wait" advice into a visible, arguable recommendation with its reasoning, not an oracle.
- Anchor every bid to a real lot so the player compares like with like (same species, weight, grade, unit).
- Show the gap between a bid and a final check: fees, hauling, shrink, grade.
- Let the player act on a signal in one step: from bid to sale or to a working order.

## Where it appears

- **Guided Farm:** the Market desk's Bid board, an animal Weight card in Holdings, the "Sell or wait" advice chip, and the sale action dialog.
- **Manual:** `manage_markets` with bid and weight read actions, the livestock sale form, the limit-order form and Records → Markets → Bid history.
- **AI cockpit:** a decision card for each bid or weight read showing the noisy quote, the advice, and the model's resulting sale or pass with a trace.

## Core loop

1. **Notice.** A bid ticker line appears ("Hansen Livestock: cattle $2.41/lb · bid good 4h") or the Weight card says "Hogs averaging 112 kg · target 120 kg".
2. **Read.** The player opens the bid and sees the lot it refers to, the spread, the advice and the buyer's standing.
3. **Compare.** Two or three buyers are compared on net price after hauling and fees, not headline bid.
4. **Confirm.** The sell dialog previews weight × price, grade, shrink, hauling and net.
5. **See.** A settlement ticket and a journal line; the herd card updates the head count and average weight.
6. **Do next.** The player sets a target-weight or target-price alert, or books the next truck.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read cash bids | Market desk → Bid board | species, market | Noisy bid list with time and spread |
| Anchor a bid to a lot | Bid card → Use my lot | lot or herd | Settleable quote, unit, spread, sell action |
| Read weight advice | Holdings → Animal card | herd | Sell / finish / wait with a reason |
| Compare buyers | Bid board → Compare | 2–3 buyers | Net after hauling, fees and shrink |
| Sell animals | Animal card → Sell | buyer, head, weight, timing | Preview, then a settlement ticket |
| Place a working order | Market desk → Orders | lot, target price, expiry | Working order with status |
| Set an alert | Bid card → Alert | target price or weight | Inbox/Deadline alert |

## Screens and panels

- **Bid board.** Rows per buyer with species, unit, bid, spread, freshness and a standing star; a filter for "shows only bids I can settle".
- **Animal weight card.** Current average weight, weight-class band with the light/target/heavy markers, days on feed, daily gain and the advice with its one-line reason.
- **Lot quote card.** The exact lot the bid applies to: head, live weight, grade, unit, expected shrink and the settleable quote. It never mixes two lots.
- **Buyer comparison.** A small table: headline bid, hauling, fees, shrink, net, distance, reliability.
- **Settlement ticket.** Head × weight × price, grade adjustment, shrink, hauling, commission, net.
- **Advice explainer.** "Sell: hogs are at target weight and the bid is above the 30-day average" with the numbers that justify it.
- **Empty states.** "No bids for sheep today" with a "call the buyer" action; "No animals ready to sell".

## Feedback and consequences

- Before the sale: the bid's age, the spread, the net after every deduction, and the advice's confidence as a word ("strong", "mixed", "thin market").
- After the sale: the ticket, the cash entry and a "vs. last week" comparison.
- The advice is always labeled as advice: "This is a recommendation, not a guarantee. You can sell anyway."
- If a bid is stale, its age is shown and it cannot be used to settle.
- Weight advice explains the thresholds: "Heavy: over 145 kg. At heavy weight, buyers discount."

## Progression and unlocks

- First livestock sale: one species, one buyer, a guided "sell at target weight" task.
- After the first sale: buyer comparison and weight alerts.
- After a week: working orders and the bid history.
- After a buyer relationship grows: better bid access, named buyer cards and negotiation options.

## Failure and recovery

- **No buyer for this species/unit:** the card lists the buyers that do take it and the channels that accept the unit.
- **Bid expired:** "This bid is 6 hours old and no longer valid", with a refresh action; never a silent old price.
- **Scale or group mismatch:** the sell dialog refuses with "These animals are not all in the same weight class" and offers grouping.
- **Order placed but not filled:** the order card stays "working" with a reason and edit/cancel; if the market has no fill engine it says so honestly.
- **Sick or underweight animal:** the sale is blocked with the reason and a vet or feed next step.

## Workers and automation

- The livestock sale consumes truck and driver time; the plan queue shows the truck booking.
- A "weight watch" automation can alert or book a sale at a target weight, with a confirmation and a log.
- A market-analyst duty can add a second bid source or a daily summary to the Inbox.

## Accessibility and comfort

- Weight classes are text labels plus a band, never color alone.
- Advice is a sentence, not just an icon.
- All prices show the unit ($/lb, $/cwt, $/head) and weights show kg or lb with a settings toggle.
- The bid table is keyboard navigable with row actions reachable by Enter.
- Reduced motion disables ticker scrolling; the ticker becomes a static list.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A bid always shows its age, spread, unit and buyer before it can be used.
- [ ] Weight advice states its thresholds and its reason, and can be ignored.
- [ ] The net after hauling, fees and shrink is shown before the sale.
- [ ] A stale or mismatched bid can never settle a sale.
- [ ] The same seed produces the same bids and the same advice for the same lots.

## Core dependencies (out of scope)

- The seeded noisy bid generation and the weight-class advice engine behind the recommendation.
- A real order executor that converts an accepted bid or working order into cash or a receivable; the UI can show intent and status but cannot settle.
- Live animal weights and herd state that anchor the advice; the UI must read them rather than accept a typed weight.
- Buyer standing data and its pricing effects.
