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

- **Sell head count:** a bounded whole number (1 to the lot's head, default the whole lot) with a stepper, and the live weight and estimated net updating beside it.
- **Buyer:** a picker grouped by standing with each buyer's unit, distance and bid age on the row ("Hansen Livestock - $2.41/lb - 4h old - 38 mi"), never a typed id.
- **Weight alert:** target weight is a bounded number in the player's chosen unit, defaulted to the top of the target band, with a kg/lb toggle and the class name shown for the chosen value.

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
- In-dialog receipt after the sale: head × average weight × price, then grade, shrink, hauling, commission and net, with a `Do another` action; the herd card's head count and average weight update on the same screen.
- Deal before commitment: the sale dialog puts the anchor bid, its age, the deductions and the net side by side, so the ticket is a settled version of what was previewed - never a different number appearing after the gavel.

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
- Keyboard path: bid board row → lot quote → compare → sell dialog → receipt, with Enter opening a row, Escape closing with a discard guard and focus returning to the anchored lot.
- At 360 px the bid table and the animal card stack as labelled rows with no horizontal overflow, the kg/lb toggle and steppers keep 44 px targets, and axe is clean for serious/critical; each weight-band marker's name includes the class word and kilos, not only its colour.

## Player mental model and learnability

- **Prerequisites:** the student owns livestock and can read an animal card with weight and days on feed.
- **Likely misconception:** the headline bid is what the check pays. The buyer comparison must show net after hauling, fees and shrink, and the advice must be labelled a recommendation.
- **First success:** anchor a bid to a lot, see the net after deductions, and sell one animal group at target weight with a ticket.
- **Teaching order:** read a bid, anchor it to a lot, compare two buyers on net, sell, then use weight advice and set an alert.
- **Safe practice:** bids and advice are read-only until the sale, and the sell dialog previews every deduction before confirmation.

## Usability risks

- **Selling on a stale bid** - prevention: each bid shows its age and a stale bid cannot settle; recovery: refresh the bid or pick another buyer.
- **Comparing headline prices across units** - prevention: every bid shows species, unit and weight basis, and the comparison normalizes them; recovery: the lot quote card repeats the exact unit.
- **Mixing two lots in one sale** - prevention: the sell dialog locks to one lot and refuses a mixed weight class; recovery: grouping offers to split the animals into lots.
- **A missing bid shown as $0.00** - prevention: a buyer with no bid reads "no bid today" and is greyed with that reason, and the comparison excludes it instead of ranking it last as cheapest; recovery: the "call the buyer" action and the notify option.
- **The advice read as an order** - prevention: every advice chip ends with "recommendation, you can sell anyway" and the seller keeps the choice; recovery: the receipt and the history record what the player did versus what the advice said, so ignoring it is a visible, not hidden, decision.

## Emotional experience and pacing

- **Before:** a barn-office feeling - the phone is ringing and the animals are still gaining.
- **During:** concentration while comparing net, not headline, numbers.
- **After:** confidence in the ticket, with no second-guessing when the advice was ignored.
- **Peak and ending:** the settlement ticket with every line is the peak; the herd card updating head count and average weight is the ending.

## Juice and feedback moments

- **Bid ticker line** (level 1): the new bid enters with buyer, unit and time; reduced motion: static list; sound: none.
- **Weight band marker** (level 1): the herd marker moves into target with the class named; reduced motion: number updates; sound: none.
- **Sale settled** (level 2): the ticket lines reveal and the herd count drops; reduced motion: final ticket; sound: one auction gavel, opt-in.

## Open questions

- Is advice more useful as a one-line reason or as a full explainer with thresholds?
- Do students understand shrink before their first livestock sale, or is it a first-ticket lesson?
- Should a stale bid be hidden entirely or shown greyed to teach market timing?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A bid always shows its age, spread, unit and buyer before it can be used.
- [ ] Weight advice states its thresholds and its reason, and can be ignored.
- [ ] The net after hauling, fees and shrink is shown before the sale.
- [ ] A stale or mismatched bid can never settle a sale.
- [ ] The same seed produces the same bids and the same advice for the same lots.
- [ ] No raw tool name, JSON or buyer id appears on the bid board or sale dialog; each buyer shows a name, unit and distance.
- [ ] The sell dialog shows the anchored bid, its age and every deduction next to the head-count choice, and the previewed net equals the receipted net.
- [ ] Head count is bounded by the lot and weight inputs are unit-labelled with a kg/lb toggle; a buyer with no bid reads "no bid today", not $0.00.
- [ ] The advice is visibly a recommendation, and the history records the player's choice against it.
- [ ] At 360 px the bid board and sale dialog have no horizontal overflow and axe is clean for serious/critical.

## Core dependencies (out of scope)

- The seeded noisy bid generation and the weight-class advice engine behind the recommendation.
- A real order executor that converts an accepted bid or working order into cash or a receivable; the UI can show intent and status but cannot settle.
- Live animal weights and herd state that anchor the advice; the UI must read them rather than accept a typed weight.
- Buyer standing data and its pricing effects.
