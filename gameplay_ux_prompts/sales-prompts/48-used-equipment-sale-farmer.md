# Used equipment sale - gameplay UX prompt

> Adapted from `prompts/sales-prompts/48-used-equipment-sale-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Buy a tired tractor, fix it up, and sell it for more than you have in it - or learn that a machine bound to a field job cannot be sold out from under the work, and that a worn machine is worth less than the book says.

## Goals

- Make condition tangible: a condition meter, hours and a resale estimate that move together.
- Show book value versus resale value versus cash in hand, including the gain or loss.
- Bind machines to work orders: a machine in use cannot be listed, with a clear way out.
- Teach depreciation and repair economics: spending on repairs only pays if the resale rises more.
- Keep the sale honest: the quote comes from the engine, not from a number the player types.

## Where it appears

- **Guided Farm:** a "Machinery shed" card with machine condition badges; a "Sell machine" action on a machine; suggestion cards ("This baler is idle and low-condition - sell or repair?"); inbox sale results.
- **Manual:** Machinery > Shed > Machine detail > Sell, and the repair shop.
- **AI cockpit:** a machinery view showing the model's condition reads, repair and sale decisions.

## Core loop

1. **Notice** a machine card: condition, hours, book value, resale estimate and "in use" badge.
2. **Choose** repair, keep, or sell.
3. **Preview** the sale: condition-scaled quote, book value, gain/loss and any listing fee.
4. **Resolve** a work-order binding if the machine is in use.
5. **Confirm** the sale and see cash posted plus a gain/loss line.
6. **Check** the net-worth screen: the machine is gone from the machinery bucket, cash is up.
7. **Decide** whether to buy another machine with the proceeds.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| View machine | Machinery shed | Machine | Condition, hours, book and resale values |
| Repair machine | Machine detail > Repair | Repair option | Costs cash, raises condition and resale |
| List for sale | Machine detail > Sell | Sale channel | Shows the engine quote and gain/loss |
| Resolve work-order binding | Sale dialog | Reassign or finish job | Frees the machine for sale |
| Confirm sale | Sale dialog | - | Machine removed, cash posted, gain/loss journaled |
| Compare channels | Sale dialog | Direct / auction | Side-by-side net estimates |

- The sale channel is a radio group showing each channel's net estimate, and the machine is chosen from the shed list by name, year, hours and condition - never a machine id.
- If the machine is bound to a work order, the resolution is a picker of "finish the job" or "reassign to" another eligible machine, with the days left shown; the quote, fees, book value and gain/loss are read-only rows, so the player never types a price.

## Screens and panels

- **Machine card:** silhouette, name, year, hours, condition bar with label ("72% - good"), book value, resale estimate and a status chip (idle, in use, in repair).
- **Machine detail:** tabs Overview, Work orders, Valuation, History; the Valuation tab shows book value, full-condition value, condition-scaled resale, depreciation and the last repair.
- **Sell sheet:** quote, channel, fees, net cash, book value, gain/loss (green or red with a sign), and a confirm button.
- **Binding warning:** "This combine is on work order #231 (harvest field 7, 2 days left). Selling now cancels the job." -> buttons "Finish the job", "Reassign", "Sell anyway" (with the penalty).
- **Gain/loss receipt:** "Sold tractor #12 for $18,400 (book $21,000): loss $2,600".
- **Empty state:** "No machines yet. Visit the dealership."

## Feedback and consequences

- **Before commitment:** condition-scaled quote, gain/loss versus book, and the effect on net worth; repair cost versus resale gain.
- **After commitment:** cash delta, gain/loss journal line, net-worth change and a link to the shed.
- **Warnings:** "This machine is in use", "Selling at this condition realizes a loss", "Repairing would raise resale by more than it costs" (or the reverse).
- **Never hide:** the gain or loss, the binding to a job, or the condition scaling.
- **In-dialog receipt:** the sale ends on a receipt stage inside the dialog - machine, channel, quote, fees, net cash, book value and the gain or loss with its sign - with "Sell another" and "Done"; the net-worth change is stated on the same receipt.
- **Deal visible before commitment:** the sell sheet shows the condition-scaled quote, the channel fees, the net, the book value and the gain or loss in one block before Confirm; the repair preview beside it shows repair cost versus the resale increase, labelled estimate until the repair posts.

## Progression and unlocks

- **New player:** one machine, a simple direct sale with gain/loss shown.
- **Mid game:** condition and repairs; the auction channel unlocks.
- **Later:** depreciation planning, fleet rotation and capital-gains awareness.
- **AI cockpit:** the machinery view unlocks after the player uses AI mode.

## Failure and recovery

- "This machine is bound to work order #231. Finish or reassign it first." -> buttons as above.
- "No buyer at this condition." -> "Lower the ask through auction" or "Repair and retry".
- "The sale would leave you without a working combine for harvest." -> warning with "Sell anyway" and "Keep".
- A blocked sale leaves the shed unchanged and keeps the machine's status visible.

## Workers and automation

- The machine's work orders are listed with crew, field and remaining days.
- AI mode: the cockpit shows the model's repair-versus-sell reasoning and the realized gain/loss.

## Accessibility and comfort

- Keyboard path from the shed to the machine, sell sheet and confirm.
- Condition uses a bar plus a word plus a percentage.
- Gain and loss show a sign and a word, not only color.
- Money is tabular; hours and acres carry units.
- Reduced motion removes the shed-door animation.
- Keyboard path: the shed list, machine tabs, Valuation tab, sell sheet and Confirm are reachable by Tab in order; Escape closes the sale dialog with a discard guard and returns focus to the machine card; the binding warning's three buttons are in a logical order.
- At 360 px the sell sheet stacks quote, fees, net and gain/loss above a sticky footer, the machine tabs become a scrollable row with no page overflow, and every button is at least 44 px.
- Axe reports no serious or critical violations with the sale dialog open; the condition bar's accessible name is the word plus percentage ("good, 72%"), and gain or loss is announced with its sign and word, not only color.

## Player mental model and learnability

- **Prerequisites:** the student owns a machine, can read its condition and knows machines do field work.
- **Likely misconception:** a machine is worth its book value. Resale is condition-scaled, and a machine in use cannot simply be sold.
- **First success:** inspect an idle machine, read the sell sheet with book value versus resale, and complete a direct sale with the gain or loss journaled.
- **Teaching order:** machine card, condition and hours, book versus resale, the sell sheet, work-order binding, repair economics.
- **Safe practice:** one machine and a simple direct sale with gain/loss shown; the sell sheet previews everything before confirm.

## Usability risks

- **Selling a machine that is in use** - prevention: the "in use" badge and the binding warning list the work order and days left; recovery: Finish the job, Reassign or Sell anyway with the penalty.
- **Expecting book value as cash** - prevention: the sell sheet shows book value, resale, fees and net together; recovery: the gain/loss receipt explains the difference.
- **Repairing without checking the payoff** - prevention: the repair preview shows cost versus resale gain; recovery: the reverse case is warned too ("Selling at this condition realizes a loss").
- **Leaving harvest without a working combine** - prevention: the dependency warning before sale; recovery: "Sell anyway" and "Keep" are both offered.
- **The resale estimate read as the cash you get** - prevention: the sell sheet shows quote, fees and net together, with the estimate tag until settled; recovery: the receipt reconciles the quote to the net paid.
- **A machine in a work order shown as sellable with no reason** - prevention: the "in use" badge and the binding warning name the work order and days left on the card; recovery: finish, reassign or sell with the penalty shown.
- **Repair cost hidden behind the repair button** - prevention: the repair preview shows cost versus resale gain before confirming, and warns when it does not pay; recovery: the reverse case is stated in words.
- **The gain/loss line read as cash** - prevention: it is labelled as an accounting line beside net cash; recovery: the net-worth screen shows the machinery bucket and cash separately.

## Emotional experience and pacing

- **Before:** pride in the shed and curiosity about what a machine is worth.
- **During:** analytical haggling with yourself - repair, keep or sell.
- **After:** satisfaction if the sale beat book value; a clean lesson if it realized a loss.
- **Peak and ending:** the sell sheet quote is the peak; the gain/loss receipt and net-worth update are the ending. Remove regret: the numbers were all visible before confirm.

## Juice and feedback moments

- **Condition bar** (level 1): the bar, word and percentage move together after a repair; reduced motion: instant update; sound: none.
- **Sell sheet quote** (level 1): the engine quote appears with book value and gain/loss beside it; reduced motion: same; sound: none.
- **Sale confirm** (level 3): cash posts, the machine leaves the shed and the net-worth bucket shifts; reduced motion: static receipt; sound: an engine fading, opt-in.
- **Binding warning** (level 1): the work order card highlights with the days left; reduced motion: same; sound: none.

## Open questions

- Do students weigh repair cost against resale gain before repairing?
- Is the work-order binding better learned by a blocked sale or a penalty sale?
- Does the gain/loss line make depreciation intuitive?

## Acceptance criteria

- [ ] A student can inspect a machine, see its resale value and sell it without JSON.
- [ ] Condition visibly changes the resale quote.
- [ ] The sell sheet shows book value, resale, fees, net and gain/loss before confirmation.
- [ ] A machine in use is blocked with a clear path to free it, or an explicit penalty if sold anyway.
- [ ] Cash and net worth both reflect the sale, and the journal shows the gain/loss.
- [ ] Repair previews show cost versus resale gain.
- [ ] A failed sale leaves the shed unchanged and explains why.
- [ ] No raw tool name, JSON or machine id appears on the shed, sell sheet or receipt; machines are named by name, year and hours.
- [ ] The quote, fees, book value, net and gain or loss are read-only and shown together before Confirm.
- [ ] The condition is a word plus percentage plus bar, and it visibly scales the resale quote.
- [ ] A machine in use is blocked with a reason and a finish/reassign path, or an explicit penalty before selling anyway.
- [ ] The sale ends on an in-dialog receipt that reconciles the quote to net cash and states the gain or loss and net-worth change.
- [ ] A test names the binding rule: a machine on an active work order cannot be sold without finishing, reassigning or acknowledging the penalty.

## Core dependencies (out of scope)

- Condition, hours, book value and resale formulas are engine values; the UI displays them.
- Work-order binding and machine state come from the machinery/work-order system.
- Gain/loss accounting and the machinery NAV bucket come from the finance/scoring engines.
- Auction versus direct channel pricing depends on the market engine.
