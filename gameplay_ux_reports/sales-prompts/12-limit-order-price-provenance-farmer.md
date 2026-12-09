# Limit orders and price provenance - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/12-limit-order-price-provenance-farmer.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - a player can place a resting limit order through a generic form and the engine evaluates it at the Night close, but the dashboard has no Orders panel, state history, fill receipt, price-source badge or provenance drawer, so the order disappears into the session.

## What the prompt asks for

- Place a limit or stop order and leave it alone until it fills, expires or is cancelled.
- Unmistakable order state: working, partially filled, filled, expired, cancelled, rejected.
- Provenance for every price: source, observation time and whether it is provisional.
- The lesson that a price is a claim with evidence, not a fact from nowhere.
- A fill as a real settlement with a ticket, never a notice that leaves the lot untouched.
- Timely notification and an inspectable history.
- An Orders panel, a working-order chip on the lot card, fill notifications in the Inbox, a price-source badge and drawer, and order history.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Place a limit/stop order | no | partial | partial | `place_limit_order` specialist form (`tools/registry/markets.ts`); no `stop` order tool found in the catalog. |
| Orders panel with status | no | no | no | No component reads `state.scheduled` limit rows; `TurnContext` has no orders list. |
| Working-order chip on a lot card | no | no | no | `HoldingsCard` inventory rows have no order state (`components/play/holdings-card.tsx`). |
| Fill notice with executed price | no | partial | no | Fill results may appear as tool output or Inbox text; no dedicated notice card. |
| Settlement ticket on fill | no | no | no | `PreviewResults` is envelope-level; no ticket view exists. |
| Price source badge/drawer | no | no | no | `MarketPriceProvenance` is in `MarketState` (`engine/markets.ts`) but never rendered. |
| Order history with state changes | no | no | no | `RecordsDialog` lists entity ids only. |
| Honest "no fill engine" state | n/a | n/a | n/a | Fill engine exists (`engine/market-system.ts:1539`), so the honest state is "fills at night close"; not shown. |

## Gaps

- `state.scheduled` limit-order rows are not projected into `TurnContext`, so there is no way to list or cancel an order.
- No order chip on a lot card means the player cannot connect an order to the lot it will sell.
- Placement output is a flat object ("status: resting, fillSimulated: false, fillsAt: night_close") shown in preview details, not a ticket that explains "this order does not reserve a buyer".
- Price provenance (`priceProvenance` with sourceId, sourceLabel, confidence, citation) is never displayed next to any price; the player cannot tell a catalog price from an observed close.
- There is no distinction between provisional and executed prices anywhere in the UI.
- Fill outcomes are not attributed to the order, and an expired order leaves no trace in the journal.
- There is no stop order tool in the catalog, so the stop-order verbs in the prompt are engine-unsupported.

## Proposed UX

- **Orders panel** in `MarketDeskDialog` and as a compact card: one row per order with commodity, side, quantity, target, expiry, a status chip with words, last checked day and actions `Edit` / `Cancel`.
- **Order ticket** on placement: side, quantity, limit price, expiry, current price, gap to target, estimated net at target, and "this order does not reserve a buyer" plus "fills only at the Night close".
- **Working-order chip** on the lot card: "1 working order at $5.00" with a link to the panel.
- **Fill notice** in the Inbox: executed quantity and price, fees, net and a link to the full settlement ticket.
- **Price source badge** next to any price: "catalog", "observed close", "provisional estimate", with as-of day; clicking opens a drawer with constant id, source name, value, unit, observed day and a plain trust sentence.
- **Orders history** tab: every state change with a reason ("filled at $5.02", "expired unfilled", "cancelled").
- **No-fill state**: if the engine ever lacks a fill path, the panel says "orders are recorded but not filled in this run" instead of a mysterious working order.

Primary flow: open a lot → `Sell at price` → ticket with gap and net at target → confirm → order row `Working` with expiry → Night fill notice or expiry notice → settlement ticket → history.

## Data and server needs

- Project resting limit orders into `TurnContext`: id, product/lot, quantity, limit cents, due day, status, placed day, last checked day.
- Project `priceProvenance` per marketable product and show it wherever a price is displayed.
- Add an order-state history (bounded) to the observation or a route; expose fills with executed price and linked settlement id.
- Extend `PreviewResult` for placement with `currentPriceCents`, `gapCents`, `estimatedNetAtTargetCents`, and for fills with a settlement breakdown.
- Make `place_limit_order` a guided chore with a lot picker rather than a free-text specialist form.
- Add cancel/edit routes if the engine supports mutating `state.scheduled`; otherwise hide them.
- Add a stop-order tool as a core dependency if the engine has none.

## Accessibility

- Status is always a word plus a shape/icon, never colour alone.
- Order tables are keyboard navigable with explicit row actions.
- Prices show units and the source on the same line.
- Notifications also exist as a static Inbox list; no information lives only in a toast.
- Reduced motion disables the fill flash.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every price displays its source and as-of day on request.
- [ ] A provisional estimate is labelled everywhere it appears.
- [ ] An order's full lifecycle is visible, with a reason for every state change.
- [ ] A fill produces a real settlement ticket with itemized fees and net.
- [ ] If fills are not implemented, the UI says so and never shows a fake fill.
- [ ] The same seed produces the same closes and fill outcomes.

## Core dependencies (out of scope)

- The fill engine that matches resting orders against the daily close and settles them (`engine/market-system.ts:1539`).
- Catalog provenance for base prices and the register entries behind the source badges.
- Whether the provisional register actually feeds a quoted price; the badge must reflect the real source.
- Market close recording and order persistence across days.
- A stop-order tool, if the engine is expected to support the stop verbs.
