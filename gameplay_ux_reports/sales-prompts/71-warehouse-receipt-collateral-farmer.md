# Warehouse receipts as loan collateral - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/71-warehouse-receipt-collateral-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine has a real lien: receipts, pledges, payoff-gated release and a hard `SALE_REQUIRES_LIEN_RELEASE` block at every outlet, and the finance desk shows a borrowing-base panel with a lien badge, but a lot never carries a padlock, the sale wizards never warn before the attempt, and there is no pledge, payoff or release flow in the UI.

## What the prompt asks for

- A Lender card with borrowing base, drawn, available credit, interest, due day and a review status.
- A collateral drawer: eligible lots with quantity, value, receipt id and pledge state; ineligible lots greyed out with a reason.
- A lien badge - padlock plus "Pledged" - on every pledged lot in holdings and in every sale dialog.
- A blocked-sale card: "This lot is pledged as collateral. Pay off the loan to release it", with "Pay off" and "View loan".
- A payoff preview: principal, interest, total, and the credit and NAV effects.
- A pledge flow that locks one lot, raises the base once, and refuses duplicates; a release that clears the lien visibly before a sale.
- Warnings: no warehouse receipt, operating line due soon, second pledge refused.
- An empty state when no stored grain is eligible.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Lender card with base, drawn, available, due day | partial | partial | no | Borrowing base panel (`finance-desk.tsx:581-674`); credit line and obligations are separate panels |
| Collateral drawer with eligible/ineligible lots | no | no | no | No drawer; records search only (`storage-desk.tsx:451-492`) |
| Padlock lien badge on lots and sale dialogs | no | no | no | No pledge/lien state in `storage-desk.tsx`, `market-depth.tsx` or `grain-sale-wizard.tsx` |
| Blocked-sale card with Pay off / View loan | partial | partial | no | Engine refuses with `SALE_REQUIRES_LIEN_RELEASE` (`errors.ts:52,98`); UI shows only the error |
| Pledge, pay off, release flows | partial | partial | no | Tools exist (`finance-credit.ts:778,895,995`); "Pledge collateral" is a catalog action (`action-catalog.ts:928-933`) |
| Payoff preview with credit and NAV effects | no | partial | no | Loan detail shows principal/rate/payment/due/remaining (`finance-desk.tsx:310-344`); no payoff or NAV delta |
| Warehouse receipt state per lot | no | partial | no | `record_warehouse_receipt` (`finance-credit.ts:1359`); records list only |
| Financing job view | no | no | no | `AIScreen.tsx` streams logs and a timeline only |

Legend: yes = the flow exists end to end; partial = the data or a control exists but the flow is generic or incomplete; no = nothing surfaces it.

## Gaps

- `desks.lender` is forwarded from the engine (`observation.ts:625-639`) and declared in `DeskViews` (`protocol.ts:952`) but typed `unknown` and rendered nowhere; no `LenderDesk` component exists.
- The lot passport shows quality, moisture, temperature and holds (`storage-desk.tsx:82-141,152-250`) but no receipt id, pledge state or lien; `STORAGE_KIND` matches receipt records (`storage-desk.tsx:20`) without joining them to lots.
- The sale wizard lists lots by quality and net quote only (`grain-sale-wizard.tsx:11,31-53`); the haul wizard likewise (`haul-settle-wizard.tsx:29-77`). Neither can mark a pledged lot, so the block arrives after commitment.
- The engine blocks sales at the outlet (`lender.ts:840-961`, `market-system.ts:1567`), but `language.ts` has no plain explanation for the code beyond `errors.ts:98`, and the dialog does not offer the release path.
- Pledge is a generic catalog action with a schema form; no screen shows collateral value, advance amount, interest or the exact lots being locked before commitment.
- `pay_off_lien` and `release_lien` exist as tools (`finance-credit.ts:895-1090`) but nothing in the UI sequences payoff -> release -> sell; the borrowing-base panel only shows a lien status badge (`finance-desk.tsx:649-670`).
- The collateral table shows value, lien and ratio per asset (`finance-desk.tsx:1171-1246`, `finance-plan.ts:238-263`) but not per lot, not eligibility, and not the receipt that supports it.
- No journal/timeline moment for pledge, borrow, payoff or release beyond the generic turn envelope; the NAV effect of a pledge is never stated.
- No empty state distinguishes "no stored grain" from "no eligible receipt".

## Proposed UX

