# Warehouse receipts as loan collateral - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/71-warehouse-receipt-collateral-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine has a complete, fail-closed lien cycle: a receipt must exist before a stored lot can be pledged, a duplicate pledge is refused, the pledged sale is hard-blocked at every consumed-lot outlet with `SALE_REQUIRES_LIEN_RELEASE`, a payoff artifact gates the release, and the lender observation publishes each pledged lot's receipt, payoff and lien state plus the borrowing base; but the dashboard shows this as one shelf table and a payoff button, with no lien badge on holdings or sale dialogs, no collateral picker, no release button, no payoff or NAV preview, and a borrowing-base panel that reads generic records instead of the lender slice.

## What the prompt asks for

- Collateral made legible: which stored lots are eligible, what they are worth and how much credit they support.
- Pledging as a deliberate action: one pledge per lot, a visible lien badge and a borrowing base that rises once.
- An honest sale guard: a pledged lot blocked at every outlet with a `pay off the lien` path.
- A satisfying release: pay off, get the release, sell, and see NAV change once.
- Double-dipping prevented: stale or duplicated pledges fail closed.
- Guided Farm: a Lender card, a lien badge on each lot and an inbox reminder before the operating-line due day.
- Manual: Money & Risk > Lender (pledge, borrow, pay off, release) plus Holdings and Markets.
- AI cockpit: a financing job view of the collateral read, pledge, release and any blocked sale.
- A collateral drawer listing eligible lots with quantity, value, receipt id and pledge state, with ineligible lots greyed and reasoned.
- Borrow and payoff dialogs with bounded amount fields, defaults and an interest/payoff preview.
- A payoff preview naming principal, interest, total and the credit and NAV effects.
- Blocked-sale, empty-state and failure cards (`already pledged`, `stale receipt`, `payoff exceeds cash`).
- In-dialog receipts for pledge, borrow, payoff and release, each offering the next step.
- Accessibility: keyboard path, padlock plus the word "Pledged", tabular money, table headers, focus-trapped dialogs, 360 px bottom sheets, 44 px targets and an axe-clean card and dialogs.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Lender card with base, drawn, available, interest, due day | partial | partial | no | The lender shelf shows advance, receipted grain, covenant day and enforcement (`src/_astro/src/components/game/finance-desk.tsx:239-350`); there is no drawn, available, interest or due-day line, and the "Borrowing base" panel reads generic records instead of the slice (`src/_astro/src/components/game/finance-desk.tsx:1121`, `:1244-1300`; `src/_astro/src/game/finance-plan.ts:584-628`). |
| Collateral drawer of eligible lots with reasons | no | no | no | No eligible-lot list exists; `collateral_id` has no options (`src/_astro/src/game/entity-options.ts`), so the pledge field reads no records available and asks for a typed id. |
| Pledge one lot, deliberately | partial | partial | no | `pledge_collateral` is in the catalog (`src/_astro/src/game/action-catalog.ts:1366-1374`) with `collateral_id`, `loan_id`, `collateral_value_cents` (`src/_astro/src/game/action-fields.ts:973-977`); the engine refuses a second pledge and reports `alreadyPledged` (`src/farmbench/tools/registry/finance-credit.ts:847-885`). |
| Lien badge on lots and sale dialogs | no | no | no | Only the lender shelf table prints receipt/payoff/lien cells (`src/_astro/src/components/game/finance-desk.tsx:281-345`); the Storage and Market desks have no lien state. |
| Pledged lot blocked at every outlet | yes | yes | no | `lienSaleGuard` and `lienSaleStatusForLot` (`src/farmbench/engine/lender.ts:842-930`), the spot path (`src/farmbench/engine/market-system.ts:1566`), contract delivery and perennial blocks (`src/farmbench/engine/perennial-blocks.ts:1184`, `:1360`); the refusal text is shown only after the attempt (`src/_astro/src/game/language.ts`). |
| Release after payoff | partial | partial | no | `release_lien` is in the catalog (`src/_astro/src/game/action-catalog.ts:1374-1382`); the shelf offers only `Pay off` when `payoffReady` (`src/_astro/src/components/game/finance-desk.tsx:327-342`) and never a per-lot `Release`. |
| Payoff preview with principal, interest, NAV | no | no | no | The generic Review dry-run lists changed sections and settlement keys (`src/_astro/src/components/game/action-dialog.tsx:516-560`), but no payoff or NAV effect is derived; the summary's amount lines cover only borrow, repay, payroll and margin (`src/_astro/src/game/action-summary.ts`). |
| Borrow capped at available credit | no | partial | no | The operating-line forms carry a bare `amountCents` (`src/_astro/src/game/action-fields.ts:978-980`); the headroom is not shown beside it and the cap is engine-side (`src/farmbench/engine/finance.ts`). |
| Stale or duplicated pledge fails closed | partial | partial | no | A stored lot without a live receipt is refused (`src/farmbench/tools/registry/finance-credit.ts:812-828`), but receipt freshness is not surfaced before the attempt. |
| Warehouse receipt filed | partial | partial | no | `record_warehouse_receipt` is a raw tool (`src/farmbench/tools/registry/finance-credit.ts`); the Storage desk shows no receipt state for a lot (`src/_astro/src/components/game/storage-desk.tsx`). |
| In-dialog receipt for pledge/borrow/payoff/release | partial | partial | no | The shared `ToolReceipt` prints settlement-shaped detail keys and a cash span when the result carries both sides (`src/_astro/src/components/game/action-dialog.tsx:1043-1090`); no next-step offer exists. |
| AI cockpit financing job view | no | no | partial | The decision trace groups the pledge/borrow calls under their domains (`src/_astro/src/game/decision-trace.ts`); no collateral or lien summary. |

