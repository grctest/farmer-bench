# Direct channels - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/38-direct-channel-farmer.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** Direct sales are a real tool (`sell_direct`) with channel and standing data in the engine, but there is no channel board, order list, packing step or receipt that shows the premium, labour or standing change.

## What the prompt asks for

- A Direct channels board (CSA, farm stand, food hub) with a card per channel: illustration, premium range, standing badge, capacity meter and open/locked state.
- An order list with customer name, items, due time and status.
- A packing panel with items, labour minutes, cost and a ready button.
- A receipt with gross, channel premium, labour, fees, net and standing change.
- A standing drawer with a history of on-time, late and unfulfilled events.
- Daily capacity shown and enforced, with the remaining amount in the refusal.
- A premium that reflects reliability and updates tomorrow from today's standing.
- Packing and delivery labour visibly deducted from the premium.
- Certification gates with a clear reason and a path to unlock.
- Warnings for orders left, late deliveries lowering premium and a missing certification.
- A visible feedback loop: `On-time delivery: standing +2 -> tomorrow's premium +0.4%`.
- Recovery for a full channel, an uncertified channel, a missed order and insufficient labour.
- An AI cockpit with the channel comparison and standing outcome.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Channel board with cards and capacity | no | no | no | No Market component; `get_market_channels` is a specialist read tool and `sell_direct` a generic form |
| Order list and packing panel | no | no | no | No orders or packing UI exists |
| Receipt with premium, labour, net, standing | no | partial | no | Inbox text blob only (`InboxEntryView.text`); `sales.buyerStanding` has band and multiplier but is unrendered |
| Standing drawer and history | no | no | no | `reputation` is skipped by `src/_elysia/app/src/sessions/records.ts`; no history view |
| Capacity refusal with remaining amount | partial | partial | no | Engine error text appears as toast/inbox; no remaining-capacity display |
| Certification gate with reason | no | partial | no | Certification tools exist; the channel requirement is not shown until the tool fails |
| Feedback loop premium/standing | no | no | no | Not surfaced |
| AI channel comparison | no | no | partial | `AIScreen.tsx` logs and `/runs` transcript tool names only |

## Gaps

- No direct-channel board, order list or packing surface exists in `src/_astro/src`.
- `TurnContext` does not project channel capacity, standing, premium or gate status; only raw observation and a generic tool list are available.
- Labour cost is not shown before the sale, so the net premium is unknowable.
- Standing changes are invisible, and the tomorrow-premium estimate does not exist.
- Certification gates are discovered only through a failed tool call.

## Proposed UX

- **Channel board** (Guided Farm, Market group): cards for Farm stand, CSA and Food hub with premium range, standing badge, `32 of 50 orders left today` meter and `Open` / `Locked - needs Organic`.
- **Channel card drawer**: order list (`M. Chen - 2 boxes - due 16:00 - packed`), a packing panel (`12 items, 45 labour min, $18`), and `Pack order`.
- **Sale receipt**: `Gross $240 - Channel premium $36 - Labour $18 - Fees $4 = Net $254`, plus `Standing +2 -> tomorrow's premium +0.4%`.
- **Standing drawer**: a table of on-time, late and unfulfilled events with dates and effects.
- **Locked channel**: `Requires Organic certification` with `See requirements` linking to the certification card.
- **Warnings**: `Only 3 orders left today`, `Late delivery lowers tomorrow's premium`, `Not enough labour to pack - hire a packer or reduce the order`.
- **Primary flow**: board -> channel -> order -> pack -> deliver -> receipt -> standing update.

## Data and server needs

- Add a `directChannels` projection to `TurnContext`: channel id, name, premiumPct, standing, band, capacityToday, usedToday, gate (certification required, met), orders (id, customer, items, due, status), labour estimate, `enablingTool`.
- Project `sales.buyerStanding` counterparties and the channel fee bands from `observe.ts`.
- Return structured receipt lines (gross, premium, labour, fees, net, standing delta) from `sell_direct` into `InboxEntryView.details`.
- Expose the tomorrow-premium estimate as an engine-derived value, not a browser guess.
- Redaction: keep capacity and premium formulas hidden; show the applied values.

## Accessibility

- Standing badges use text and icons; capacity meters show numbers.
- Premiums show percentage and money with the base price.
- Order times are shown in words (`due in 2 h`) as well as clock values.
- Keyboard path: Market -> Direct -> channel -> Sell/Pack -> confirm.
- Reduced motion disables the market-stall animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Each direct channel shows its premium, standing, remaining capacity and gate status.
- [ ] A sale above the daily capacity is refused with the remaining amount shown.
- [ ] Packing labour is deducted from the receipt and visible before commitment.
- [ ] Standing changes from on-time, late and unfulfilled deliveries and is visible.
- [ ] A certification-locked channel explains the requirement and links to the fix.

## Core dependencies (out of scope)

- Premium percentages, capacity limits, labour rates and standing deltas are engine and catalog calibration.
- Which channels exist and their certification requirements are catalog truth.
- Certification state comes from the certification system; the UI only gates on it.
