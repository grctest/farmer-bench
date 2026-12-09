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

## Acceptance criteria

- [ ] The patronage split shows the cash half and equity half separately with their notes.
- [ ] Equity is clearly labeled as not cash and shows its value after the haircut.
- [ ] A capital call has a due date, amount and consequence before it is paid.
- [ ] Paying a call removes cash and updates the equity balance.
- [ ] A co-op failure writes down equity and reduces net worth visibly.
- [ ] The player can see co-op health before delivering or paying.
- [ ] Every posting appears in the passbook and the journal.
- [ ] The result is inspectable from the co-op card.

## Core dependencies (out of scope)

- Patronage rates, the cash/equity split, the NAV haircut and capital-call policy are engine calibration.
- Co-op failure probability and write-down rules belong to the co-op system.
- Tax treatment of the cash half is a finance-system rule the UI merely labels.
