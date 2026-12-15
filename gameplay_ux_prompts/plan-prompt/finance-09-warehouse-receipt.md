# Warehouse receipt - gameplay UX prompt

> Adapted from `prompts/plan-prompt/finance-09-warehouse-receipt.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Your harvested grain is sitting in storage doing nothing. A warehouse receipt turns that quiet pile into working capital: you get a paper trail for the lot, pledge it to the lender, unlock an advance, and later pay it off and set the grain free to sell. It is the farm version of finding money you already own.

## Goals

- Teach the chain: stored lot -> warehouse receipt -> pledge -> borrowing advance -> sale guard -> payoff -> release -> sale.
- Make each step visible on the same lot card, so the player never loses track of which grain is committed.
- Show that the receipt is not a sale: the grain stays yours, but it is locked while pledged.
- Make the sale guard friendly and firm: a blocked sale explains the lien and the exact release action.
- Prove the loop settles once: one advance, one payoff, one release, one sale, one NAV bucket.

## Where it appears

- **Guided Farm:** a `Money desk` card with a `Stored grain` section. Each stored lot row shows `In storage`, `Receipted`, `Pledged` or `Released` and a value. A `Grain capital` chore group appears when a lot is eligible. Blocked sales link here.
- **Manual:** `More tools` -> `Finance` / `Markets`. Entity pickers select the stored lot; the schema form shows receipt and pledge fields as read-only once recorded. `get_lender_status` is available from the same form.
- **AI cockpit:** a `Receipt book` panel listing lots, receipt ids, pledged value, advance, payoff state and the model's actions, with a per-lot timeline.

## Core loop

1. The player sees a stored lot card: "5,000 bu corn in bin 2 - no receipt".
2. They choose `Record warehouse receipt`; the game confirms the lot id and shows the new receipt id.
3. The card changes to `Receipted - eligible value $22,000`. They choose `Pledge as collateral` and preview the advance: "$15,400 at the 70% advance rate."
4. They confirm; the advance lands in cash and the lot gets a `Pledged` badge.
5. Later they try to sell and see the block. They open `Release lien`, pay off, confirm, and the lot returns to `Released - ready to sell`.
6. They sell; one settlement posts and the lot leaves storage.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Record receipt | Stored lot > `Record warehouse receipt` | Lot, quantity, warehouse | Creates one receipt bound to the lot; rejects unknown lots |
| Pledge receipt | Stored lot > `Pledge` | Receipt, lender, confirm | Records one pledge and unlocks the borrowing advance |
| View advance | Pledge preview | None | Shows eligible value, advance rate and headroom before confirm |
| Pay off | Pledge row > `Pay off` | Amount, cash source | Posts a payoff and prepares release |
| Release lien | Pledge row > `Release` | Pledge id, confirm | Clears the lien after payoff and re-enables sale |
| Sell lot | Market or Money desk | Buyer, quantity, price (read-only) | One settlement, inventory out, cash or receivable in |
| View lender status | Money desk | None | Borrowing base, pledged lots, next payment |
| Print or export receipt | Receipt detail | None | A student-readable receipt card |

- The lot picker lists stored lots by bin and crop, quantity defaults to the full lot, and receipt fields become read-only once recorded; the payoff amount defaults to the exact balance from the chosen cash source.

## Screens and panels

- **Stored lot row:** crop, quantity, location, estimated value, status pill, receipt id (short), and one primary action.
- **Receipt detail:** lot, quantity, warehouse, receipt id, issue day, status (`active`, `pledged`, `released`, `void`), and a QR-like visual that is decorative only.
- **Pledge preview:** eligible value, advance rate as a plain sentence, advance amount, new headroom, and a warning: "You cannot sell this grain until you pay off and release the lien."
- **Pledge row:** lender, principal, accrued interest, payoff amount, next payment day, and `Pay off` / `Release` states.
- **Blocked sale card:** "This lot is pledged to the lender. Release the lien before selling.", with `Release lien` and `Pledge another lot` buttons.
- **Release receipt:** payoff, remaining debt, cleared pledge, lot status `released`, and a `Sell now` link.
- **Records > Receipts:** all receipts and pledges with filters and ledger links.
- **Empty state:** "No stored grain receipts. If you have grain in storage, a receipt can unlock credit without selling it."

## Feedback and consequences

- **Before recording:** the lot identity, quantity, and that a receipt does not change ownership or post cash.
- **Before pledging:** eligible value, advance, interest if any, sale lock and release condition.
- **On pledge:** borrowing base rises, the badge appears, and the journal records the pledge; the cash advance appears as a separate, clearly linked line.
- **On a blocked sale:** the reason names the lien and the lender, and one action fixes it.
- **On payoff and release:** each posts once with a receipt; the sale button visibly returns.
- **On sale:** the ticket shows proceeds, any loan-related deduction, and net; NAV counts the asset once and then removes it on sale.
- **Warnings:** duplicate pledge, stale receipt, ineligible lot, insufficient payoff cash and a sale attempted before release.
- **No hidden locks:** the pledge preview is the consent moment, and the badge stays everywhere the lot appears.
- **Receipt, in the dialog:** receipt, pledge, payoff, release and sale each stamp a receipt on the lot card - id, amount, new status - and the release receipt keeps `Sell now` visible; the journal link is secondary.
- **Deal visible before commitment:** the pledge preview states eligible value × 70% = advance, interest if any, and the sale lock, and the payoff sheet shows balance, cash source and cash after before confirm.

## Progression and unlocks

- Unlocks after the first harvest with stored grain, or the `Working capital` objective.
- Tutorial 1: record a receipt. Tutorial 2: pledge and see the advance. Tutorial 3: release and sell.
- Later: multiple receipts, partial releases if supported, and a `Capital planner` suggestion comparing selling versus pledging.
- Mastery badge: "Completed a receipt-pledge-release-sale cycle" and "Never had a sale blocked by surprise".

## Failure and recovery

- `This lot has no warehouse receipt.` Offers `Record receipt` as the next action.
- `This lot is already pledged.` Shows the existing pledge and its payoff.
- `Not enough cash to pay off.` Shows the shortfall and offers `Sell another lot` or `Emergency microloan`.
- `Sale blocked by lien.` Plain-language explanation plus the release path.
- `This receipt is stale or void.` Explains why and how to record a new one.
- `This sale already settled.` Read-only receipt, no duplicate posting.
- A rejected step leaves the lot, cash and lien unchanged.

## Workers and automation

- A `grain steward` duty can check stored quantities and flag a receipt that no longer matches the lot.
- A `bookkeeper` role reconciles the advance and payoff with the ledger and posts a mismatch alert.
- Automation can remind before a payment day and pre-fill a release, but pledging and releasing need confirmation.
- The AI cockpit shows the model's receipt, pledge, payoff and sale calls as one timeline.

## Accessibility and comfort

- The status chain is expressed as words and steps, not colour; a progress list is available to screen readers.
- Receipt ids are shown short with a copy button and a full value on focus.
- Forms keep required fields first and explain advance rate with an example.
- Keyboard path from lot to action to preview to confirm.
- Money has separators, units and a sign where relevant.
- Reduced motion removes card transitions only.
- At 360 px the lot card's status chain, pledge row and release receipt stack in one column with 44 px actions and no horizontal overflow; the receipt id wraps instead of truncating.
- Axe serious/critical clean on the lot card and blocked-sale card; the status step list, not the badge colour, carries the accessible name.

## Player mental model and learnability

- **Prerequisites:** the student knows stored grain has value and that a lender can take it as security.
- **Likely misconception:** a receipt is a sale. The receipt changes no ownership and posts no cash; the lot card must keep the same lot id through receipt, pledge and release.
- **First success:** record a receipt on a stored lot, pledge it, see the $15,400 advance, then release and sell.
- **Teaching order:** stored lot, receipt, pledge and advance, the blocked sale, payoff and release, final sale.
- **Safe practice:** one small lot with a small advance makes the first full cycle cheap to repeat.

## Usability risks

- **Trying to sell before release** - prevention: the `Pledged` badge and the sale guard appear everywhere the lot appears; recovery: the blocked-sale card names the lien and offers `Release lien` or `Pledge another lot`.
- **Confusing receipt status with sale status** - prevention: the status pill reads `In storage`, `Receipted`, `Pledged` or `Released` and never "sold"; recovery: the detail shows the chain as steps.
- **Paying off without enough cash** - prevention: the payoff sheet shows the amount and cash after; recovery: the shortfall offers `Sell another lot` or `Emergency microloan`.
- **Double-counting NAV** - prevention: the NAV label appears once on the lot; recovery: the reconcile note shows the asset removed on sale.
- **A disabled `Release lien` with no reason** - prevention: the button states the block (payoff unpaid, wrong pledge, pending settlement); recovery: it links to `Pay off` or the existing receipt.
- **A missing lot value read as zero** - prevention: an unvalued lot says "value pending" and cannot be pledged; recovery: the receipt or appraisal action is offered.

## Emotional experience and pacing

- **Before:** the pleasant discovery that stored grain can unlock cash.
- **During:** step-by-step confidence as the lot card changes state.
- **After:** satisfaction at a clean release and sale.
- **Peak and ending:** the advance landing is the peak; the release receipt with `Sell now` is the ending.

## Juice and feedback moments

- **Receipt recorded** (level 2): a receipt id stamps onto the lot row; reduced motion: instant stamp; sound: paper, opt-in.
- **Advance posted** (level 3): the cash line lands separately from the pledge line; reduced motion: final lines; sound: none.
- **Blocked sale** (level 1): the card explains the lien with the release button; reduced motion: same; sound: none.
- **Release** (level 2): the badge clears and the sale button visibly returns; reduced motion: instant state; sound: none.

## Open questions

- Do students distinguish receipt, pledge and sale after one cycle, or does it take two?
- Is the advance rate better taught as a sentence or as a slider example?
- What is the right first lot size to make the chain feel worth it?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A student can explain the difference between storing, receipting, pledging and selling.
- [ ] The borrowing advance is shown before the pledge is confirmed.
- [ ] Every blocked sale names the lien and the release action.
- [ ] Payoff and release post once, and the sale reopens visibly.
- [ ] NAV counts the stored grain once and removes it on sale.
- [ ] The AI cockpit can follow one lot from receipt to sale.
- [ ] No raw tool name, JSON or receipt id appears on the lot card or blocked-sale card; the lot is named by crop, bin and quantity.
- [ ] Every number is bounded and unit-labelled (bu, $, %, day), the receipt quantity defaults to the lot, and advance figures are read-only.
- [ ] The chain storage → receipt → pledge → release → sale stays on one lot card with one status at a time, and each step ends in a receipt.
- [ ] At 360 px there is no horizontal overflow, targets are 44 px, axe is serious/critical clean, and status is word + step.
- [ ] A test names the single advance/payoff/release posting and the blocked-sale enabling action.

## Core dependencies (out of scope)

- Receipt records, eligible collateral, advance rates and lien guards are engine-owned.
- The receiver/warehouse entity and receipt identity must come from state, not a caller-invented id.
- A structured sale-block reason with an enabling tool is needed for the blocked-sale card.
- Payoff and release must remain engine-gated; the UI cannot bypass them.
- The NAV treatment of stored versus pledged grain must be readable from the scoring view.
