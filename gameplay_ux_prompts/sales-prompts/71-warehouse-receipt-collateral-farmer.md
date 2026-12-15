# Warehouse receipts as loan collateral - gameplay UX prompt

> Adapted from `prompts/sales-prompts/71-warehouse-receipt-collateral-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Use the grain in your bin as working capital: pledge a warehouse receipt to the lender, borrow against it at a fair advance rate, and sell the grain after you pay the loan off. The lien is real - the game won't let you sell pledged grain behind the bank's back.

## Goals

- Make collateral legible: which stored lots are eligible, what they are worth and how much credit they support.
- Make pledging a deliberate action: one pledge per lot, a visible lien badge, and a borrowing base that updates once.
- Make the sale guard honest: a pledged lot is blocked at every outlet with a "pay off the lien" button.
- Make release satisfying: pay off the loan, get the release, then sell and watch NAV update.
- Prevent double-dipping: stale or duplicated pledges fail closed.

## Where it appears

- **Guided Farm:** a "Lender" card, a Holdings lien badge on each lot, and an inbox reminder before the operating-line due day.
- **Manual:** More Tools > Money & Risk > Lender (pledge, borrow, pay off, release) plus Holdings and Markets.
- **AI cockpit:** a financing job view showing the collateral read, the pledge, the release and any blocked sale.

## Core loop

1. **Notice** the borrowing base and eligible lots on the Lender card.
2. **Pledge** a receipt-backed lot and see the available credit rise.
3. **Borrow** and use the cash for inputs.
4. **Pay off** the loan, receive the release and see the lien clear.
5. **Sell** the lot through any outlet and see NAV change once.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| View borrowing base | Lender card | - | Shows eligible collateral value, pledged lots and available credit |
| Pledge a lot | Holdings > lot > "Pledge" | Lot, receipt | Locks the lot and raises the borrowing base once |
| Borrow | Lender card > "Borrow" | Amount up to the base | Posts loan cash and the obligation |
| Pay off | Lender card > "Pay off" | Amount | Reduces the loan and unlocks release when fully paid |
| Release | Pledged lot > "Release" | Receipt | Clears the lien after payoff |
| Sell | Markets > any outlet | Lot, quantity | Settles only if the lien is clear |
| Pick a lot to pledge | Collateral drawer > Lot | Picker of receipt-backed lots with quantity, value and pledge state; already-pledged or receiptless lots are disabled with the reason | Shows the credit the pledge would add |
| Set borrow amount | Borrow dialog > Amount | Currency field, $100 to available credit, step $100, default the available credit | Shows interest and the payoff preview |
| Set payoff amount | Pay off dialog > Amount | Currency field, default the full payoff, capped at the loan balance | Shows principal, interest and total |

## Screens and panels

- **Lender card:** borrowing base, drawn amount, available credit, interest, due day and a "Review package" status.
- **Collateral drawer:** eligible lots with quantity, value, receipt id and pledge state; ineligible lots greyed out with a reason.
- **Lien badge:** a padlock chip on every pledged lot, in holdings and in all sale dialogs.
- **Blocked sale card:** "This lot is pledged as collateral. Pay off the loan to release it." with buttons "Pay off" and "View loan".
- **Payoff preview:** principal, interest, total, and the credit and NAV effects.
- **Empty state:** "No stored grain eligible for a receipt yet. Harvest and store grain first."

## Feedback and consequences

- **Before commitment:** collateral value, advance amount, interest and the exact lots being locked.
- **After commitment:** journal line ("Pledged lot SUN-42: borrowing base +$8,400; loan drawn $5,900"), the padlock badge and the updated credit.
- **Warnings:** "This lot has no warehouse receipt", "The operating line is due in 10 days", "A second pledge on this lot is refused".
- **Never hide:** that a pledged lot cannot be sold, or the interest and payoff amount.
- **In-dialog receipt:** pledge, borrow, payoff and release each keep their result in the dialog - the lot, the base change, the drawn or repaid amount, the interest and the remaining lien - with "Done" and the next step offered ("Borrow", "Release").
- **The deal before commitment:** the pledge and payoff previews show the exact lots locked, the base delta, principal, interest, total and the NAV effect, with cash before -> after; the advance is labelled "(estimate)" while the base can still move.

## Progression and unlocks

- **New player:** the lender appears after the first stored harvest; a tutorial covers pledge -> borrow -> release -> sell.
- **Mid game:** multiple lots and larger credit limits.
- **Later:** the operating line, the annual review and the AI cockpit's liquidity view.

## Failure and recovery

- "This lot is already pledged." -> button "View pledge".
- "The receipt is stale or missing." -> button "Re-inspect storage".
- "You can't sell a pledged lot. Pay off the loan first." -> button "Pay off".
- "The payoff amount is more than your cash." -> button "Sell other grain" or "Borrow more".

## Workers and automation

- Moving grain and storing it under receipt are work orders with haul and storage steps.
- A lender assistant can warn before the due day; it never pledges or borrows automatically.
- AI mode: the cockpit shows the model's pledge and release decisions and any sale it attempted while pledged.

## Accessibility and comfort

- Keyboard path from Lender card -> lot -> pledge -> payoff -> release.
- The lien state uses a padlock icon plus the word "Pledged", never color alone.
- Money values show currency and tabular figures.
- Tables have headers and a summary row.
- Confirmation dialogs trap focus and have a clear cancel.
- At 360 px the collateral drawer becomes a list with each lot's value on its own line and the borrow/payoff dialogs become bottom sheets; no horizontal overflow, and the amount field, padlock rows and confirm keep 44 px targets.
- Axe is clean of serious/critical findings on the Lender card and both dialogs, and the padlock's accessible name matches its visible text ("Pledged to lender", not a lien code).

## Player mental model and learnability

- **Prerequisites:** the student stores grain in a bin and knows a loan is money borrowed against an obligation.
- **Likely misconception:** pledged grain can still be sold. The lien blocks every outlet, so the lot badge and the blocked sale card must say "pledged" before a sale is attempted.
- **First success:** pledge one receipt-backed lot, borrow against it, pay it off, release the lien and sell the grain.
- **Teaching order:** read the borrowing base, pledge, borrow, pay off, release, sell, then check NAV.
- **Safe practice:** the first lender tutorial walks pledge -> borrow -> release -> sell on a single lot.

## Usability risks

- **Trying to sell a pledged lot** - prevention: a padlock badge sits on the lot in holdings and in every sale dialog; recovery: the blocked sale card offers "Pay off" and "View loan".
- **Double-pledging one lot** - prevention: the pledge action refuses a lot that is already pledged; recovery: "View pledge" shows the existing lien.
- **Borrowing more than the base allows** - prevention: the borrow field caps at available credit; recovery: the field shows the maximum and the shortfall.
- **Paying off without a release** - prevention: the payoff preview shows principal, interest and the release step; recovery: the pledged lot card offers "Release" once fully paid.
- **Borrowing against a base a stale receipt inflated** - prevention: the collateral drawer marks a stale receipt and excludes it from the base with the reason; recovery: "Re-inspect storage" refreshes the receipt before the pledge is offered again.
- **A payoff that leaves the lot locked** - prevention: the payoff preview names the release step and the lot stays badged until it clears; recovery: the pledged lot card shows "Release" the moment the loan is fully paid, with the lien state in words.

## Emotional experience and pacing

- **Before:** pragmatism - the grain in the bin is idle capital.
- **During:** careful deal-making as the base, interest and due day are weighed.
- **After:** satisfaction at a cleared lien and a clean sale; tension near the due day.
- **Peak and ending:** the release clearing the padlock is the peak; the sale and single NAV change is the ending. Remove the feeling that the bank could quietly take the grain.

## Juice and feedback moments

- **Pledge** (level 2): the padlock snaps onto the lot and the borrowing base rises once; reduced motion: instant badge and number; sound: latch click, opt-in.
- **Borrow** (level 1): the available credit converts into drawn cash; reduced motion: same; sound: none.
- **Payoff preview** (level 1): principal, interest and total settle into a single line with the NAV effect; reduced motion: same; sound: none.
- **Release** (level 2): the padlock opens and the lot becomes sellable; reduced motion: instant badge change; sound: none.

## Open questions

- Should the operating line ever call in a loan, and how would the player be warned?
- Is a padlock the clearest lien metaphor, or does it need the word "Pledged" everywhere (it has it)?
- Do students understand that a pledge raises credit but not net worth?

## Acceptance criteria

- [ ] A student can pledge, borrow, pay off, release and sell without reading JSON or a tool name.
- [ ] Eligible versus ineligible lots are distinguished with a reason.
- [ ] The borrowing base rises once per pledge and a duplicate pledge is refused.
- [ ] Every sale outlet blocks a pledged lot and offers the release path.
- [ ] The payoff preview shows principal, interest and the NAV effect.
- [ ] The release is confirmed visibly before the sale is possible.
- [ ] All money movements appear in the journal/inbox.
- [ ] A forged "released" argument from the player does not unlock a lot.
- [ ] No raw tool name, JSON or receipt id appears on the Lender card or lot rows; lots are named by product and quantity.
- [ ] Every number is bounded and unit-labelled: the borrow field caps at available credit, and principal, interest and total carry $ with tabular figures.
- [ ] Current state sits beside the choice: the borrowing base, drawn amount and available credit are visible in the borrow dialog.
- [ ] Pledge, borrow, payoff and release each end in an in-dialog receipt, and the release is visible before the sale is possible.
- [ ] A 360 px render of the Lender card and dialogs has no horizontal overflow and passes axe with no serious/critical findings.

## Core dependencies (out of scope)

- The advance rate, interest, collateral eligibility rules and NAV treatment are engine calibration.
- Warehouse receipt issuance and lien state are engine/state rules.
- Whether the lien is hard-blocking or memo-only is a core enforcement decision; the player-facing requirement is that a pledged lot cannot settle.
- The operating-line due day and review package are lender rules.
