# Warehouse receipt - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/finance-09-warehouse-receipt.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine already has the whole chain (stored lot, receipt, pledge, advance, lien guard, payoff, release, sale) and the Money desk shows pledged lots with receipt/payoff/lien state plus a payoff button; but the receipt is invisible on the lot card, there is no guided `Record warehouse receipt` action, the sale block appears only after dispatch, and no step produces a receipt the student can read.

## What the prompt asks for

- Teach the chain: stored lot -> warehouse receipt -> pledge -> borrowing advance -> sale guard -> payoff -> release -> sale.
- Keep every step on the same lot card so the player never loses track of which grain is committed.
- Show that a receipt is not a sale: the grain stays yours but is locked while pledged.
- Make the sale guard friendly and firm: a blocked sale explains the lien and the exact release action.
- Prove the loop settles once: one advance, one payoff, one release, one sale, one NAV bucket.
- Guided Farm: a `Money desk` `Stored grain` section with `In storage`, `Receipted`, `Pledged` or `Released` per lot, a `Grain capital` chore group and blocked-sale links.
- Manual: entity pickers for the stored lot, read-only receipt and pledge fields once recorded, and `get_lender_status` from the same form.
- AI cockpit: a `Receipt book` panel with lots, receipt ids, pledged value, advance, payoff state and a per-lot timeline.
- Failure copy for no receipt, already pledged, insufficient payoff cash, lien-blocked sale, stale receipt and a duplicate sale, each leaving state unchanged.
- Accessibility: a worded status chain with a screen-reader progress list, short ids with copy, grouped forms, a keyboard path, units, reduced motion, 360 px stacking and axe-clean lot and blocked-sale cards.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Stored lot row with status chain | no | partial | no | Storage lot card shows lot id, product and quality rows only (`storage-desk.tsx:169-236`); no receipt or pledge state is read |
| Record warehouse receipt | no | partial | no | `record_warehouse_receipt` (`finance-credit.ts:1361-1404`) exists as a tool but has no `GameActionView` entry (`action-catalog.ts` has none) |
| Pledge with eligible value and advance preview | partial | partial | no | `pledge_collateral` requires a live receipt (`finance-credit.ts:812-830`) and returns advance pct, value and headroom after the call (`:860-895`); the form's `collateral_id` is a labelled text field, not a lot picker (`action-fields.ts:947`) |
| Advance shown before confirm | no | no | no | The tool's data comes back on invoke (`finance-credit.ts:883-890`); no preview panel exists |
| Pledged badge everywhere the lot appears | partial | partial | no | Pledged-lot table in the lender shelf (`finance-desk.tsx:283-349`) and the integrity desk (`integrity-desk.tsx:603-695`); not on the storage lot or saleable lot |
| Blocked sale names the lien and release action | no | no | no | Engine guard (`lender.ts:903-920,940-965`); the client sale gate has no lien row (`sale-estimate.ts:188-290`); the code is explained after dispatch (`language.ts:124-125`) |
| Payoff and release, once each | partial | yes | no | `pay_off_lien` (`finance-credit.ts:997-1115`) and `release_lien` (`:897-990`); Pay off button in the shelf (`finance-desk.tsx:331-346`) |
| Release receipt with `Sell now` | no | no | no | Release returns `{collateralId, released:true}` (`finance-credit.ts:975-985`); the generic banner is the only trace |
| NAV counts grain once | partial | partial | no | NAV buckets merge finance fields and records (`finance-plan.ts:441-479`); no per-lot label or pledge note |
| Receipt detail and export | no | no | no | No receipt record view or print action exists in the dashboard |
| AI receipt book and timeline | no | no | partial | `pledge_collateral` maps to market (`decision-trace.ts:86`); `record_warehouse_receipt` is unmapped; no lot timeline |
| Empty state | partial | yes | yes | "No pledged lots. Pledge a receipted lot to raise the borrowing base." (`finance-desk.tsx:282-286`); no receipt teaching state |

Legend: yes = the mode exposes the task end to end; partial = data or a generic form exists but the decision-critical piece is missing; no = absent from that mode.

## Gaps

- **The receipt is not on the lot.** The storage lot card (`storage-desk.tsx:169-236`) never reads `lender.pledgedCollateralIds`, `warehouseReceipt` or `lienReleased`, so the chain lives in a different desk from the grain.
- **No guided receipt action.** `record_warehouse_receipt` (`finance-credit.ts:1361-1404`) is reachable only through the Manual tool index; the catalog has `pledge` (`action-catalog.ts:1364-1368`) but no `Record warehouse receipt`.
- **The pledge form asks for an id.** `collateral_id` is a text field with a label (`action-fields.ts:947`) even though the stored lots are known (`entity-options.ts:354-374` maps `lotId`/`lot_id` only).
- **No advance preview.** Eligible value x 60% advance (`credit.ts:965`) is returned only after the pledge (`finance-credit.ts:883-890`), not before confirm.
- **No sale-guard front end.** A pledged lot can be staged for sale and only refused at dispatch (`lender.ts:940-965`); the sale gate does not include the lien (`sale-estimate.ts:188-290`) and `SaleableLotView` has no pledged flag (`protocol.ts:1093-1125`).
- **No release receipt.** The player cannot see payoff, remaining debt, cleared pledge or the re-enabled sale (`finance-credit.ts:975-985`).
- **No receipt identity in the game.** The receipt key is an applications marker (`lender.ts:153-165`); nothing shows a short receipt id, issue day or status (`active`, `pledged`, `released`, `void`) on a card.
- **NAV has no per-lot story.** Grain is one NAV bucket (`finance-plan.ts:441-479`); a pledge changes no NAV label, and a sale removes value without a reconcile note.
- **No empty-state teaching.** The lender shelf explains pledged lots (`finance-desk.tsx:282-286`) but the stored-grain side never says "a receipt can unlock credit without selling".
- **The AI cockpit cannot follow a lot.** `record_warehouse_receipt` falls to `other`; `pledge_collateral` is a market line (`decision-trace.ts:86`); there is no receipt book.

