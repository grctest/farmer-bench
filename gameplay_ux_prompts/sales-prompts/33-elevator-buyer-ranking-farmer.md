# Elevator buyer ranking - gameplay UX prompt

> Adapted from `prompts/sales-prompts/33-elevator-buyer-ranking-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Read the whole board like a pro: headline price is bait, but net after basis, freight and the line at the elevator is what actually pays - so you rank the buyers yourself and see the top one pay.

## Goals

- Make net revenue the ranking the player sees, with every component exposed: headline, basis, freight and wait.
- Teach that the best headline price is not always the best net.
- Make competitor activity visible when it matters: a busy rival should change the queue or the offer, and the player should see it.
- Guarantee the buyer ranked first is the one that receives the grain and pays the quoted net.
- Let the player try to type their own basis and learn that basis is engine-priced.

## Where it appears

- **Guided Farm:** the Market > Elevators board; a "rank buyers" action; the destination confirmation; the receipt.
- **Manual:** the buyer alternatives table, the basis readout and the haul destination form.
- **AI cockpit:** the model's ranked alternatives, chosen destination and realized net versus quoted net.

## Core loop

1. **Notice** the elevator board with each buyer's headline, basis, freight and queue.
2. **Rank** by net revenue and read the "why this ranks first" explanation.
3. **Choose** a destination and confirm.
4. **Haul and settle**; compare the realized net with the quoted net.
5. **Adjust** when a competitor fills a slot and the queue or basis shifts.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Rank buyers | Elevator board > Rank | Crop, quantity | Net-revenue ordering with component columns |
| Inspect offer | Buyer row | - | Basis, freight, queue and day stamp |
| Choose destination | Ranked list > Choose | Buyer | Destination locked for the load |
| Haul and settle | Booking > Haul > Settle | Truck, load | Ticket and cash at the chosen buyer |
| Refresh board | Board > Refresh | - | Updates queue and offers; changed rows are marked |

## Screens and panels

- **Elevator board:** a table per buyer with headline, basis, freight, queue, net and a rank number.
- **Why-this-rank drawer:** a waterfall from headline to net, one line per component.
- **Competitor ticker:** "Hansen Co-op took 4 loads - Riverton queue +20 min" when it really changes something.
- **Destination confirmation:** the chosen buyer, the quoted net and the day stamp.
- **Receipt comparison:** quoted net versus realized net, with any difference explained.
- **Empty state:** "No elevators buying your crop today."

## Feedback and consequences

- **Before commitment:** the full ranking, the components and the chosen destination's quoted net.
- **After commitment:** realized net, queue wait and a comparison line.
- **Warnings:** "Headline price is higher but net is lower after freight", "Basis can only be set by the market", "This board changed since you ranked it - refresh".
- **Learning recap:** "You chose #2; #1 would have netted $X more after the queue."

## Progression and unlocks

- **New player:** two buyers, headline price only, then the net column appears as a lesson.
- **Mid game:** basis, freight, queue and competitor activity.
- **Later:** more destinations, standing-based offers and AI cockpit ranking comparisons.

## Failure and recovery

- "You cannot set the basis - the market sets it." -> the field is read-only with the reason.
- "The buyer you chose is full." -> "Rank again" showing the next best.
- "Realized net differs from quoted net." -> a breakdown of why (queue, grade, fees).
- A load is never lost: if a destination rejects it, the truck keeps the grain and can reroute.

## Workers and automation

- Hauling and queueing are chores; the crew panel shows drivers and trucks.
- Automation can book the top-ranked destination, with a player-set minimum net.
- In AI mode the cockpit shows the ranked list the model saw and whether it followed it.

## Accessibility and comfort

- Keyboard path: Market > Elevators > Rank > row > Choose.
- Ranking is shown with numbers and text, not only medal colors.
- The waterfall has a table view.
- Queue minutes and money are tabular with units.
- Reduced motion disables the board shuffle animation.

## Player mental model and learnability

- **Prerequisites:** the student can read a bid, a quantity and a delivery cost.
- **Likely misconception:** the top headline price is the top buyer. Basis, freight and queue can reorder the board, and the rank column is the honest one.
- **First success:** rank buyers, open the why-this-rank waterfall, choose the top net destination and see the receipt match the quoted net.
- **Teaching order:** headline only, the net column, basis as market-set, freight, queue, competitor activity, receipt comparison.
- **Safe practice:** two buyers at first with headline only; the waterfall is read-only, so trying to type a basis only teaches the rule.

## Usability risks

- **Picking by headline** - prevention: the rank number sits beside net, not headline; recovery: the learning recap shows what #1 would have netted.
- **Trying to set a basis** - prevention: the field is read-only with "Basis can only be set by the market"; recovery: the explanation names who sets it.
- **Acting on a board that changed** - prevention: changed rows are marked after refresh; recovery: a "This board changed since you ranked it - refresh" warning before choosing.
- **Expecting quoted net to equal realized net** - prevention: the receipt compares both; recovery: a breakdown of queue, grade and fees explains the difference.

## Emotional experience and pacing

- **Before:** competitive curiosity - "who really pays best?"
- **During:** analytical pleasure in the waterfall and the rank flip.
- **After:** vindication when realized matches quoted; a fair lesson when it does not.
- **Peak and ending:** the rank reveal is the peak; the receipt comparison is the ending. Remove cynicism: the board is honest even when the headline misleads.

## Juice and feedback moments

- **Rank shuffle** (level 2): rows reorder by net with rank numbers settling; reduced motion: static sorted table; sound: none.
- **Waterfall drawer** (level 1): headline steps down to net one component at a time; reduced motion: table view; sound: none.
- **Competitor ticker** (level 2): "Hansen Co-op took 4 loads - Riverton queue +20 min" slides in when it changes something; reduced motion: static line; sound: none.
- **Receipt comparison** (level 2): quoted and realized net align with any difference explained; reduced motion: same; sound: none.

## Open questions

- Do students trust a rank column that disagrees with the headline?
- Is the competitor ticker informative or noise?
- Should the first comparison be win or loss to teach the lesson?

## Acceptance criteria

- [ ] Buyers are ranked by net revenue with headline, basis, freight and queue visible.
- [ ] The "why this rank" breakdown adds up from headline to net.
- [ ] The player cannot enter a basis or price; the reason is explained.
- [ ] Competitor activity that changes queue or price is announced where the player will see it.
- [ ] The top-ranked buyer chosen by the player is the one that receives the grain and pays.
- [ ] The receipt compares quoted and realized net with any difference explained.
- [ ] A full or rejecting buyer offers a re-rank path without losing the load.
- [ ] The result appears in the journal and inbox and links to the ticket.

## Core dependencies (out of scope)

- Basis formation, freight rates, queue throughput and competitor behavior are engine calibration and simulation.
- Which buyers exist and their receiving capacity are catalog truth.
- Standing effects on offers belong to the reputation system.
