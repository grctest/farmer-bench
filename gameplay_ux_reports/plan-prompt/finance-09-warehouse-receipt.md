# Warehouse receipt - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/finance-09-warehouse-receipt.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - a receipt can be filed and is enforced as a pledge prerequisite, and the Money desk shows the aggregate borrowing base, but the stored lot card never shows its receipt or pledge state and there is no receipt-to-sale chain UI.

## What the prompt asks for

- The chain taught end to end: stored lot -> receipt -> pledge -> advance -> sale guard -> payoff -> release -> sale.
- Every step visible on the same lot card, so the player never loses track of committed grain.
- The receipt shown as not a sale: the grain stays yours but is locked while pledged.
- A sale guard that is friendly and firm: a blocked sale explains the lien and the exact release action.
- Proof the loop settles once: one advance, one payoff, one release, one sale, one NAV bucket.
- Stored lot row with `In storage`, `Receipted`, `Pledged`, `Released` and a value.
- Receipt detail, pledge preview, pledge row, blocked-sale card, release receipt with `Sell now`, records and empty state.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Stored lot card with receipt/pledge status | no | no | no | `StorageDesk` lot rows show quality flags only (`storage-desk.tsx:82-141`); `StorageDeskView` lots carry no receipt or pledge fields (`protocol.ts` storage view) |
| Record a receipt | partial | partial | no | `record_warehouse_receipt` exists (`finance-credit.ts:1359-1398`) and is finance-domain so dry-run works (`registry.ts:218-230`); it is not curated, so it is only in All farm tools (`action-catalog.ts:1252-1268`) |
| Receipt gates pledge | yes | yes | no | `pledge_collateral` refuses stored grain without a live receipt with `INELIGIBLE_COLLATERAL` and `enablingTool: record_warehouse_receipt` (`finance-credit.ts:814-830`) |
| Pledge and advance preview | partial | partial | no | `pledge` is curated (`action-catalog.ts:932-938`); dry-run returns `advancePct`, `collateralValueCents` and `borrowingHeadroomCents` (`finance-credit.ts:870-890`), shown as a flattened detail list (`action-dialog.tsx:249-357`) |
| Borrowing base and headroom visible | partial | partial | no | Money desk borrowing-base panel with collateral, borrowed, derived headroom and lien badge (`finance-desk.tsx:581-674`) |
| Blocked sale names lien and release | partial | partial | no | `SALE_REQUIRES_LIEN_RELEASE` is a held outcome (`outcome-banner.tsx:20-28`); the guard returns `pay_off_lien` or `release_lien` (`lender.ts:860-870`); the banner shows a raw `Open release_lien` button (`outcome-banner.tsx:221-231`) |
| Payoff and release | partial | partial | no | `pay_off_lien` and `release_lien` exist and are payoff-gated (`finance-credit.ts:895-1030`); neither is curated |
| Release receipt with `Sell now` | no | no | no | No receipt surface; the outcome banner is the only feedback (`outcome-banner.tsx:197-239`) |
| NAV counts the lot once | partial | partial | no | NAV breakdown lists generic asset buckets (`finance-desk.tsx:773-806`); no lot-level `Counts in NAV` label or reconcile note |
| AI receipt book | no | no | no | `desks.lender` is projected (`observation.ts:633`) but untyped (`protocol.ts:952`) and unrendered |

Legend: yes = the mode has a working surface today; partial = reachable but missing the decision-critical piece; no = absent.

## Gaps

