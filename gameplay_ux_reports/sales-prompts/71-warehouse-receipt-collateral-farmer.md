# Warehouse receipts as loan collateral - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/71-warehouse-receipt-collateral-farmer.md` against the current FarmBench dashboard.

## Verdict

Partially supported - warehouse receipts, pledging, borrowing, payoff and lien release all exist as tools, but the dashboard has no Lender card, lien badge, collateral drawer or payoff preview, and the aggregated inventory projection hides the lots involved.

## What the prompt asks for

- A Lender card: borrowing base, drawn amount, available credit, interest, due day and review status.
- A collateral drawer: eligible lots with quantity, value, receipt id and pledge state; ineligible lots greyed out with a reason.
- A padlock "Pledged" badge on every pledged lot in Holdings and in all sale dialogs.
- Pledging as a deliberate action: one pledge per lot, borrowing base rises once, a duplicate is refused.
- A blocked-sale card at every outlet: "This lot is pledged as collateral. Pay off the loan to release it." with Pay off and View loan.
- A payoff preview: principal, interest, total, and the credit and NAV effects.
- A release confirmation before the lot can be sold again.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Record a warehouse receipt | partial | partial | no | `record_warehouse_receipt` via "More tools" (`finance-credit.ts:1292`) |
| Pledge collateral | partial | partial | no | `pledge_collateral` / `record_collateral_pledge`; generic form |
| Borrow | partial | partial | no | `borrow_operating_line`; generic form |
| Pay off / release | partial | partial | no | `pay_off_lien`, `release_lien`, `record_lien_release`; generic form |
| View borrowing base and credit | no | no | no | `get_lender_status` / `get_credit_status` read tools; inbox text only |
| Lien badge on lots | no | no | no | Inventory aggregated in `observation.ts:113`; `holdings-card.tsx` has no lien state |
| Blocked sale with release path | partial | partial | no | Engine guard; UI shows only a code in `journal-panel.tsx` |
| Payoff preview | no | no | no | Preview only returns changed sections (`manager.ts:669-734`) |

## Gaps

- `action-catalog.ts` has no lender or collateral verb; the credit tools are buried in "More tools" under technical names.
- `TurnContext.inventory` (`observation.ts:113`) has no lot id, receipt id or pledged flag, so the collateral drawer and lien badges have no data.
- `TurnContext` (`protocol.ts:647`) has no borrowing base, drawn amount, interest, due day or review status.
- Sale dialogs do not show lien state, and the refusal has no "Pay off" redirect.
- The payoff amount and its NAV effect cannot be previewed.

## Proposed UX

- **Lender card** on the farmstead: borrowing base, drawn, available credit, interest, due day and a Review package status chip.
- **Collateral drawer**: eligible lots in a table (lot, product, quantity, value, receipt id, pledge state) and ineligible lots greyed with a reason ("No warehouse receipt", "Already pledged").
- **Pledge dialog**: shows the exact lot, collateral value, advance amount, interest and the borrowing-base change; Confirm is explicit.
- **Lien badge**: a padlock chip labelled "Pledged" on every pledged lot in Holdings and inside every sale dialog; it is never colour-only.
- **Blocked-sale card**: reason plus Pay off and View loan buttons.
- **Payoff dialog**: principal, interest, total, credit after payoff and NAV effect; on success show a release confirmation.
- **Primary flow**: Lender card -> collateral drawer -> pledge -> borrow -> pay off -> release -> sell -> NAV updates once.

## Data and server needs

- Add `LenderView` to `TurnContext`: `borrowingBaseCents`, `drawnCents`, `availableCents`, `interestCents`, `dueDay`, `reviewStatus`, `operatingLineCents`.
- Add `CollateralLotView`: `lotId`, `productId`, `quantity`, `unit`, `valueCents`, `receiptId`, `pledged`, `eligible`, `ineligibleReason`.
- Add `PayoffPreviewView`: `principalCents`, `interestCents`, `totalCents`, `creditAfterCents`, `navEffectCents`.
- Extend the inventory projection with `pledged` and `receiptId`; keep the aggregate for headline totals.
- Return a pledge/payoff `PreviewResult.details` with the borrowing-base and payoff numbers (the finance domain supports dry run).
- Project `get_lender_status`/`get_credit_status` into the context; keep writes on the turn route.

## Accessibility

- Keyboard path: Lender card -> lot -> pledge -> payoff -> release.
- Lien state uses a padlock icon plus the word "Pledged", never colour alone.
- Money values show currency and tabular figures; tables have headers and a summary row.
- Confirmation dialogs trap focus and have a clear cancel.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Eligible and ineligible lots are distinguished with a reason.
- [ ] The borrowing base rises once per pledge and a duplicate pledge is refused.
- [ ] Every sale outlet blocks a pledged lot and offers the release path.
- [ ] The payoff preview shows principal, interest and the NAV effect.
- [ ] A forged "released" argument from the player does not unlock a lot.

## Core dependencies (out of scope)

- Advance rate, interest, collateral eligibility rules and NAV treatment are engine calibration.
- Warehouse receipt issuance and lien state are engine/state rules.
- Whether the lien is hard-blocking or memo-only is a core enforcement decision; the player-facing requirement is that a pledged lot cannot settle.
- The operating-line due day and review package are lender rules.