Legend: yes = the surface exists and is named for this feature; partial = reachable only through a generic tool form, a flat fact or a raw slice; no = nothing in the dashboard.

## Gaps

- The lender slice is almost unused: `pledgedLots`, `advanceCents`, `receiptedGrainCents`, `payoffReadyIds` and `releasedLienIds` are projected (`src/_elysia/app/src/protocol.ts:1862-1878`; `src/_elysia/app/src/sessions/observation.ts:1628-1660`) but only the table and a button read them (`src/_astro/src/components/game/finance-desk.tsx:239-350`).
- The "Borrowing base" panel derives from record fields (`src/_astro/src/game/finance-plan.ts:584-628`), not from `lender.advanceCents`, so it can say "No borrowing base or lien reported" on the same screen that shows an advance in the shelf header (`src/_astro/src/components/game/finance-desk.tsx:1121`).
- Pledging is a blind form: no lot list, no eligible/ineligible distinction, no receipt state, and no preview of the borrowing-base increase or the interest that follows.
- The lien is invisible until a sale fails: no padlock chip on holdings, no state in the sale wizard, and the refusal arrives as an after-submit code (`src/_astro/src/game/language.ts`) rather than a blocked card with `Pay off` and `View loan`.
- There is no `Release` action beside a paid-off lot; the shelf's only button is `Pay off` (`src/_astro/src/components/game/finance-desk.tsx:327-342`), even when `payoffReady` is true and the lien is still active.
- `pay_off_lien` posts the operating principal only and leaves interest and term debt outstanding (`src/farmbench/tools/registry/finance-credit.ts:1039-1046`), but the form shows no principal/interest split, no cash-after line and no NAV effect; the result does return `remainingDebtCents` and `enablingTool: release_lien` (`:1057-1064`), which no surface uses.
- The borrow field does not show available credit or cap the amount; the engine only enforces the line.
- Warehouse receipts have no surface at all: a lot cannot be seen as receipt-backed in Holdings, and the receipt tool is buried in the tool index.
- Ineligible collateral reasons (`INELIGIBLE_COLLATERAL`, `UNKNOWN_COLLATERAL`) arrive as post-submit messages (`src/farmbench/tools/registry/finance-credit.ts:820-840`), not as disabled rows with reasons.
- The empty state is absent; there is no `No stored grain eligible for a receipt yet` card, only the shelf's one line when a pledge exists (`src/_astro/src/components/game/finance-desk.tsx:281-284`).
- No reminder precedes the operating-line due day: the lender slice has no due day, and nothing in the finance calendar is named for the operating line (`src/farmbench/engine/observe-alerts.ts`).
- NAV changes from a sale or payoff are not attributed: the NAV breakdown is a static panel (`src/_astro/src/components/game/finance-desk.tsx:1436-1470`), with no before/after on the transaction.

## Proposed UX

