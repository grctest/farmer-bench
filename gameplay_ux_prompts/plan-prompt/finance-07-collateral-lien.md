# Collateral and lien release - gameplay UX prompt

> Adapted from `prompts/plan-prompt/finance-07-collateral-lien.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You use your own assets - grain, equipment, stored crops - as collateral to unlock credit, without losing them. But you also learn the lender's side of the story: a pledged asset is not really yours to sell until you pay it off and release the lien. The satisfying moment is watching the lien badge disappear and the sale button come back to life.

## Goals

- Make collateral tangible: which asset is pledged, what it unlocks, and what it blocks.
- Show a borrowing-base meter so a student sees that collateral is not free money.
- Put the lien where it matters: on the asset, on the sale screen and in the lender status.
- Explain covenants in plain language with a due date and a remedy, not a mystery failure.
- Make release a clear, payoff-gated flow with a receipt, and make a blocked sale a helpful moment.

## Where it appears

- **Guided Farm:** a `Money desk` card with a `Lender` section and a `Covenants` strip. Holdings cards show a small `Pledged` badge. A blocked sale in any chore shows a `Release lien` link. Covenant review and payment deadlines appear on the `Deadline wall`.
- **Manual:** `More tools` -> `Finance` -> lender actions. Schema forms use entity pickers for lots, machines or parcels, and read-only fields for the borrowing base and covenant tests. `get_lender_status` is one click from every finance form.
- **AI cockpit:** a `Lender cockpit` view with borrowing base, pledged ids, covenant tests, review date and the model's pledge/release calls with their ledger effects.

## Core loop

1. The player wants cash and sees `Borrowing headroom $12,000` in the Lender card.
2. They open `Pledge collateral`, pick a stored grain lot, and preview: "Pledging 5,000 bu at $4.40 gives $15,400 of collateral value and unlocks $11,000 of headroom at the 70% advance rate."
3. They confirm; the lot gets a `Pledged` badge and the borrowing base rises.
4. Later they try to sell that lot and see the sale is blocked: "This lot is pledged. Release the lien by paying down the loan or pledging another asset."
5. They pay down, choose `Release lien`, confirm, and the badge clears; the sale goes through.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Pledge collateral | Lender card > `Pledge` | Asset type, asset id, confirm | Records one pledge, updates the borrowing base and the asset badge |
| Release lien | Lender card or blocked sale | Pledge id, payoff source, confirm | Payoff-gated release; clears the badge and re-enables sale |
| Borrow against base | Lender card > `Borrow` | Amount within headroom, term | Draws credit and shows the interest preview |
| View lender status | Lender card | None | Borrowing base, pledged assets, covenants, review day, guarantee fee |
| Review covenants | Covenants strip | None | Seven tests with current value, threshold, status and remedy |
| Request guarantee | Lender card > `Guarantee` | Amount, consent | Quotes the guarantee fee before confirm |
| Record consent | Covenant row > `Consent` | Document reference | Clears a consent breach |
| Compare collateral | Pledge wizard | Asset list | Shows each asset's eligible value and effect on headroom |

- The pledge wizard picks the asset by name and shows its eligible value before confirm, the borrow amount is bounded by headroom, and the release form defaults to the full payoff with the cash source chosen from named accounts.

## Screens and panels

- **Lender summary:** three big numbers - `Borrowing base`, `Outstanding`, `Headroom` - plus a thin bar that shows how much is pledged and how much of the base is used.
- **Pledged assets list:** each row has an icon, description, eligible value, pledge date and a `Release` or `View` action. Empty state: "Nothing pledged. Pledged assets unlock credit but cannot be sold until released."
- **Covenant strip:** seven compact rows - working capital, debt-to-NAV, current ratio, capex, new debt, insurance, collateral sales without consent. Each row: name in plain words, `You: X / Limit: Y`, a status pill and `What to do`.
- **Pledge wizard:** asset picker with eligible value, a preview of the new borrowing base and headroom, and a warning: "You will not be able to sell this asset until the lien is released."
- **Release wizard:** shows the outstanding loan, what payoff is needed, the resulting base, and one confirm. A partial release is explained if supported.
- **Blocked sale card:** reason, the pledged lot, the lender, and `Release lien` / `Pledge another asset` / `Cancel sale`.
- **Guarantee quote:** fee, who pays, what it protects, and a comparison with no guarantee.
- **Records > Lender:** pledge and release history with ledger links.

## Feedback and consequences

- **Before pledging:** eligible value, advance rate, headroom gained, assets that will be locked, and how to get them back.
- **After pledging:** the borrowing base bar animates to its new level, the asset gets a badge, and the journal records the pledge (no cash changes from the pledge itself).
- **Before borrowing:** interest rate, per-day cost, first payment, and a `what if I repay early` note.
- **At covenant review:** an Inbox item arrives a few days early with the current values and the remedy path. On the review day, a pass is a quiet receipt and a breach is a clear card, not a surprise bankruptcy.
- **On a breach:** the covenant, the gap, the remedy options, and the consequence of doing nothing are shown in one place.
- **On a blocked sale:** the player sees why, which action fixes it, and that nothing was sold. The same block and wording appear at every sale outlet - spot, direct, contract, processing and neighbour - so a player cannot be surprised by a different screen.
- **On release:** a receipt shows payoff, remaining debt, cleared pledge and the now-available sale.
- **Standing:** a guarantee or credit decision shows standing as a plain `Trusted`, `Neutral` or `Strained` label with the effect on terms.
- **Receipt, in the dialog:** pledge, borrow and release each end on a receipt in place - asset, amount, new base and headroom, cleared pledge - with the ledger link; the blocked-sale card is itself the recovery receipt.
- **Deal visible before commitment:** the pledge preview shows eligible value × advance rate = headroom gained and the assets locked, and the borrow sheet shows rate, per-day cost and cash before → after before confirm.

## Progression and unlocks

- Unlocks with the first operating line or the `Borrowing basics` objective.
- Tutorial 1: pledge one lot, see the headroom. Tutorial 2: try to sell it and release the lien. Tutorial 3: read a covenant test.
- Later: multiple pledges, guarantee, covenant consent workflow and a `Collateral optimizer` suggestion that compares assets but does not act.
- Mastery badge: "Released a lien with no blocked sale" and "Passed a covenant review with a margin".

## Failure and recovery

- `This asset is not eligible.` Lists the reason (no live receipt, already pledged, wrong asset type) and the next enabling action such as `Record warehouse receipt`.
- `This pledge already exists.` Links to the existing pledge; no second borrowing-base credit.
- `Sale blocked: SALE_REQUIRES_LIEN_RELEASE` is shown in plain words: "This asset is pledged to your lender. Release the lien before selling."
- `Payoff required: $X. You have $Y.` Offers `Pay down`, `Pledge another asset` or `Cancel`.
- `Covenant breach: current ratio 1.05 below 1.2.` Shows the remedy list and the day it is checked.
- `A second release was ignored.` The pledge is already clear and the existing receipt is linked.
- A rejected action never changes cash, inventory or the pledge list, and always leaves one highlighted next step.

## Workers and automation

- An `accountant` or `lender liaison` role can assemble a lender package checklist and flag missing documents in the Inbox.
- A `bookkeeper` duty can reconcile pledge records with the loan balance and warn about a mismatch.
- Automation can remind before a covenant review and pre-fill a release form; it cannot pledge or release without a confirm.
- The AI cockpit shows each model pledge, draw and release as a timeline with the borrowing base before and after.

## Accessibility and comfort

- The borrowing-base bar is labelled with exact numbers and a text summary, not colour alone.
- Covenant status uses words (`Pass`, `Watch`, `Breach`) with icons.
- Asset badges include the word `Pledged` and the lender name in the accessible label.
- Tables are real tables with headers; long values wrap rather than truncate.
- Keyboard path from asset to pledge to confirm; focus returns to the pledged row.
- Reduced motion keeps the bar update instant and readable.
- At 360 px the three big numbers, the base bar and the seven covenant rows stack in one column with 44 px actions and no horizontal overflow; long values wrap rather than truncate.
- Axe serious/critical clean on the pledge wizard and covenant strip; the base bar's accessible name carries the same base, outstanding and headroom figures.

## Player mental model and learnability

- **Prerequisites:** the student knows a loan needs security and that a pledged asset is still owned but encumbered.
- **Likely misconception:** pledging collateral sells the asset. The pledge unlocks credit and only locks the asset; the pledge wizard must say "you cannot sell it until the lien is released".
- **First success:** pledge one stored lot, watch the borrowing base rise, then release the lien and sell the lot.
- **Teaching order:** borrowing base and headroom, pledging, the blocked sale, covenants, release and payoff.
- **Safe practice:** one low-value lot with a small draw makes the first pledge and release reversible.

## Usability risks

- **Trying to sell a pledged lot** - prevention: the `Pledged` badge appears on every surface and the sale screen shows the block before the attempt; recovery: the blocked-sale card names the lender and offers `Release lien` or `Pledge another asset`.
- **Pledging without seeing the headroom gained** - prevention: the pledge wizard previews eligible value, the 70% advance and the new base; recovery: cancelling leaves the asset unpledged.
- **Missing a covenant until review day** - prevention: the covenant strip shows seven tests with `You: X / Limit: Y` and an early Inbox item; recovery: the breach card lists remedies and the consequence of nothing.
- **Double-posting a release** - prevention: the release is payoff-gated and one confirm; recovery: a second attempt links the existing receipt.
- **A disabled `Borrow` explained only in the bar** - prevention: the button states the block (no headroom, covenant hold, no eligible collateral); recovery: it links to pledge or to the covenant remedy.
- **A missing eligible value read as zero** - prevention: an unvalued asset says "value pending", never $0, and cannot be pledged until valued; recovery: the appraisal or receipt action is offered.

## Emotional experience and pacing

- **Before:** the pull of unlocking cash from things already owned.
- **During:** careful weighing as assets lock and the headroom bar fills.
- **After:** satisfaction when the lien clears and the sale button returns.
- **Peak and ending:** the release receipt is the peak; the completed sale is the ending.

## Juice and feedback moments

- **Pledge recorded** (level 2): the borrowing-base bar rises and the asset gains its badge; reduced motion: instant bar; sound: none.
- **Blocked sale** (level 1): the card states the lien, the lender and the release path; reduced motion: same; sound: none.
- **Release** (level 2): the badge clears and the sale button re-enables; reduced motion: instant state; sound: none.
- **Covenant breach** (level 1): the strip row flips to Breach with the gap and remedy; reduced motion: same; sound: none.

## Open questions

- Are seven covenant tests readable as a strip, or do they need grouping?
- Does the 70% advance rate need an interactive example to be understood?
- Which blocked sale teaches the lien best: grain, a machine, or a parcel?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A student can explain why a pledged asset cannot be sold and how to get it back.
- [ ] The borrowing base and headroom are visible before a pledge or draw.
- [ ] Every blocked sale names the lien and offers a release path.
- [ ] Covenant tests show current value, limit, status and remedy in plain language.
- [ ] A pledge or release posts exactly once, with a receipt.
- [ ] The AI cockpit can replay a pledge and release without changing the farm.
- [ ] No raw tool name, JSON or pledge id appears on the lender card, wizard or blocked-sale card; assets are named by lot or machine.
- [ ] Every number is bounded and unit-labelled ($, %, day), the borrow defaults within headroom, and the advance rate is read-only.
- [ ] The pledge preview shows headroom gained and the sale lock before confirm, and release shows payoff and cleared pledge in a receipt.
- [ ] At 360 px there is no horizontal overflow, targets are 44 px, axe is serious/critical clean, and covenant status is word + icon.
- [ ] A test names the payoff-gated release and the sale-block reason with its enabling action.

## Core dependencies (out of scope)

- Covenant definitions, thresholds, advance rates and guarantee pricing are engine-owned.
- The borrowing base and eligible collateral must be exposed by the engine; the UI must not estimate them.
- Lien status must be queryable per asset so badges and sale guards agree everywhere.
- Release must remain payoff-gated in the engine; the UI cannot create a shortcut.
- A structured `SALE_REQUIRES_LIEN_RELEASE` reason with an enabling tool is needed for the blocked-sale card.
