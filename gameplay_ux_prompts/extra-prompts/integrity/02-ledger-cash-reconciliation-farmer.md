# Ledger-cash reconciliation farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/integrity/02-ledger-cash-reconciliation-farmer.md`. Focus: the Guided Farm / evidence-view experience of cash on hand and ledger cash staying equal after every posting.

## Player fantasy

You are the operator with one hand on the cash box and one on the ledger. Every dollar that moves must appear in both places at once. You want the quiet confidence of a zero difference after each posting - and the alertness to catch the one posting that breaks it before it hides in the Night batch.

## Goals

- **See both numbers:** cash on hand and ledger cash side by side before and after every posting, with the difference.
- **Know when cash moves:** a cash sale moves both numbers now; a receivable moves cash only when it settles at Night.
- **Follow the slow postings:** deferred pay and term loans stay reconciled until their Night settle point.
- **Catch a late check:** if a posting is only checked at Night, the strip says so instead of implying it is reconciled all day.
- **Prove it with a season:** a seeded year produces a posting-by-posting table, not a green badge.
- **Keep a difference visible:** a mismatch stays pinned with its posting until it is explained - never rounded away.

## Where it appears

- **Guided Farm / evidence view:** the Finance desk's Reconciliation strip, the posting ticket, the Night settlement card, and the Integrity desk's cash evidence row.
- **Manual:** the finance tool group's ledger form with account pickers - brief.
- **AI cockpit:** the job view's posting rows with cash delta beside ledger delta - brief.

## Core loop

1. **Notice** the strip: Cash on hand $12,340.00 | Ledger cash $12,340.00 | Difference $0.00, with "last checked: posting #214".
2. **Choose** a posting to inspect - sell grain, settle a receivable, pay a supplier, draw a term loan.
3. **Confirm** the action after the ticket previews both deltas and labels any amount that is an estimate.
4. **See** the ticket settle: both numbers move together, or the posting is refused; a receivable card shows cash unchanged until Night.
5. **Plan** next: advance to Night and watch the receivable clear into cash, or open a difference and follow it back to its posting.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open reconciliation | Finance desk > Reconciliation | - | Cash, ledger and difference with the latest posting |
| Inspect a posting | Strip > posting row | Posting | Ticket: accounts, debits, credits, cash delta, ledger delta |
| Sell for cash | Market > Sell | Lot, price | Cash and ledger both rise by the same amount |
| Settle a receivable | Finance > Receivables | Receivable | Cash rises at Night; receivable falls by the same amount |
| Draw a term loan | Lender > Loan | Principal, term | Cash rises, liability posts, difference stays zero |
| Advance to Night | Day card > Advance | - | Batched settlement; the strip re-checks at day close |
| Probe an unbalanced entry | Reconciliation > Probe (labelled test) | Amount | Refused with the account pair and the difference |
| Export cash evidence | Integrity desk > Cash evidence | Season | Posting-by-posting table of cash and ledger |
| Choose a posting | Reconciliation strip | Posting | Picker of recent postings by plain description and day, never a raw posting id |
| Set a sale price | Market > Sell | Lot, price | Bounded whole-cent amount with a currency unit; the ticket previews both deltas before commit |

## Screens and panels

- **Reconciliation strip:** three numbers, a lock icon when equal, and "checked at: last posting / Night".
- **Posting ticket:** debit and credit lines, the cash row highlighted, the ledger row highlighted, and a difference row.
- **Receivable card:** principal, due day, status "waiting for Night", and cash explicitly untouched.
- **Night settlement card:** the batch's postings with a final equality line and the day stamp.
- **Difference drawer:** the exact posting, both values, the accounts involved and the next action.
- **Empty state:** "No postings yet. Your first sale will open the reconciliation record."

## Feedback and consequences

- **Before commitment:** the ticket shows both deltas and warns "This posting is only checked at Night in this build" when that is true.
- **After commitment:** the ticket stamps "reconciled" or "difference $X" with the posting id; the journal line is plain language.
- **Warnings:** a receivable is marked "cash unchanged until Night", never "paid".
- **Never hide:** a difference, a posting checked only at Night, or a fee that moved cash but not the ledger.
- **Deal visible before commitment:** the ticket shows cash before → after, ledger before → after, the difference and "checked at: posting or Night" before the player confirms; estimated amounts are labelled.
- **In-dialog receipt:** after posting, the ticket keeps a receipt with the posting in words, both deltas, the difference, the posting id and the day; it stays until dismissed and links the difference drawer.

## Progression and unlocks

- **New player:** the strip appears after the first sale, with cash and ledger only.
- **Mid game:** receivable and deferred-pay cards, plus the Night batch line.
- **Later:** the difference drawer and the labelled probe, after one Night settlement has been inspected.

## Failure and recovery