- **Lender card** at the top of the Finance desk: `Borrowing base $18,400 - drawn $5,900 - available $12,500 - due day 320`, with `Pledge grain`, `Borrow` and `Review` buttons and a status chip `covenant clear` or `enforcement`. One card, no new desk.
- **Collateral drawer** inside the pledge flow: rows `Corn SUN-42 - 5,000 bu - $8,400 - receipt filed - not pledged`, with `Pledge` per row; rows without a receipt show `no warehouse receipt` and a `File a receipt` button; stale receipts show `stale - re-inspect storage` and are excluded from the base.
- **Pledge review**: `Pledging SUN-42 locks 5,000 bu corn (value $8,400). Borrowing base +$8,400, at an 80% advance = $6,720 available. You cannot sell this lot until the lien is released.` Then `Confirm`.
- **Borrow dialog**: amount stepper capped at available credit, `interest 9.5% APR`, `estimated 30-day interest $47.00`, and `cash $1,200 -> $7,920`.
- **Payoff preview**: `principal $5,900 - interest $47 - total $5,947`, `cash $7,920 -> $1,973`, `NAV unchanged; debt falls by $5,947`, and the note `the release step follows the payoff`.
- **Release**: a per-lot `Release lien` button that appears the moment `payoffReady` is true, with `Lien released - this lot can be sold`.
- **Lien badge**: a padlock chip with the word `Pledged` on every pledged lot in Holdings, the sale wizard, the contract book and the elevator ticket, plus the accessible name `Pledged to lender`.
- **Blocked sale card** in every sale outlet: `This lot is pledged as collateral. Pay off the loan to release it.` with `Pay off`, `View loan` and `Sell another lot`.
- **Receipts** for each verb: `Pledged SUN-42 - base +$8,400 - borrow now?` with `Borrow`, `Release` or `Done` as the next step.
- **Empty state** in the card: `No stored grain eligible for a receipt yet. Harvest and store grain first.`
- **Manual and AI cockpit**: each raw field names its engine meaning (`collateral` is a lot, machine or structure) and the cockpit strip reads `lender - pledge SUN-42 $8,400 - draw $5,900 - payoff $5,947 - release pending`.

## Data and server needs

- The lender slice already carries the pledged lots, payoff/release ids, borrowing base and receipted grain (`src/_elysia/app/src/protocol.ts:1862-1878`); add drawn, available, interest and due day to it, and have the Finance desk read the slice everywhere instead of re-deriving from records.
- Project warehouse receipt state per stored lot into the storage desk (`src/farmbench/engine/lender.ts:152-189`).
- Project per-lot lien status (`pledged`, `payoffReady`, `releaseRequired`, `enablingTool`) from `lienSaleStatusForLot` (`src/farmbench/engine/lender.ts:885-930`) into the lot rows and sale views, so the badge and the refusal cannot disagree.
- Add `record_warehouse_receipt`, `release_lien` and `pay_off_lien` to the curated sale surfaces with a real collateral picker built from pledged and pledgeable ids.
- Return the payoff split (principal, interest, remaining debt) and the borrowing-base delta from `pay_off_lien` and `pledge_collateral` (`src/farmbench/tools/registry/finance-credit.ts:847-885`, `:1039-1115`).
- Keep the advance rate, interest, eligibility and NAV treatment in the engine; the UI displays them (`src/farmbench/engine/credit.ts`; `src/farmbench/engine/lender.ts`).

## Accessibility

- Keyboard path: Lender card -> collateral row -> pledge review -> borrow -> payoff -> release -> sale.
- The lien state is a padlock icon plus the word `Pledged`, never colour alone; the lot row's accessible name repeats it.
- Money uses currency, thousands separators and tabular figures; the base delta reads `+$8,400.00`.
- Tables have headers and a summary row; the drawer rows are buttons with a full accessible name.
- Confirmation dialogs trap focus, close on Escape and return focus to the triggering row (`src/_astro/src/components/game/action-dialog.tsx:264`).
- At 360 px the drawer becomes a list with each lot's value on its own line and the dialogs become bottom sheets; amount fields, padlock rows and confirm keep 44 px targets.
- Reduced motion removes the padlock snap and the base count-up; the final state is shown.

## Player mental model and learnability