## Proposed UX

- **Money desk > Stored grain:** one row per stored lot - crop, bin, quantity, estimated value, a status chip (`In storage`, `Receipted`, `Pledged`, `Released`) and one primary action. The same row is the only place the chain grows, and the lot id stays stable through every step.
- **Receipt step:** a small sheet naming the lot, quantity and warehouse, with the sentence "A receipt does not sell the grain or post cash." On confirm, stamp a short receipt id on the row with a copy button.
- **Pledge preview:** eligible value, the 60% advance as a plain sentence, the advance amount, new headroom, and the warning "You cannot sell this grain until you pay off and release the lien."
- **Pledged row:** principal, accrued interest, payoff amount, next payment day, `Pay off` and `Release` states, each with its block reason printed.
- **Blocked-sale card:** "This lot is pledged to the lender. Release the lien before selling." with `Release lien` and `Pledge another lot`, shared by every sale outlet.
- **Release receipt:** payoff, remaining debt, cleared pledge, lot status `released` and a `Sell now` link that stays visible.
- **Empty state:** "No stored grain receipts. If you have grain in storage, a receipt can unlock credit without selling it."

## Data and server needs

- Add receipt state (`none`, `active`, `pledged`, `released`, `void`), short receipt id, issue day, pledged value and lien state to the storage lot view, sourced from `lender.ts:153-185` and `lienSaleStatusForLot` (`:903-920`).
- Add a `pledged` flag and `lienEnablingTool` to `SaleableLotView` (`protocol.ts:1093-1125`) so the sale gate can block before dispatch.
- Return a receipt payload (lot, quantity, warehouse, receipt id, issue day, status) from `record_warehouse_receipt` (`finance-credit.ts:1361-1404`).
- Return a release receipt (payoff, remaining debt, base after) from `release_lien` and `pay_off_lien` (`finance-credit.ts:897-1115`).
- Populate `collateral_id` in the action form from stored lots, machines and structures instead of free text (`entity-options.ts`).
- Expose the NAV line for stored versus pledged grain with a reconcile note (`finance-plan.ts:441-479`).

## Accessibility

- The status chain is words and steps, not colour; a progress list is available to screen readers.
- Receipt ids are short with a copy button and the full value on focus; they wrap instead of truncating at 360 px.
- Forms keep required fields first and explain the advance rate with an example.
- Keyboard path lot -> action -> preview -> confirm, with focus returning to the lot row.
- Money carries separators, units and a sign where relevant; reduced motion removes card transitions only.
- At 360 px the lot status chain, pledge row and release receipt stack in one column with 44 px actions and no horizontal overflow.

## Player mental model and learnability

- **Prerequisites:** the student knows stored grain has value and that a lender can take it as security.
- **Likely misconception:** a receipt is a sale; the lot card must show the same lot id through receipt, pledge and release, and say no cash posts at the receipt step.
- **First success:** record a receipt on a stored lot, pledge it, see the advance, then release and sell.
- **Teaching order:** stored lot, receipt, pledge and advance, the blocked sale, payoff and release, final sale.
- **Safe practice:** one small lot with a small advance makes the first full cycle cheap to repeat.

## Usability risks

- **Trying to sell before release** - prevention: the `Pledged` badge and sale guard appear everywhere the lot appears; recovery: the blocked-sale card names the lien and offers release or another pledge.
- **Confusing receipt status with sale status** - prevention: the chip reads `In storage`, `Receipted`, `Pledged` or `Released`, never "sold"; recovery: the detail shows the chain as steps.
- **Paying off without enough cash** - prevention: the payoff sheet shows the amount and cash after; recovery: the shortfall offers `Sell another lot` or the emergency micro-loan.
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
- **Advance posted** (level 3, earned milestone): the cash line lands separately from the pledge line; reduced motion: final lines; sound: none.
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
- [ ] Every blocked sale names the lien and the release action before dispatch.
- [ ] Payoff and release post once, and the sale reopens visibly.
- [ ] NAV counts the stored grain once and removes it on sale.
- [ ] The AI cockpit can follow one lot from receipt to sale.
- [ ] No raw tool name, JSON or receipt id leads the lot card or blocked-sale card; the lot is named by crop, bin and quantity.
- [ ] A test names the single advance/payoff/release posting and the blocked-sale enabling action.

## Core dependencies (out of scope)

- Receipt records, eligible collateral, advance rates and lien guards are engine-owned.
- The receiver/warehouse entity and receipt identity must come from state, not a caller-invented id.
- A structured sale-block reason with an enabling tool is needed for the blocked-sale card.
- Payoff and release must remain engine-gated; the UI cannot bypass them.
- The NAV treatment of stored versus pledged grain must be readable from the scoring view.