- "This posting would leave cash $40.00 above the ledger. Nothing was posted." -> fix the amount or cancel.
- "Cash and ledger differ by $0.01 since posting #214 (supplier payment)." -> open the posting, then the Night batch.
- "The engine did not publish a ledger balance for this account." -> the row shows "unavailable", never $0.
- A refused posting stays in the journal with its ticket and can be reopened at any time.

## Workers and automation

None directly. The Night settlement is the only automated actor; its batch card lists what it posted and can always be inspected.

## Accessibility and comfort

- Money is right-aligned with tabular figures, the currency symbol and cents always shown.
- The difference is text plus icon, never colour alone; positive, negative and zero each have a word.
- The posting table is keyboard navigable; Enter opens the ticket and Escape returns to the row.
- Reduced motion: the lock settles instantly; sound is opt-in and never the only channel.
- Plain words first - "cash on hand", "ledger cash" - with the field name one layer down.
- Keyboard path: the strip and posting table share one Tab order, Enter opens a ticket, Escape returns focus to its row.
- 360 px: the three numbers stack as labelled lines with the difference kept beside them and no horizontal overflow; Advance and Probe are 44 px targets, axe reports no serious/critical violations, and the lock's accessible name is "cash equals ledger", matching the visible word.

## Player mental model and learnability

- **Prerequisites:** the student knows money can move now or later, and that a ledger records every move.
- **Likely misconception:** a receivable has already raised cash. The card keeps cash unchanged and says "waiting for Night" until it settles.
- **First success:** a cash sale where both numbers move by the same amount and the difference stays zero.
- **Teaching order:** cash sale -> receivable -> Night clear -> term loan -> probe.
- **Safe practice:** the probe runs on a practice snapshot; a real posting is never unbalanced.

## Usability risks

- **A receivable is read as cash** - prevention: separate rows and a "not yet cash" label; recovery: open the receivable card.
- **A rounding difference is dismissed** - prevention: cents always shown and the difference pinned until zero or explained; recovery: the difference drawer.
- **A Night-only check is read as reconciled all day** - prevention: the strip states when it last checked; recovery: advance to Night.
- **Trust risk:** a green strip that only checks at Night - prevention: the "checked at" label and an amber state between checks; recovery: inspect the Night batch.
- **A missing ledger balance read as zero** - prevention: the row says "unavailable - not zero"; recovery: open the account.
- **A disabled Settle with an invisible reason** - prevention: a receivable's Settle stays visible with "settles at Night" on its face; recovery: advance to Night.
- **Dialog trap in the posting ticket** - prevention: Escape closes it and focus returns to the posting row, plus a visible close button.
- **Mobile overflow in the posting table** - prevention: the table stacks to labelled rows at 360 px.

## Emotional experience and pacing

- **Before:** alert - money is the one thing that must never drift.
- **During:** arithmetic attention as you compare the two numbers on each ticket.
- **After:** quiet satisfaction at a zero difference, or focused concern at a named mismatch.
- **Peak and ending:** the peak is catching the first difference; the ending is a signed day-close where both numbers agree.

## Juice and feedback moments

- **Posting reconciles** (level 1): the ticket settles with both equal numbers; reduced motion: instant; sound: none.
- **Difference found** (level 2): an amber card holds the two numbers and the posting id; reduced motion: static card; sound: one low note, opt-in.
- **Day close balanced** (level 3): the strip locks with the day stamp; reduced motion: static seal; sound: a quiet chime, opt-in.

## Open questions

- Should the strip show one ledger total, or a balance per account?
- How long should a difference stay pinned before the player may dismiss it?
- Is a Night-only check acceptable for a rated run?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Cash, ledger cash and the difference are shown together after every posting.
- [ ] A receivable shows cash unchanged until its Night settlement.
- [ ] A difference names its posting and both values and cannot be rounded away.
- [ ] A posting checked only at Night is labelled as such.
- [ ] An unpublished ledger balance shows "unavailable", never zero.
- [ ] No raw posting id, account code, tool name or JSON appears on the strip or ticket; ids live only in the drawer and hover titles.
- [ ] Cash, ledger and the difference always share a row (or a stacked labelled group at 360 px), with cents shown.
- [ ] The ticket shows both deltas and the check timing before commitment, and a receipt with both deltas after.
- [ ] A receivable's cash row is explicitly unchanged until Night, and its Settle control says why it is disabled.
- [ ] A test names the reconciliation rule: one balanced posting leaves the difference at zero, and a receivable changes cash only at night close.

## Core dependencies (out of scope)

- Ledger postings, account balances and the Night finance settlement are engine authority; the UI displays them and never recomputes cash.
- The invariant hub's ledger check is engine-owned; the desk shows its verdict rather than a second opinion.
- If the engine cannot produce a per-account balance, that row keeps an honest unavailable state.