- No stored-lot status chain: the lot id is shown in storage and in `SaleableLots` (`market-depth.tsx:52-215`), but neither surface says `Receipted`, `Pledged` or `Released`, even though the engine tracks each marker (`lender.ts:153-185`).
- `lenderObservation` already publishes per-lot `warehouseReceipt`, `payoffReady`, `lienReleased`, plus `receiptedGrainCents` and `advanceCents` (`observe.ts:3302-3308`), and the desk is dropped on the floor by `protocol.ts:952`.
- Receipt identity is invisible: the receipt is an application marker `warehouse_receipt:<lotId>` (`lender.ts:153-165`), and the tool returns `receiptKey` and `valueCents` (`finance-credit.ts:1386-1393`), but no receipt detail card shows it.
- The pledge preview is a generic dry-run detail list, not the sentence "Pledging 5,000 bu at $4.40 gives $15,400 of collateral value and unlocks $11,000 of headroom at the 70% advance rate."
- The blocked sale is only discovered after attempting it, and its recovery button exposes a tool name instead of a `Release lien` card naming the lender and the lot.
- Payoff and release history is not inspectable; there is no per-lot timeline or receipt record.
- No NAV label or reconcile note tying the stored lot to one asset bucket.
- No empty state for the stored grain section beyond the storage desk's generic text.

## Proposed UX

- **Money desk > Stored grain section:** one row per stored lot with crop, quantity, location, estimated value, a status chain chip (`In storage` -> `Receipted` -> `Pledged` -> `Released`) and one primary action (`Record warehouse receipt`, `Pledge`, `Release`, `Sell`). The same lot id persists through every step.
- **Receipt detail card:** lot, quantity, warehouse, short receipt id with a copy button (full value on focus), issue day, status (`active`, `pledged`, `released`, `void`), and a decorative-only stamp visual.
- **Pledge preview:** eligible value, advance rate as one sentence, advance amount, new headroom, and the consent line "You cannot sell this grain until you pay off and release the lien."
- **Pledge row:** lender, principal, accrued interest, payoff amount, next payment day, and `Pay off` / `Release` states.
- **Blocked-sale card:** "This lot is pledged to the lender. Release the lien before selling." with `Release lien`, `Pledge another lot` and `Cancel sale` - the same wording at every outlet.
- **Release receipt:** payoff, remaining debt, cleared pledge, lot status `released`, and a `Sell now` link that reopens the sale with the lot preselected.
- **Grain capital chore group** appears when a lot is eligible, with `Record receipt`, `Pledge` and `Release`.
- **Records > Receipts:** all receipts and pledges with filters and ledger links.
- **Empty state:** "No stored grain receipts. If you have grain in storage, a receipt can unlock credit without selling it."

## Data and server needs

- Add receipt and lien status to storage lot views and `SaleableLotView` from `lienSaleStatusForLot` (`lender.ts:901-925`) and `hasWarehouseReceipt` (`lender.ts:161-165`).
- Type `desks.lender` in `protocol.ts` (`protocol.ts:952`) and project `pledgedLots`, `receiptedGrainCents`, `advanceCents`, `nextCovenantCheckDay`, `enablingTool` and `payoffEnablingTool` (`observe.ts:3270-3320`).
- Curate `record-warehouse-receipt`, `pledge-collateral`, `pay-off-lien` and `release-lien` with lot entity pickers and dry-run previews.
- Carry the payoff artifact and remaining debt into the release receipt details (`finance-credit.ts:995-1030`).
- Expose the stored-grain NAV bucket id so the lot card can label `Counts in NAV` and reconcile after sale.

## Accessibility

- The status chain is expressed as words and steps, not colour; a progress list is available to screen readers.
- Receipt ids are short with a copy button and the full value on focus.
- Forms keep required fields first and explain the advance rate with an example.
- Keyboard path lot -> action -> preview -> confirm; money has separators, units and a sign where relevant.
- Reduced motion removes card transitions only.

## Player mental model and learnability

- **Prerequisites:** the student knows stored grain has value and a lender can take it as security.
- **Likely misconception:** a receipt is a sale. The receipt changes no ownership and posts no cash; the lot card must keep the same id through receipt, pledge and release.
- **First success:** record a receipt on a stored lot, pledge it, see the advance, then release and sell.
- **Teaching order:** stored lot, receipt, pledge and advance, the blocked sale, payoff and release, final sale.
- **Safe practice:** one small lot with a small advance so the first full cycle is cheap to repeat.

## Usability risks

