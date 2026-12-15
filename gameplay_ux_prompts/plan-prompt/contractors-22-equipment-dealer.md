# The equipment dealer - gameplay UX prompt

> Adapted from `prompts/plan-prompt/contractors-22-equipment-dealer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The student walks into a machinery dealership where the salesperson is friendly, knowledgeable and also paid when you buy: the fun is learning to separate good advice from a good sales pitch, and to plan a machine purchase around delivery time, financing and the work window it has to hit.

## Goals

- Teach the machine-buying decision end to end: advice, quote, new versus used, options, financing, delivery and repair.
- Make the seller conflict visible at the moment of choice, without making the dealer useless or evil.
- Teach lead time as a planning constraint: a new machine can take weeks, a used machine is here now with a condition and hours history.
- Make the loan real: principal, rate, term, monthly or per-season payment and total interest.
- Make auction, relist and repair costs explicit before the player commits.
- Reward the player who asks for a quote, compares, and buys before the work window closes.

## Where it appears

- **Guided Farm:** the Shop's Machinery tab, the dealer card in the Advisors section, the field card's "machine unavailable" suggestion and the equipment purchase checklist.
- **Manual:** the dealer showroom panel, the quote builder, the financing calculator, the repair bay and the action palette entries for request advice, request quote, buy, finance, repair and cancel.
- **AI cockpit:** an Equipment Dealer job card showing the advice, the quote, the conflict badge and the model's purchase reasoning.

## Core loop

1. **Notice.** A work order is waiting on a machine, or the Shop shows a machine the player will need next season.
2. **Choose.** The player opens the dealer, reads the advice with its accuracy and bias shown, and builds a quote for a new or used machine.
3. **Confirm.** The quote card shows price, options, calibration kit, delivery date, loan cost and auction/relist terms before purchase.
4. **See.** The order tracker shows the lead-time calendar and the machine arrives, binds to work orders and appears in the equipment list.
5. **Do next.** The player schedules the machine, books a repair if needed, and reviews whether the purchase paid for itself.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Ask the dealer for advice | Dealer panel → Advice | Topic (machine type, new vs used, repair) | Advice card with accuracy, bias, seller-conflict badge and owner-hours cost |
| Request a quote | Dealer panel → Quote | Machine, new/used, options, kit | Itemized quote with delivery estimate and fees |
| Compare new vs used | Quote → Compare | Two quotes | Price, condition, hours, warranty and delivery side by side |
| Configure options | Quote → Options | Factory options, calibration kit | Price delta and what each option changes |
| Finance | Quote → Finance | Down payment, term | Payment schedule, total interest and cash-flow preview |
| Place the order | Quote → Buy | Confirmation | Order tracker entry and cash/loan settlement preview |
| Track delivery | Shop → Orders | none | Calendar with delivery date and work-window overlap |
| Request repair | Dealer panel → Repair bay | Machine, fault | Repair quote, downtime estimate and loan/repair alternatives |
| Cancel or relist | Order tracker → Manage | Order, reason | Cancellation terms, auction or relist fee and refund preview |
| Sell at auction | Auction tab | Machine, reserve | Expected range, fees and net proceeds |

- **Quote builder controls:** machine is a picker of showroom cards; options and kit are checkboxes with a dollar delta each; the down payment is a bounded whole-dollar number (0 to the machine price, step 500) and the term a select of the offered terms; every line shows its unit and the total updates live.
- **Pickers over ids:** machines, orders and fault codes are chosen by name and tier ("Row-crop combine, Tier 2, used - 1,420 hours"), with the machine id only in a hover title.
- **Money formatting:** price, fees, payments and interest are dollars with grouped digits; the rate is labelled "% APR" and the reserve is a dollar number with the expected range shown beside it.

## Screens and panels

- **Dealer showroom.** New and used machine cards with price, tier, lead time, condition, hours and a short "good for" line.
- **Advice card.** The dealer's recommendation in plain language, with an "accuracy: fair, may lean toward what it sells" badge and a one-tap "get a second opinion" link to the other advisors.
- **Quote builder.** A line-item sheet: machine, options, calibration kit, delivery, auction/relist terms and the loan. Every line is editable and removable, and the total updates live.
- **New vs used comparison.** Delivery timeline, condition, hours, expected repair cost and warranty side by side.
- **Financing calculator.** Down payment, rate, term and a chart of payments and remaining balance with total interest called out.
- **Order tracker.** A timeline from order to delivery, with the work window it must hit and a warning if it will miss.
- **Repair bay.** Machine health, fault list, repair quote, downtime and a "repair versus replace" hint.
- **Auction tab.** Consignment terms, expected sale range, fees and net.
- **Empty states.** "No quote yet" explains how to build one; "No orders in progress" points to the showroom.

## Feedback and consequences

- Before any purchase: the full quote, the delivery date, the work-window overlap, the loan total and the cancellation terms.
- The seller conflict is shown as a badge on every advice card, with a short explanation and a link to a non-selling source.
- Advice quality is presented as a band, not a false promise: "usually right, sometimes optimistic."
- A late delivery is visible as a missed work window with the cost of hiring a contractor as an alternative.
- Auction/relist fees are shown before the player lists or cancels, never as a surprise deduction.
- Every machine purchase appears in the ledger and NAV with its loan liability.
- **Order receipt:** placing an order ends in an in-dialog receipt - machine, options, total, delivery date, loan payment and total interest - with "Track delivery" and "Done".
- **Deal before commitment:** the quote card is the deal: price, options, kit, delivery date against the work window, loan payment and interest, and auction/relist terms are all visible before "Place the order" is enabled.

## Progression and unlocks

- The dealer appears after the first machine breakdown or the first work order that needs a machine the farm lacks.
- Used machines unlock after the first new-machine purchase, as a cheaper but riskier option.
- Financing unlocks when the player has a positive credit standing or a first profitable season.
- Factory options and calibration kits unlock with the precision-agriculture lesson.
- The auction tab unlocks after the first machine sale or upgrade.

## Failure and recovery

- **Not enough cash:** the dialog offers financing, a cheaper used machine or cancelling, with no silent negative balance.
- **Order too late for the window:** a warning with the contractor alternative and a cancel option before delivery.
- **Wrong machine for the job:** the work order card names the missing capability and links to the right dealer category.
- **Failed repair or repeat fault:** the repair bay shows the diagnosis, the cost so far and the replace option.
- **Duplicate order:** a plain message and no double charge.
- **Cancellation:** the fee and refund are shown before confirmation.

## Workers and automation

- The dealer relationship can be delegated to a foreman duty "handle machinery quotes" with a spend limit and an approval step.
- Automation can alert when a machine's condition falls below a threshold or a work window is approaching without a machine.
- The AI cockpit can run a "buy, finance or hire" job that compares the three options.

## Accessibility and comfort

- Quotes are tables with labeled columns and a spoken total; the financing chart has a table alternative.
- Conflict and accuracy badges use icon + text, not color alone.
- All money is formatted with the unit and grouped digits; percentages are labeled.
- The purchase flow is fully keyboard operable with a visible focus ring and a confirmation step.
- The quote builder is keyboard operable end to end: focus starts on the machine picker, line items are addable and removable by keyboard, the confirm dialog traps focus and returns it to the quote, and Escape closes with a discard guard.
- At 360 px the showroom cards, quote line items and comparison table stack in one column with no horizontal overflow; the financing chart has a table fallback; stepper and checkbox targets are 44 px.
- Axe reports no serious or critical violations on the showroom and the quote with its confirm step open; "Place the order" reads exactly as the button's accessible name.

## Player mental model and learnability

- **Prerequisites:** the student knows a work order needs a machine and that machines cost money.
- **Likely misconception:** "the dealer's advice is neutral." The salesperson is paid when you buy, so every advice card carries the accuracy and seller-conflict badge with a second-opinion link.
- **First success:** request a quote, compare new versus used, and see the delivery date against the work window before buying.
- **Teaching order:** advice and conflict, quote building, new versus used, financing, then delivery and repair.
- **Safe practice:** the quote builder is editable and removable line by line, so a student can explore configurations before placing an order.

## Usability risks

- **Trusting advice as objective** - prevention: the conflict badge and accuracy band appear on every advice card; recovery: a one-tap second opinion goes to another advisor.
- **Buying a machine that arrives after the work window** - prevention: the order tracker overlays the work window and warns if it will be missed; recovery: the contractor alternative and a cancel option are offered before delivery.
- **Not seeing the true loan cost** - prevention: the financing calculator shows payment, term and total interest before commitment; recovery: the quote total includes the loan line and can be recalculated.
- **Surprise auction or relist fees** - prevention: auction and relist terms sit in the quote and the manage dialog; recovery: the net proceeds preview shows fees before listing.
- **A financing option hidden behind a disabled button** - prevention: when financing is locked, the quote says why in text ("financing opens after a profitable season") and still offers used or cancel; recovery: the reason links to the credit standing that unlocks it.
- **The loan payment mistaken for the machine's cost** - prevention: the quote shows price, loan payment and total interest as separate labelled lines; recovery: the receipt restates all three on settlement.

## Emotional experience and pacing

- **Before:** need - a machine is missing and a window is approaching.
- **During:** deliberate comparison, with friendly sales pressure and honest badges in tension.
- **After:** justified confidence when the machine arrives in time, or a lesson when the window was missed.
- **Peak and ending:** the new-versus-used comparison resolving into a choice is the peak; the delivered machine bound to work orders is the ending. Remove the feeling that the dealer is either a villain or a friend.

## Juice and feedback moments

- **Quote total updates** (level 1): line items add and remove with the total recalculating live; reduced motion: instant total; sound: none.
- **Financing preview** (level 1): the payment chart and total interest settle as down payment and term change; reduced motion: table only; sound: none.
- **Order delivered** (level 3): the machine appears in the equipment list and binds to work orders; reduced motion: final list entry; sound: engine start, opt-in.
- **Work-window warning** (level 2): the tracker flags a late delivery in amber with the contractor alternative; reduced motion: static flag; sound: none.

## Open questions

- Do students trust the conflict badge, or does it read as flavour text?
- Is the used-machine trade-off (here now, unknown condition) clearer than the new-machine lead time?
- Should financing be the default when cash is short, or always an explicit choice?

## Acceptance criteria

- [ ] A student can request advice, build a quote, compare new versus used and see delivery time before buying.
- [ ] The seller conflict is visible on every advice card, with a path to a second opinion.
- [ ] The loan preview shows payment, term and total interest before commitment.
- [ ] A delivery that misses the work window is warned about, with an alternative.
- [ ] Auction, relist and repair fees are shown before they are charged.
- [ ] Every purchase appears in the ledger and NAV, with the loan as a liability.
- [ ] A cancelled or duplicate order never mints money.
- [ ] Every irreversible action has a preview and a confirmation.
- [ ] No raw tool name, machine id or JSON appears on the showroom; ids live only in hover titles.
- [ ] The quote total, loan payment and total interest are distinct labelled dollar lines before the order is placed.
- [ ] The order receipt lists the machine, total, delivery date and loan cost and stays until dismissed.
- [ ] A locked financing option explains itself in text and keeps used and cancel available.
- [ ] A 360 px render of the quote has no horizontal overflow, and axe reports no serious or critical violations with the confirm step open.

## Core dependencies (out of scope)

- The machine catalog, tier lead times, used-machine condition and repair cost model.
- The advice accuracy/bias draw and the conflict representation.
- The equipment-loan pricing and settlement engine.
- Auction/relist fee rules and the scheduler's work-order binding.
