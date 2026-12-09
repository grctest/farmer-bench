# Forward, HTA and minimum-price contracts - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/34-forward-hta-min-price-farmer.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** Contract signing, HTA pricing and settlement are real tools with deadline tracking, but there is no offer board, variant comparison, delivery gate or contract portfolio.

## What the prompt asks for

- A forward offer board with four variant tabs (locked, HTA, basis, minimum price) and a one-line formula each.
- A compare drawer with a hypothetical market-move slider showing each variant's payout and fee.
- A signing form that discloses fees up front.
- A delivery gate with the moisture reading versus the threshold and options to dry first, deliver at a repriced rate or cancel.
- A settlement receipt with final price basis, variant, fee, shortfall line and net.
- A contract card with variant badge, delivered/remaining quantity, pricing type, fee paid and status.
- Warnings for a too-wet delivery, a shortfall buyback and minimum-price cost versus capped upside.
- A contract portfolio across buyers.
- A rejection of any caller-supplied contract price.
- An AI cockpit view of variant choice, fee lines, delivery outcomes and shortfall postings.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Forward offer board with four variants | no | partial | no | `sign_marketing_contract` is a specialist tool in `More tools`; no offer board |
| Compare drawer with market-move scenarios | no | no | no | No component; `get_contract_terms` returns prose |
| Signing with disclosed fee | no | partial | no | Generic `SchemaForm` field for fee-related args; `sales.contracts.feeBands` in `observe.ts` is unrendered |
| Delivery gate with moisture options | no | partial | no | Delivery tools exist; moisture is a lot field not shown in the contract flow |
| Settlement receipt with shortfall line | no | partial | no | `get_contract_settlement` chip in deadline lists (`journal-panel.tsx`); full result is text |
| Contract card and portfolio | no | partial | no | `RecordsDialog` lists contract ids; journal deadlines list delivery/payment kinds and amounts |
| Variant results in AI cockpit | no | no | partial | `AIScreen.tsx` logs and `/runs` transcript tool names only |

## Gaps

- No contract book, offer board or variant comparison exists in `src/_astro/src`.
- `TurnContext` does not project contract offers or the contract book; only raw observation and records have contract ids.
- The delivery gate is not represented: moisture, grade and the dry-versus-repriced decision are invisible before the tool call.
- Settlement lines and shortfall buybacks are prose, not structured receipt rows.
- The journal deadline tab shows the amount but not the enabling tool or the contract link.

## Proposed UX

- **Forward offers card** (Guided Farm, Market group): rows per buyer/crop with four variant chips. Each chip: name, formula in words (`Locked: price today`, `HTA: futures + basis at delivery`, `Basis: futures fixed later`, `Min price: floor for a fee`).
- **Compare drawer**: a slider `If the market moves -20% .. +20%` and a small table of payouts per variant including the fee, with a text summary.
- **Sign dialog**: variant choice, quantity, delivery window, fee line and a `You are obligated to deliver` note.
- **Delivery gate dialog**: `Moisture 16.8% - limit 14.5%`, options `Dry first ($180, 2 days)`, `Deliver at repriced rate`, `Cancel`. Each shows the resulting price before confirm.
- **Contract card**: variant badge, `620 / 1,000 bu delivered`, pricing type, fee paid, status and next deadline.
- **Settlement receipt**: price basis, variant, fee, shortfall buyback, net, and `Posted to cash/receivable`.
- **Primary flow**: offers -> compare -> sign -> deliver -> gate -> settle -> receipt.

## Data and server needs

- Add a `contracts` projection to `TurnContext`: id, crop, variant, buyer, quantity, delivered, remaining, price/basis, fee, status, delivery/payment day, shortfallCents, receivableCents, `enablingTool`.
- Expose forward offers (buyer, crop, variants, formula, fee bands) from `observe.ts` or a read tool as structured data.
- Include lot moisture and the gate outcome in the delivery preview.
- Return structured settlement lines from `get_contract_settlement` and delivery tools into `InboxEntryView.details`.
- Add `enablingTool` and contract id to contract deadlines in the journal.
- Redaction: keep basis/premium internals hidden; show the applied formula result.

## Accessibility

- Variant cards use text labels and a consistent icon set.
- Prices and fees are tabular with units; the compare table has a text summary.
- Moisture is shown as a number with the threshold beside it.
- Keyboard path: Market -> Forward -> offer -> Compare -> Sign.
- Reduced motion disables the contract-stamp animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] All four variants are visible with a plain-language formula before signing.
- [ ] Fees for the chosen variant are disclosed at signing and on the receipt.
- [ ] The compare view shows outcomes if the market rises and if it falls.
- [ ] A moisture-failing delivery is repriced or rejected at the gate, with a fix option.
- [ ] A shortfall posts a real buyback payable and is visible on the contract and receipt.
- [ ] The player cannot set a contract price.

## Core dependencies (out of scope)

- Premium basis points, minimum-price fees, shortfall penalties and moisture gates are calibrated finance values.
- Futures/spot price paths and basis formation come from the market system.
- Which variants a buyer offers is catalog truth.