- **Trying to sell before release** - prevention: the `Pledged` badge and sale guard appear everywhere the lot appears; recovery: the blocked-sale card names the lien and offers `Release lien` or `Pledge another lot`.
- **Confusing receipt status with sale status** - prevention: the pill reads `In storage`, `Receipted`, `Pledged` or `Released`, never "sold"; recovery: the detail shows the chain as steps.
- **Paying off without enough cash** - prevention: the payoff sheet shows the amount and cash after; recovery: the shortfall offers `Sell another lot` or `Emergency microloan`.
- **Trust risk: double-counting NAV** - prevention: the NAV label appears once on the lot; recovery: the reconcile note shows the asset removed on sale.

## Emotional experience and pacing

- **Before:** the pleasant discovery that stored grain can unlock cash.
- **During:** step-by-step confidence as the lot card changes state.
- **After:** satisfaction at a clean release and sale.
- **Peak and ending:** the advance landing is the peak; the release receipt with `Sell now` is the ending.

## Juice and feedback moments

- **Receipt recorded** (level 2): a receipt id stamps onto the lot row; reduced motion: instant stamp; sound: paper, opt-in.
- **Advance posted** (level 3, milestone only): the cash line lands separately from the pledge line; reduced motion: final lines; sound: none.
- **Blocked sale** (level 1): the card explains the lien with the release button; reduced motion: same; sound: none.
- **Release** (level 2): the badge clears and the sale button visibly returns; reduced motion: instant state; sound: none.

## Open questions

- Do students distinguish receipt, pledge and sale after one cycle, or does it take two?
- Is the advance rate better taught as a sentence or as an interactive example?
- What is the right first lot size to make the chain feel worth it?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can explain the difference between storing, receipting, pledging and selling.
- [ ] The borrowing advance is shown before the pledge is confirmed.
- [ ] Every blocked sale names the lien and the release action.
- [ ] Payoff and release post once, and the sale reopens visibly.
- [ ] NAV counts the stored grain once and removes it on sale.
- [ ] The AI cockpit can follow one lot from receipt to sale.

## Core dependencies (out of scope)

- Receipt records, eligible collateral, advance rates and lien guards are engine-owned (`lender.ts:153-185`, `finance-credit.ts:814-830`).
- The receiver/warehouse entity and receipt identity must come from state, not a caller-invented id.
- A structured sale-block reason with an enabling tool is needed for the blocked-sale card.
- Payoff and release must remain engine-gated; the UI cannot bypass them.
- The NAV treatment of stored versus pledged grain must be readable from the scoring view.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-11-finance-programs-land-and-competitors.md`):
  - lender/tax cards
- **Still open** (this report's own Gaps):
  - No stored-lot status chain: the lot id is shown in storage and in `SaleableLots` (`market-depth.tsx:52-215`), but neither surface says `Receipted`, `Pledged` or `Released`, even though the engine tracks each marker (`lender.ts:153-185`). - _likely addressed - verify_ (wave: "lender/tax cards")
  - `lenderObservation` already publishes per-lot `warehouseReceipt`, `payoffReady`, `lienReleased`, plus `receiptedGrainCents` and `advanceCents` (`observe.ts:3302-3308`), and the desk is dropped on the floor by `protocol.ts:952`. - _likely addressed - verify_ (wave: "lender/tax cards")
  - Receipt identity is invisible: the receipt is an application marker `warehouse_receipt:<lotId>` (`lender.ts:153-165`), and the tool returns `receiptKey` and `valueCents` (`finance-credit.ts:1386-1393`), but no receipt detail card shows it. - _likely addressed - verify_ (wave: "lender/tax cards")
  - The pledge preview is a generic dry-run detail list, not the sentence "Pledging 5,000 bu at $4.40 gives $15,400 of collateral value and unlocks $11,000 of headroom at the 70% advance rate." - still open
  - The blocked sale is only discovered after attempting it, and its recovery button exposes a tool name instead of a `Release lien` card naming the lender and the lot. - _likely addressed - verify_ (wave: "lender/tax cards")
  - Payoff and release history is not inspectable; there is no per-lot timeline or receipt record. - still open
  - No NAV label or reconcile note tying the stored lot to one asset bucket. - still open
  - No empty state for the stored grain section beyond the storage desk's generic text. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