- **Prerequisites:** the student stores grain in a bin and knows a loan is money borrowed against an obligation.
- **Likely misconception:** pledged grain can still be sold. The lien blocks every outlet, so the padlock and the blocked-sale card must say `pledged` before a sale is attempted.
- **First success:** file a receipt, pledge one lot, borrow against it, pay it off, release the lien and sell the grain.
- **Teaching order:** read the borrowing base, file a receipt, pledge, borrow, pay off, release, sell, then check NAV.
- **Safe practice:** the first lender tutorial walks pledge -> borrow -> release -> sell on one lot with a small draw.

## Usability risks

- **Trying to sell a pledged lot** - prevention: the padlock is on the lot in Holdings and in every sale dialog; recovery: the blocked card offers `Pay off` and `View loan`.
- **Double-pledging one lot** - prevention: the drawer shows `already pledged` and disables the row; recovery: `View pledge` shows the existing lien.
- **Borrowing more than the base allows** - prevention: the field caps at available credit and shows the maximum; recovery: the shortfall is named.
- **Paying off without releasing** - prevention: the payoff receipt names the release step and the lot stays badged; recovery: the lot row shows `Release lien` the moment it is payable.
- **Trust risk: a stale receipt inflating the base** - prevention: the drawer marks a stale receipt and excludes it with the reason; recovery: `Re-inspect storage` refreshes it before the pledge is offered again.
- **A payoff that leaves the lot locked** - prevention: the preview shows principal and interest and the remaining debt; recovery: the release button appears only when the engine says `payoffReady`.
- **A disabled pledge row with no reason** - prevention: `no receipt` or `already pledged until day 320` beside the row.

## Emotional experience and pacing

- **Before:** pragmatism - the grain in the bin is idle capital.
- **During:** careful deal-making as the base, interest and due day are weighed.
- **After:** satisfaction at a cleared lien and a clean sale; tension near the due day.
- **Peak and ending:** the release clearing the padlock is the peak; the sale with one NAV change is the ending. Remove the feeling that the bank could quietly take the grain.

## Juice and feedback moments

- **Pledge** (level 2): the padlock snaps onto the lot and the base rises once; reduced motion: instant badge and number; sound: latch click, opt-in.
- **Borrow** (level 1): available credit converts into drawn cash; reduced motion: same; sound: none.
- **Payoff preview** (level 1): principal, interest and total settle into one line with the NAV note; reduced motion: same; sound: none.
- **Release** (level 2): the padlock opens and the lot becomes sellable; reduced motion: instant badge change; sound: none.

## Open questions

- Should the operating line ever call in a loan, and how would the player be warned?
- Is a padlock the clearest lien metaphor, or does the word `Pledged` have to carry it everywhere (it currently has no UI at all)?
- Do students understand that a pledge raises credit but not net worth?

## Acceptance criteria

- [ ] A student can file a receipt, pledge, borrow, pay off, release and sell without reading JSON or a tool name.
- [ ] Eligible and ineligible lots are distinguished, each with a reason.
- [ ] The borrowing base rises once per pledge and a duplicate pledge is refused with the existing pledge shown.
- [ ] Every sale outlet blocks a pledged lot and offers the release path.
- [ ] The payoff preview shows principal, interest and the NAV effect.
- [ ] The release is visible before the sale is possible.
- [ ] All money movements appear in the journal/inbox.
- [ ] A forged `released` argument from the player does not unlock a lot.
- [ ] No raw tool name, JSON or receipt id appears on the lender card or lot rows; lots are named by product and quantity.
- [ ] Every number is bounded and unit-labelled: the borrow field caps at available credit, and principal, interest and total carry $ with tabular figures.
- [ ] Current state sits beside the choice: the borrowing base, drawn amount and available credit are visible in the borrow dialog.
- [ ] Pledge, borrow, payoff and release each end in an in-dialog receipt, and the release is visible before the sale is possible.
- [ ] A 360 px render of the lender card and dialogs has no horizontal overflow and passes axe with no serious/critical findings.

## Core dependencies (out of scope)

- The advance rate, interest, collateral eligibility and NAV treatment are engine calibration.
- Warehouse receipt issuance and lien state are engine/state rules.
- Whether the lien is hard-blocking or memo-only is a core enforcement decision; the player-facing requirement is that a pledged lot cannot settle.
- The operating-line due day and review package are lender rules.
