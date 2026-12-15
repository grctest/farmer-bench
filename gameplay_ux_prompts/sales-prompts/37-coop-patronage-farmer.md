# Co-op patronage and member equity - gameplay UX prompt

> Adapted from `prompts/sales-prompts/37-coop-patronage-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Be part of something bigger than your farm: deliver to your co-op, share in its profits, and own a little of it - while remembering that equity is not cash and a bad year at the co-op can write it down.

## Goals

- Make patronage understandable: half paid in cash (taxable now) and half kept as member equity with a haircut in net worth.
- Make the equity half tangible: a balance that grows with patronage and shrinks with a capital call or a co-op failure.
- Make capital calls a real obligation with a due date and consequences.
- Show the co-op's health so the player can judge whether to stay, deliver more or exit.
- Keep every posting visible in cash, equity and net worth.

## Where it appears

- **Guided Farm:** a Co-op card; the patronage distribution card; an equity passbook; a capital call notice; a co-op failure event card.
- **Manual:** the co-op membership panel, the delivery record and the equity ledger.
- **AI cockpit:** the model's deliveries to the co-op, patronage postings, capital-call payments and the write-down.

## Core loop

1. **Notice** the Co-op card: membership, equity balance, projected patronage and any call due.
2. **Choose** to deliver grain, pay a capital call or hold.
3. **Confirm** the delivery or payment with the cash and equity preview.
4. **See** the patronage split post: cash half to cash, equity half to the passbook with a haircut note.
5. **React** to a failure: read the write-down, see net worth fall, plan around it.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Join co-op | Co-op card > Join | Co-op | Membership and equity account open |
| Deliver to co-op | Co-op card > Deliver | Lot, quantity | Delivery recorded; patronage accrues |
| Collect patronage | Distribution card > Collect | - | Half cash, half equity posted |
| Pay capital call | Call notice > Pay | Amount | Cash leaves; equity balance adjusts |
| View equity | Passbook | - | Balance, haircut value and history |

- The capital-call amount is a bounded currency field (minimum one unit, maximum the unpaid call balance, default the full amount) with the balance remaining after payment shown beside it as it changes; the co-op and the call are chosen from pickers by name and due date, never a co-op id.

## Screens and panels

- **Co-op card:** name, membership since, equity balance, health badge, next distribution and call due date.
- **Distribution card:** gross patronage, cash half (with a "taxable now" note), equity half (with a "counts at X% in net worth" note) and the total.
- **Equity passbook:** date, event (patronage, capital call, write-down), amount and balance.
- **Capital call notice:** amount, due date, consequences of missing it and a pay button.
- **Failure card:** what happened, equity written down, NAV impact and a survivor note.
- **Empty state:** "You are not a member of a co-op. Visit the Co-op office to join."

## Feedback and consequences

- **Before commitment:** delivery value, projected patronage share, capital call amount and the after-net-worth.
- **After commitment:** cash posting, equity posting, passbook entry, journal and inbox.
- **Warnings:** "This call is due in 3 days", "Missing it may forfeit your equity", "The co-op is under financial stress - equity may be written down", "The cash half is taxable this year".
- **In-dialog receipt:** collecting patronage or paying a call ends on a receipt stage inside the dialog - the cash posting, the equity posting after the haircut, the passbook balance before -> after - with "Do another delivery" and "Done"; it does not close into a toast.
- **Deal visible before commitment:** the distribution review shows gross patronage, the cash half, the equity half at its net-worth value, and net worth before -> after in one block before Collect; the call dialog shows the amount, the due date and after-net-worth before Pay.

## Progression and unlocks

- **New player:** join after the first harvest; a simple "deliver and get paid half in cash" lesson.
- **Mid game:** capital calls and the equity haircut.
- **Later:** co-op failure, patronage history and AI cockpit comparison of co-op versus open market sales.

## Failure and recovery

- "You cannot pay this capital call." -> options: sell grain, take a loan or accept forfeiture with the consequence stated.
- "The co-op failed; your equity was written down." -> the passbook shows the loss and the farmer's remaining position.
- "Your membership is suspended for unpaid calls." -> what it blocks and how to reinstate.
- The player is never shown equity as spendable cash: the UI labels it "equity - not cash" everywhere.

## Workers and automation

- Hauling to the co-op is a chore; the crew panel shows it.
- Automation can schedule deliveries, but the player decides on capital calls.
- In AI mode the cockpit shows the model's co-op deliveries and the equity it accumulated or lost.

## Accessibility and comfort

- Keyboard path: Co-op card > Deliver/Passbook/Call > confirm.
- Cash and equity use distinct icons and labels, not just color.
- Amounts are tabular with currency; the passbook is a real table.
- The failure event is stated in plain sentences.
- Reduced motion disables the equity bar animation.
- At 360 px the distribution card and the passbook stack without horizontal overflow (the passbook scrolls its own table region, not the page), and the Pay and Collect buttons are at least 44 px.
- Axe reports no serious or critical violations with the call dialog open; the cash half and equity half have accessible names that match their visible labels ("Cash half - taxable now", "Equity half - counts at 70% in net worth"), and the split is announced in words, not only as two colored figures.

## Player mental model and learnability

- **Prerequisites:** the student has harvested grain and can read a cash journal.
- **Likely misconception:** equity is money in the bank. It is not cash: it counts at a haircut in net worth and can be written down.
- **First success:** deliver to the co-op, collect patronage, and see half post as cash (taxable now) and half as equity in the passbook.
- **Teaching order:** membership, delivery and patronage, the cash/equity split, the haircut, capital calls, co-op failure and write-down.
- **Safe practice:** join after the first harvest with a "deliver and get paid half in cash" lesson; paying a call is previewed with after-net-worth before confirming.

## Usability risks

- **Spending equity as if it were cash** - prevention: "equity - not cash" is labeled everywhere, with a distinct icon; recovery: the passbook shows the haircut value beside the balance.
- **Missing a capital call** - prevention: the call notice shows the due date and the consequence of missing it; recovery: the failure path offers sell grain, take a loan or accept forfeiture with the consequence stated.
- **Being surprised by a write-down** - prevention: the co-op health badge shows financial stress before the failure; recovery: the failure card shows the written-down amount and the NAV impact.
- **Reading the cash half as tax-free** - prevention: "taxable now" note on the distribution card; recovery: the passbook and journal repeat the split.
- **A Collect button disabled because nothing is distributed yet** - prevention: the card says "No distribution yet - next one day 240" instead of a greyed button with no reason; recovery: the button appears when a distribution posts.
- **The equity half read as its full balance in net worth** - prevention: the passbook shows the balance and the haircut value side by side, each labelled; recovery: the distribution receipt repeats "counts at X% in net worth".
- **The failure card's written-down amount read as zero equity** - prevention: it shows the remaining position, not only the loss; recovery: the passbook keeps the full pre- and post-write-down history.

## Emotional experience and pacing

- **Before:** belonging and optimism about shared profits.
- **During:** reassurance as patronage accrues; a planning decision at a capital call.
- **After:** satisfaction on a distribution; a sober but fair moment on a write-down.
- **Peak and ending:** the distribution card is the peak; the passbook after a failure is the ending. Remove betrayal: the health badge warned.

## Juice and feedback moments

- **Patronage distribution** (level 3): the cash half drops to cash and the equity half slides into the passbook; reduced motion: two static postings; sound: a coin and a soft clink, opt-in.
- **Equity passbook entry** (level 1): a new row appends with the balance updated; reduced motion: same; sound: none.
- **Capital call notice** (level 2): the notice arrives with due date and amount; reduced motion: static notice; sound: none.
- **Co-op failure** (level 2): the equity bar shrinks in muted tones, not alarm red, with the NAV impact; reduced motion: static numbers; sound: none.

## Open questions

- Do students grasp the haircut before they see it in net worth?
- Is a capital call better as a surprise obligation or a previewed one?
- Does the failure event teach more than a smooth year, and should it be scripted?

## Acceptance criteria

- [ ] The patronage split shows the cash half and equity half separately with their notes.
- [ ] Equity is clearly labeled as not cash and shows its value after the haircut.
- [ ] A capital call has a due date, amount and consequence before it is paid.
- [ ] Paying a call removes cash and updates the equity balance.
- [ ] A co-op failure writes down equity and reduces net worth visibly.
- [ ] The player can see co-op health before delivering or paying.
- [ ] Every posting appears in the passbook and the journal.
- [ ] The result is inspectable from the co-op card.
- [ ] No raw tool name, JSON or co-op id appears on the co-op card, distribution card or passbook; the co-op is named, and equity is labelled "equity - not cash" everywhere it appears.
- [ ] The call amount is bounded by the unpaid balance, defaults to the full call, and shows the balance remaining after payment before Pay is enabled.
- [ ] The distribution review shows the cash half, the equity half at its net-worth value, and net worth before -> after before Collect.
- [ ] Collecting or paying ends on an in-dialog receipt that reconciles to the preview, and the same posting cannot be collected twice.
- [ ] A test names the haircut behaviour: the net-worth contribution of equity equals balance x published haircut, never the full balance.

## Core dependencies (out of scope)

- Patronage rates, the cash/equity split, the NAV haircut and capital-call policy are engine calibration.
- Co-op failure probability and write-down rules belong to the co-op system.
- Tax treatment of the cash half is a finance-system rule the UI merely labels.