- **Lender card** on the money desk: borrowing base, drawn, available credit as a small three-number strip, the interest rate and due-day chip, one primary verb ("Pledge grain" when eligible lots exist, otherwise "Borrow"). It replaces neither the credit-line nor the collateral panel; it links to them.
- **Collateral drawer** below the card: eligible lots first (lot id, crop, quantity and unit, receipt id, value, advance, pledge state), then ineligible lots greyed with a reason ("no warehouse receipt", "receipt stale", "already in a delivery"). A footer sums eligible value and available credit.
- **Lien badge**: a padlock icon plus the word "Pledged" on every pledged lot row - storage passport, market sale wizard lot list, haul wizard lot list, settlement contract list. Icon and word together; never color alone.
- **Pledge flow**: choose lot -> preview (collateral value, advance rate, credit gained, interest if drawn, the exact lot) -> confirm. The journal says "Pledged lot SUN-42: borrowing base +$8,400; loan drawn $5,900".
- **Borrow**: amount capped at available credit with the maximum and the shortfall shown inline when typed over.
- **Payoff preview**: principal, accrued interest, total, credit after payoff, and the NAV effect (none) in one receipt-style block.
- **Release**: after payoff, the pledged lot card offers "Release lien"; on confirm the padlock opens and the lot becomes sellable, with a journal line.
- **Blocked-sale card** in every outlet: "This lot is pledged as collateral. Pay off the loan to release it", with "Pay off" and "View loan"; the sale stays blocked until the release posts.
- **Duplicate pledge**: the lot row shows the existing pledge and "View pledge" instead of a second Pledge button.
- **Empty state**: "No stored grain eligible for a receipt yet. Harvest and store grain first."
- **Manual**: the lender record page (typed from `desks.lender`) with a pledge table, payoff and release verbs; compact, no wizard.
- **AI cockpit**: a financing job view listing the model's pledge and release decisions and any sale it attempted while pledged, as static rows labelled `AI`.

## Data and server needs

- Type and project `DeskViews.lender` (`protocol.ts:952`, `observation.ts:633`): `borrowingBaseCents`, `drawnCents`, `availableCents`, `interestRatePct`, `accruedInterestCents`, `dueDay`, `reviewStatus`, `lienStatus`, `lienReleased`.
- Add `PledgeRowView[]`: `lotId`, `cropId`, `quantity`, `unit`, `valueCents`, `receiptId`, `receiptStatus`, `advanceRatePct`, `eligible`, `ineligibleReason`, `pledged`, `pledgeId`, `lienCents`.
- Add `lien: { pledged, pledgeId, releaseStatus }` to `SaleableLotView` so every sale and haul surface can badge a lot without joining records client-side.
- Add `PayoffPreviewView`: `principalCents`, `interestCents`, `totalCents`, `creditAfterCents`, `navDeltaCents`; derive it from the lender projection, not from client arithmetic.
- Expose the receipt/pledge/release state already held in `programsState.applications` (`lender.ts:564-576,632-652`) through the bounded desk projection rather than a new engine concept.
- Keep `record_warehouse_receipt`, `pledge_collateral`, `pay_off_lien` and `release_lien` as the only writers (`finance-credit.ts:778,895,995,1359`); dry-run is already available for the finance and storage domains (`registry.ts:218-230`), so the preview can use it.

## Accessibility

- The lien state is a padlock icon plus the word "Pledged", never a color or an icon alone.
- Keyboard path: Lender card -> collateral drawer -> lot -> pledge -> payoff -> release; every dialog traps focus and has a visible cancel.
- Money uses currency, thousands separators and tabular figures; quantities carry their unit.
- The collateral and pledge tables have headers, captions and a summary row.
- Confirmation dialogs state the irreversible effect in words before the button.
- Reduced motion: the padlock snaps and the base number updates instantly; no animation carries meaning.

## Player mental model and learnability

- **Prerequisites:** the student stores grain in a bin and knows a loan is money borrowed against an obligation.
- **Likely misconception:** pledged grain can still be sold. The lien blocks every outlet, so the lot badge and the blocked-sale card must say "pledged" before a sale is attempted.
- **First success:** pledge one receipt-backed lot, borrow against it, pay it off, release the lien and sell the grain.
- **Teaching order:** read the borrowing base -> pledge -> borrow -> pay off -> release -> sell -> check NAV.
- **Safe practice:** the first lender tutorial runs pledge -> borrow -> release -> sell on a single lot with a strong receipt and no due-day pressure.

## Usability risks

