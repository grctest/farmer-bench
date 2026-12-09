# Warehouse receipt - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/finance-09-warehouse-receipt.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** Receipt, pledge, payoff and release tools exist, and lots/pledges appear as records, but there is no stored-lot status chain, pledge preview or blocked-sale card that makes the loop legible.

## What the prompt asks for

- A `Money desk` → `Stored grain` section where each lot shows `In storage`, `Receipted`, `Pledged` or `Released` and a value, with a `Grain capital` chore group when eligible.
- A `Record warehouse receipt` action that binds one receipt id to one lot and rejects unknown lots.
- A pledge preview showing eligible value, advance rate as a plain sentence, advance amount, new headroom, and the warning that the grain cannot be sold until payoff and release.
- A pledge row with lender, principal, accrued interest, payoff amount, next payment day and `Pay off` / `Release` states.
- A blocked-sale card that names the lien and offers `Release lien` and `Pledge another lot`.
- A release receipt showing payoff, remaining debt, cleared pledge, lot status `released` and a `Sell now` link.
- `Records > Receipts` with filters and ledger links; a printable receipt card.
- One advance, one payoff, one release, one sale, one NAV bucket; every step visible on the same lot card.
- An AI cockpit `Receipt book` panel with per-lot timelines.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Stored-lot status chain with value | no | partial | no | `HoldingsCard` inventory rows show product, quantity, value and lots; no status chain |
| Record receipt | no | partial | no | `record_warehouse_receipt` is a generic Manual tool; no lot-bound picker/confirmation card |
| Pledge preview (advance, headroom) | no | no | no | `pledge_collateral` tool has no preview panel; `ActionDialog` shows schema fields only |
| Pledge row with payoff/interest | no | partial | no | `get_lender_status` inbox text; no row UI |
| Blocked-sale card | no | partial | no | Generic `SALE_REQUIRES_LIEN_RELEASE` error text; no release link |
| Release receipt + `Sell now` | no | partial | no | `pay_off_lien` / `release_lien` result text in last-turn card |
| Records > Receipts | no | partial | no | `RecordsDialog` lists lot/receipt/pledge ids, copy only |
| AI receipt book timeline | no | no | partial | `AIScreen`/`RunDetail` log and transcript |

## Gaps

- `GameScreen` has no stored-grain section and no grain-capital chore group; receipt actions appear only as generic specialist tools.
- `HoldingsCard` inventory rows do not carry receipt or lien state, so a pledged lot looks identical to a free lot.
- `TurnContext` does not project receipt ids, pledge state, advance value or headroom; `finance` is cash/debt/operating line/NAV only.
- `ActionDialog` cannot preview the advance or warn that the lot becomes unsellable; `PreviewResults` shows only generic details.
- The sale block is a bare code with no structured reason or enabling tool.

## Proposed UX

- **Stored grain card** in the Money desk: lot rows with crop, bin, quantity, estimated value, a status chip (`In storage → Receipted → Pledged → Released`) and one primary action (`Record receipt`, `Pledge`, `Pay off`, `Release`, `Sell`).
- **Receipt detail dialog**: receipt id (short + copy), warehouse, issue day, status, and a small step list showing the chain. The decorative visual must be labelled decorative.
- **Pledge preview dialog**: eligible value, `Advance at 70% = $15,400`, new headroom, and a warning callout that the lot is locked until release.
- **Pledge row**: lender, principal, accrued interest, payoff, next payment day, `Pay off` / `Release`.
- **Blocked-sale card** inside every sale form: `This lot is pledged to {lender}.` with `Release lien`, `Pledge another lot`, `Cancel`.
- **Release receipt**: payoff, remaining debt, cleared pledge, `Sell now`.
- **Primary flow**: (1) lot shows `no receipt`; (2) record receipt; (3) preview and pledge; (4) badge appears; (5) sale is blocked with the card; (6) pay off and release; (7) badge clears; (8) sell and see one settlement.

## Data and server needs

- Add a `storedGrain` projection to `TurnContext`: lot id, crop, quantity, unit, value, warehouse, receipt id/status, pledge id/lender/principal/accrued/payoff, advance rate, headroom and `enablingTool`.
- Add structured sale-block reasons to `ToolEnvelopeSummary` and `PreviewResult`: code, lot id, lien id, lender, enabling tool.
- Include receipt/payoff deadlines (payment days) in the Guided journal with enabling tools.
- Expose a printable receipt view (read-only route or a client render of projected fields).
- Redaction: keep receipt ids and lien status; hide lender scoring internals.

## Accessibility

- The status chain is a text step list, readable by screen readers, not a colour sequence.
- Receipt ids are short with a copy button and a full value on focus.
- Forms keep required fields first and explain the advance rate with an example.
- Keyboard path lot → action → preview → confirm, with focus return.
- `prefers-reduced-motion` removes card transitions only.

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

## Core dependencies (out of scope)

- Receipt records, eligible collateral, advance rates and lien guards are engine-owned.
- The warehouse entity and receipt identity must come from state, not a caller-invented id.
- A structured sale-block reason with an enabling tool is needed for the blocked-sale card.
- Payoff and release must remain engine-gated.
- The NAV treatment of stored versus pledged grain must be readable from the scoring view.
