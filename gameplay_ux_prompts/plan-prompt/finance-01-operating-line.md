# Operating line of credit - gameplay UX prompt

> Adapted from `prompts/plan-prompt/finance-01-operating-line.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You are the farm's treasurer in the busy season: bridging payroll, seed and fuel with a revolving line while keeping the lender happy. It should feel like a real relationship - useful, a little tense, and much easier when your books and reputation are clean.

## Goals

- Make the line understandable as a tool: what it is, what it costs, when it must be repaid or renewed.
- Teach that pricing comes from prime plus your standing, never from a number you type.
- Make deadlines, covenants and collateral visible before they bite.
- Show reputation as an asset that changes your terms.
- Keep every draw, payment and fee exact and reconcilable.
- Make a missed deadline or covenant breach recoverable, not a dead end.

## Where it appears

- **Guided Farm:** Finance card "Operating line"; Plan-queue chore "Draw working capital"; Inbox payment notices; deadline rail; journal; suggestion "Cash is tight - the line is available".
- **Manual:** Finance tools (open line, draw, repay, inspect terms), credit dashboard, ledger.
- **AI cockpit:** Trace shows the credit decision inputs, draw, use of funds and repayment.

## Core loop

1. **Notice** a cash need or a seasonal opportunity.
2. **Choose** the line versus cash reserve or selling an asset.
3. **Confirm** the draw with the rate, fees and next payment shown.
4. **See** the cash arrive and the ledger update.
5. **Use** the money; monitor the balance and covenant status.
6. **Repay** or renew before the deadline.
7. **Review** interest, fees and standing.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open line | Credit dashboard → Open | Requested limit, purpose | Offer with rate and terms |
| Draw funds | Line card → Draw | Amount (integer dollars) | Cash credited; balance up |
| Repay | Line card → Repay | Amount | Balance down; cash debited |
| Request emergency micro | Credit dashboard → Emergency | Amount up to $5,000 | Small short-term loan at the cap |
| Inspect terms | Line card → Terms | - | Prime, spread, standing factor, fees, deadlines |
| Renew / extend | Line card → Renew | - | New period if eligible |

- The draw amount is one integer-dollar field kept in sync with its slider: step $1, minimum $1 and maximum = available credit. The line is picked by lender and limit, never by id, and the typed amount always wins over the slider.

## Screens and panels

- **Finance card:** balance, limit, available credit, current rate, next payment, days to deadline, covenant status, and a small chart of balance over the season.
- **Credit dashboard:** prime rate (8.0%), your standing tier, how the rate is built ("prime + spread × standing"), collateral list, and the emergency micro cap ($5,000).
- **Draw dialog:** amount slider with integer dollars, fee preview, interest preview, and "what this does to your cash flow".
- **Covenant tracker:** each covenant with its threshold, current value, status (pass / watch / breach), and the check day (day 306).
- **Reputation panel:** score, tier, and the term multiplier it produces.
- **Inbox notices:** payment due, covenant warning, decision letter, default notice.

## Feedback and consequences

- **Before:** rate, fee, next payment and deadline shown on the draw button.
- **After:** ledger line and updated balance; a journal sentence "Drew $12,000 at 9.2% - next payment $X on day Y".
- **Covenants:** "Debt-to-asset 0.63 - above the 0.6 covenant. Fix before day 306."
- **Deadline:** amber at 7 days, red at 1 day, with the amount due.
- **Reputation:** "On-time payments improved your standing: rate multiplier 0.95."
- **Default:** "Missed payment - default recorded. Future terms will be worse."
- **Caller-proofing:** the UI never offers a rate field; terms are read-only from the lender.
- **Horizon guard:** "This draw would settle after your run ends. Choose a smaller amount or a shorter term."
- **Receipt, in the dialog:** a draw or repayment keeps the line card in place with the seal, amount, rate used, new balance, new available credit and next payment; the ledger line is linked from it, not replaced by a toast.
- **Deal visible before commitment:** the draw sheet restates amount, fee, interest to next payment, cash before → after and days to deadline, and the confirm button carries the amount ("Draw $12,000") instead of a bare "Confirm".

## Progression and unlocks

- Appears when cash is short relative to a plan, or when the player opens it in Finance.
- Tutorial chain: inspect terms → draw → repay → read the interest line.
- Later objectives: get through a season without a covenant breach, improve standing, and compare the line's cost with selling grain early.

## Failure and recovery

| Situation | Message | Recovery |
|---|---|---|
| Insufficient collateral | "The lender needs more collateral for this limit." | Add collateral or reduce |
| Missed notice | "Payment notice missed - pay now to avoid default." | Pay immediately |
| Covenant breach | "Covenant breached at the check day." | Cure by paying down or raising assets |
| Caller-forged price | "Rate is set by the lender, not by you." | Read-only display |
| Duplicate settlement | "This payment is already posted." | Refresh ledger |
| Blocked sale (lien) | "This asset is pledged. Release the lien first." | Repay or substitute |
| Fractional draw | "Enter a whole-dollar amount." | Round the amount |

## Workers and automation

- The accountant contact can summarise covenants and due dates; the line itself is not automated.
- Batch: draw, pay supplier, repay at settlement.
- No auto-borrow: the player always confirms a draw.

## Accessibility and comfort

- Keyboard: amount field, confirm dialog, repayment.
- Rate and balance have text + chart summary.
- Units: $, %, days.
- Deadline status is icon + text.
- Reduced motion on charts.
- Screen-reader labels on the balance chart and covenant table.
- At 360 px the amount slider, rate build and covenant table stack in one column with a 44 px thumb and no horizontal scroll; the balance chart collapses to its text summary.
- Axe serious/critical clean on the draw dialog and covenant tracker, and the chart's accessible name carries the same balance figures shown on screen.

## Player mental model and learnability

- **Prerequisites:** the student understands cash, debt and interest at a basic level, and that a lender sets terms.
- **Likely misconception:** the interest rate is something the player enters. The rate is read-only and built from prime plus standing; the UI must never offer a rate field.
- **First success:** inspect terms, draw a small amount, see the cash arrive, and read the next payment.
- **Teaching order:** what the line is, rate from prime and standing, draw and repay, covenant and deadline, reputation.
- **Safe practice:** a small draw in practice mode with a visible repayment button; the credit dashboard explains each term in plain language.

## Usability risks

- **A fractional or accidental large draw from the slider** - prevention: whole-dollar steps, a typed amount field and a confirmation that restates the amount; recovery: repay immediately with the fee shown.
- **Covenant breach discovered at the check day** - prevention: the covenant tracker shows threshold, current value and days remaining on the Finance card; recovery: the cure path (pay down or raise assets) is one click.
- **A missed payment notice buried in the inbox** - prevention: deadline rail with amber/red text and amount; recovery: pay now from the notice.
- **Mistaking available credit for profit** - prevention: show balance, limit and NAV side by side, with interest cost; recovery: the ledger reconciles every draw.
- **A disabled "Draw" with no reason** - prevention: the button says why beside it (limit reached, covenant hold, settles after the run ends); recovery: each reason links to repay, reduce the amount or a shorter term.
- **A missing rate read as 0%** - prevention: an unpublished rate prints "not published", never 0%, and the build line is hidden rather than blank; recovery: the terms sheet names the lender source.

## Emotional experience and pacing

- **Before:** necessity and a little anxiety about cash.
- **During:** relief as the cash arrives, followed by the weight of the balance.
- **After:** competence when a payment or renewal is handled; honesty when standing worsens.
- **Peak and ending:** renewal day is the peak; the season-end balance and interest line are the ending. No celebration for borrowing.

## Juice and feedback moments

- **Draw confirm** (level 2): the cash number rises, the balance bar extends and the next-payment line updates; reduced motion: final values with a highlight; sound: a neutral paper-and-coin tone, opt-in.
- **Covenant warning** (level 2): the tracker chip turns amber with a one-line cause; reduced motion: static chip; sound: one low knock, opt-in.
- **Reputation change** (level 2): the tier badge moves and the rate multiplier updates beside the rate; reduced motion: static badge; sound: none.

## Open questions

- How soon should a first-season student be exposed to covenants, versus just the draw and repay loop?
- Is the emergency micro-loan a safety net or a trap? The answer changes how it is presented.
- Should the game show the lender as a character or an institution? Relationship framing affects emotion.

## Acceptance criteria

- [ ] A student can open, draw, repay and read the cost without JSON.
- [ ] Terms are read-only and derived from prime and standing.
- [ ] The draw preview shows rate, fee, next payment and deadline.
- [ ] Covenants, collateral and check day are visible before a breach.
- [ ] A missed deadline or breach is recoverable and remembered.
- [ ] Reputation visibly changes terms.
- [ ] A lien blocks a sale with an explanation.
- [ ] Every cash movement posts exactly once.
- [ ] The AI cockpit can replay the credit decision and draw.
- [ ] No raw tool name, JSON or lender id appears on the draw, covenant or ledger surface; the line is named by lender and limit.
- [ ] Every number is bounded (whole dollars, max = available credit), unit-labelled ($, %, days) and defaulted to the smallest useful draw.
- [ ] The draw preview shows rate, fee, next payment, cash before → after and the deadline before commitment, and ends in an in-dialog receipt.
- [ ] At 360 px there is no horizontal overflow, targets are 44 px, axe is serious/critical clean, and the chart has a text equivalent.
- [ ] A test names the read-only rate and the whole-dollar validation.

## Core dependencies (out of scope)

- Credit pricing, standing factors and covenant evaluation live in the engine.
- Entity-specific seed evidence for interest is still thin; the UI must reconcile against the ledger, not assume.
- Refinancing duplicate-id protection is shared with term loans and is a core guard.