- **Trying to sell a pledged lot** - prevention: a padlock badge on the lot in holdings and in every sale dialog; recovery: the blocked-sale card offers "Pay off" and "View loan".
- **Double-pledging one lot** - prevention: the pledge action refuses an already-pledged lot and the row shows the existing lien; recovery: "View pledge" opens it.
- **Borrowing more than the base allows** - prevention: the borrow field caps at available credit; recovery: the field shows the maximum and the shortfall.
- **Paying off without a release** - prevention: the payoff preview shows principal, interest and the release step; recovery: the pledged-lot card offers "Release" once fully paid.
- **Trust risk - believing a pledge raises net worth** - prevention: the pledge preview says "credit +$8,400, NAV unchanged"; recovery: the NAV breakdown reconciles assets, liabilities and the residual after the loan draws (`finance-desk.tsx:773-806`).

## Emotional experience and pacing

- **Before:** pragmatism - the grain in the bin is idle capital.
- **During:** careful deal-making as the base, interest and due day are weighed; the numbers stay quiet.
- **After:** satisfaction at a cleared lien and a clean sale; tension near the due day.
- **Peak and ending:** the release clearing the padlock is the peak; the sale and the single NAV change is the ending. Remove the feeling that the bank could quietly take the grain.

## Juice and feedback moments

- **Pledge** (level 2): the padlock snaps onto the lot and the borrowing base rises once; reduced motion: instant badge and number; sound: latch click, opt-in.
- **Borrow** (level 1): available credit converts into drawn cash with a short number transition; reduced motion: same; sound: none.
- **Payoff preview** (level 1): principal, interest and total settle into one line with the NAV effect; reduced motion: same; sound: none.
- **Release** (level 2): the padlock opens and the lot becomes sellable; reduced motion: instant badge change; sound: none.
- **Blocked sale** (level 1): the lot row keeps its padlock and the card explains the release path; reduced motion: same; sound: none.
- **AI financing job view** (level 0-1): static rows for pledge, release and blocked sale labelled `AI`; reduced motion: same; sound: none.

## Open questions

- Should the operating line ever call in a loan, and how would the player be warned?
- Is a padlock the clearest lien metaphor, or does it need the word "Pledged" everywhere (it has it)?
- Do students understand that a pledge raises credit but not net worth?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can pledge, borrow, pay off, release and sell without reading JSON or a tool name.
- [ ] Eligible versus ineligible lots are distinguished with a reason.
- [ ] The borrowing base rises once per pledge and a duplicate pledge is refused.
- [ ] Every sale outlet blocks a pledged lot and offers the release path.
- [ ] The payoff preview shows principal, interest and the NAV effect.
- [ ] The release is confirmed visibly before the sale is possible.
- [ ] All money movements appear in the journal/inbox.
- [ ] A forged "released" argument from the player does not unlock a lot.

## Core dependencies (out of scope)

- The advance rate, interest, collateral eligibility rules and NAV treatment are engine calibration.
- Warehouse receipt issuance and lien state are engine/state rules.
- Whether the lien is hard-blocking or memo-only is a core enforcement decision; the player-facing requirement is that a pledged lot cannot settle.
- The operating-line due day and review package are lender rules.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - `desks.lender` is forwarded from the engine (`observation.ts:625-639`) and declared in `DeskViews` (`protocol.ts:952`) but typed `unknown` and rendered nowhere; no `LenderDesk` component exists.
  - The lot passport shows quality, moisture, temperature and holds (`storage-desk.tsx:82-141,152-250`) but no receipt id, pledge state or lien; `STORAGE_KIND` matches receipt records (`storage-desk.tsx:20`) without joining them to lots.
  - The sale wizard lists lots by quality and net quote only (`grain-sale-wizard.tsx:11,31-53`); the haul wizard likewise (`haul-settle-wizard.tsx:29-77`). Neither can mark a pledged lot, so the block arrives after commitment.
  - The engine blocks sales at the outlet (`lender.ts:840-961`, `market-system.ts:1567`), but `language.ts` has no plain explanation for the code beyond `errors.ts:98`, and the dialog does not offer the release path.
  - Pledge is a generic catalog action with a schema form; no screen shows collateral value, advance amount, interest or the exact lots being locked before commitment.
  - `pay_off_lien` and `release_lien` exist as tools (`finance-credit.ts:895-1090`) but nothing in the UI sequences payoff -> release -> sell; the borrowing-base panel only shows a lien status badge (`finance-desk.tsx:649-670`).
  - The collateral table shows value, lien and ratio per asset (`finance-desk.tsx:1171-1246`, `finance-plan.ts:238-263`) but not per lot, not eligibility, and not the receipt that supports it.
  - No journal/timeline moment for pledge, borrow, payoff or release beyond the generic turn envelope; the NAV effect of a pledge is never stated.
  - No empty state distinguishes "no stored grain" from "no eligible receipt".
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
