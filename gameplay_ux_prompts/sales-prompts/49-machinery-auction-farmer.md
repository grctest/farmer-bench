# Machinery auction - gameplay UX prompt

> Adapted from `prompts/sales-prompts/49-machinery-auction-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Put a machine on the block, set a reserve you believe in, and hold your breath as the hammer comes down - or pay the relist fee and try again when the room stays quiet.

## Goals

- Make an equipment auction feel like an event with uncertainty, not a fixed-price sale.
- Show a hammer estimate and explain the factors: book value, condition, engine hours, age and market noise.
- Let the player set a reserve with guidance and understand the relist cost of being too greedy.
- Keep determinism fair: the same world seed and the same choices give the same result, so a retry is a lesson, not a slot machine.
- Settle the hammer price to cash and remove the machine from the shed.

## Where it appears

- **Guided Farm:** an "Equipment auction" card on the Market board when a sale is scheduled; a consign action on a machine; the hammer reveal; inbox settlement.
- **Manual:** Market > Machinery auction, and the machine detail.
- **AI cockpit:** an auction view with the model's listing, reserve and outcome.

## Core loop

1. **Notice** the next auction and its lot list.
2. **Choose** a machine and read the hammer estimate with factors.
3. **Set** a reserve with the guidance band and see the relist cost.
4. **Consign** and pay the listing fee.
5. **Watch** the hammer reveal: sold at or above reserve, or passed.
6. **See** the settlement: hammer, commission, net, and machine removed.
7. **Handle a passed lot:** relist (fee again) or withdraw.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open auction | Auction card | - | Lots, dates, hammer estimates |
| Consign machine | Machine detail or Auction | Machine, reserve | Machine enters the auction with a listing fee |
| Read hammer estimate | Consignment dialog | - | Estimate range with factor breakdown |
| Set reserve | Consignment dialog | Reserve | Guidance and pass risk shown |
| Attend / reveal | Auction screen | - | Hammer result |
| Settle | Results | - | Cash posted, machine removed |
| Relist | Passed-lot card | Next auction | Pays the relist fee, re-enters |

## Screens and panels

- **Auction board:** upcoming equipment auctions with lot cards (machine, hours, condition, estimate range).
- **Consignment dialog:** machine summary, hammer estimate with factor rows (book, condition, hours, age, market noise as an uncertainty band), reserve slider with a guidance note ("At this reserve, similar machines sold 7 of 10 times"), listing fee and relist fee.
- **Hammer reveal:** a lot card that flips to the result - sold price and buyer, or "PASSED" - with a one-line cause ("Reserve $24,000 was above the top bid $22,500").
- **Settlement ticket:** hammer, commission, net, and the machine's removal from the shed.
- **Passed-lot card:** reserve, top bid, relist cost and the next auction date.
- **Empty state:** "No equipment auction scheduled. Direct sales are available in the shed."

## Feedback and consequences

- **Before commitment:** the estimate range, the factors, the reserve guidance, the listing fee and the relist cost.
- **After commitment:** journal line ("Sold baler #7 at auction: hammer $23,000, commission $1,150, net $21,850") or ("Lot passed: reserve $24,000, top bid $22,500, relist fee $300").
- **Warnings:** "Your reserve is above the estimate range", "This machine is bound to a work order".
- **Never hide:** the estimate range, the fees, or the fact that a passed lot costs money.

## Progression and unlocks

- **New player:** a single-lot auction with a suggested reserve and a guaranteed sale.
- **Mid game:** multiple lots, reserve strategy and the relist decision.
- **Later:** premium auctions, collector machines and seasonal demand.
- **AI cockpit:** the auction view unlocks after the player uses AI mode.

## Failure and recovery

- "The lot passed. Reserve $24,000, top bid $22,500. Relisting costs $300." -> buttons "Relist at $22,000" and "Withdraw".
- "This machine is in use on a work order." -> "Reassign" or "Finish the job".
- "No auction for this machine class until day 230." -> "Sell directly" or "Wait".
- The passed lot stays in the inbox with its numbers until relisted or withdrawn.

## Workers and automation

- Hauling the machine to the auction yard is a work order; the crew panel shows it.
- AI mode: the cockpit shows the model's reserve reasoning and the outcome, so a student can judge it.

## Accessibility and comfort

- Keyboard path from the auction board to consignment and results.
- The estimate is a range with text ("$20,000-$25,000, most likely $22,500"); the factors are a table.
- The reveal can be skipped; reduced motion removes the hammer animation.
- Results state "sold" or "passed" in words.
- Prices are tabular with units.

## Player mental model and learnability

- **Prerequisites:** the student has seen a machine's hours and condition on its detail card and knows the shed also offers direct sales.
- **Likely misconception:** the reserve is the price you will get. It is only the floor, so the slider must say "reserve = minimum, not estimate" and the reveal can land above it or pass.
- **First success:** consign one baler in the guided single-lot auction, accept the suggested reserve and see the hammer clear above it.
- **Teaching order:** read the hammer estimate and its factor rows, set a reserve, pay the listing fee, read the hammer reveal, then decide whether to relist a passed lot.
- **Safe practice:** the guided first auction has a guaranteed sale, so the reserve and fee loop is learned before a real pass costs $300.

## Usability risks

- **Setting the reserve above the estimate band by accident** - prevention: the slider marks the guidance band and warns "Your reserve is above the estimate range"; recovery: the dialog shows pass risk and the suggested reserve before the listing fee is charged.
- **Forgetting a passed lot still costs money** - prevention: the relist fee is on the consignment form and the passed-lot card; recovery: "Relist at $22,000" or "Withdraw" keeps the machine and the numbers in the inbox.
- **Consigning a machine that is bound to a work order** - prevention: the machine picker greys out bound machines with "in use on a work order"; recovery: "Reassign" or "Finish the job" links from the warning.
- **Mistaking the estimate for a guaranteed hammer** - prevention: the estimate is a labeled range ("$20,000-$25,000, most likely $22,500") with a market-noise row; recovery: the settlement ticket shows hammer, commission and net against the range.

## Emotional experience and pacing

- **Before:** nervous optimism while studying the estimate and choosing a reserve.
- **During:** held breath at the hammer reveal, with the top bid visible as it climbs.
- **After:** vindication when it sells above reserve; a sting, not a shrug, when it passes.
- **Peak and ending:** the hammer dropping is the peak; the settlement ticket - hammer, commission, net - is the ending. Remove any feeling that the result was random.

## Juice and feedback moments

- **Hammer reveal** (level 3): the lot card flips and the price ticks to the final hammer with a "SOLD" stamp; reduced motion: instant card swap with the result text; sound: single gavel knock, opt-in.
- **Reserve slider** (level 1): the guidance band shades and the pass-risk note updates live as the slider moves; reduced motion: same; sound: none.
- **Passed lot** (level 2): the card settles to "PASSED" with the reserve and top bid shown side by side; reduced motion: static card; sound: none.
- **Settlement ticket** (level 2): the net line counts down from the hammer as commission is subtracted; reduced motion: final net with commission highlighted; sound: register chime, opt-in.

## Open questions

- Is a guaranteed first auction better for learning, or does it teach a false expectation about pass rates?
- Should reserve guidance be a number band or a "7 of 10 similar machines sold at this reserve" sentence, or both?
- Do students understand commission and relist fees better from the ticket or from a pre-consignment fee total?

## Acceptance criteria

- [ ] A student can consign a machine, set a reserve and read the outcome without JSON.
- [ ] The hammer estimate explains its factors and shows uncertainty.
- [ ] A reserve-met lot settles to cash and removes the machine from the shed.
- [ ] A passed lot charges the relist fee only when the player relists, and keeps the machine.
- [ ] The same seed and the same choices produce the same hammer on retry.
- [ ] The settlement ticket reconciles to the hammer minus commission.
- [ ] A bound machine is blocked or warned before consignment.

## Core dependencies (out of scope)

- Hammer formation from book, condition, hours, age and seeded noise is engine logic; the UI shows an estimate range.
- Commission, listing and relist fees are catalog/engine values.
- Work-order binding comes from the machinery system.
- Auction scheduling and buyer demand come from the market calendar.
