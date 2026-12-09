# Input supplier counterparty - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-22-input-supplier.md` against the current FarmBench dashboard.

## Verdict

Partially supported - the engine already has the core verbs (`order_input`, `cancel_input_order`, `get_input_market`) and a priced supplier-standing model, but the dashboard shows none of it: there is no supplier card, quote, delivery tracker or standing, and the Guided Farm order dialog exposes no quantity field at all.

## What the prompt asks for

- A named supplier relationship: a supplier card with name, monogram or portrait, standing band as word + icon + value, a "why this matters" sentence, an availability meter, the service fee, an active-shock banner and recent history.
- Quote and compare before buying: an itemized quote (unit price, base price, market-index line, shock line, standing line, bulk-discount line, total), quantity cap, on hand and in transit, earliest delivery day, and a note that a seeded price or strike outcome can still change the order.
- An honest confirmation: cash due, cash after purchase, delivery day, partial-fill possibility, and what cancelling would do to standing.
- A delivery tracker: ordered -> in transit -> arriving today -> delivered, with a partial fill showing filled versus unavailable units.
- A standing drawer: the band scale, recent events ("order settled +1", "order cancelled -1"), what raises or lowers standing, and recovery tips.
- Legible consequences: shortage/rationing with substitutes, supplier strike, price shock, partial fill, low standing, no cash and stale quote - every rejection names the next valid action.
- Exactly-once money: one ledger line per order and one refund per cancellation; cancelling twice cannot mint cash.
- Inbox and Journal lines after settlement, a delivery chip that clears, and standing changes announced in a sentence, never silently.
- The supplier lives in a Relationships view, not the crew roster; "repeat last order" still requires a fresh quote and confirmation; AI-mode reorders appear in the trace and the Journal.
- Progression from the first seed or feed purchase through bulk tiers, rebuilding standing after a cancellation, reading a shortage, picking substitutes, pre-buying before a seasonal peak and comparing suppliers.
- Accessibility: word + icon + number standing, `$` and units everywhere, a readable quote table, a full keyboard path with focus trapped in the order dialog, Escape cancels, live-region announcements, reduced motion, and a plain-language explanation of "service fee".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Supplier card: name, standing band, service fee, availability, shock banner, history | no | no | no | No supplier view exists. `shop-dialog.tsx` Inputs tab is a flat product list; `records.ts` skips the market section; `holdings-card.tsx` has no Relationships section. |
| Itemized quote before ordering | no | partial | no | `get_input_market` is only an uncovered specialist action (no definition in `action-catalog.ts`); its output renders as generic details in `preview-results.tsx` or raw inbox text. |
| Quantity stepper, cap and bulk tier | no | partial | no | The `order-input` definition declares no extra inputs, so `action-dialog.tsx` renders zero fields even when the Shop prefills a product; only Manual's `schema-form.tsx` exposes the raw `quantity`/`qty` properties. |
| Confirm with cash due, cash after, delivery day, partial-fill risk, standing note | no | partial | no | `ActionDialog` shows only code and changed sections; `recordTurnResult` (`GameScreen.tsx:346`) keeps name/code/message and drops `costCents`, `fulfilledQuantity`, `dueDay` and `supplierStandingDelta`. |
| Track delivery: ordered -> in transit -> arriving -> delivered, partial fill | no | partial | no | `pendingInputs` exists in the observation (`observe-views.ts:2906`) but `view-model.ts` never projects it; no delivery chip; `inbox-card.tsx` shows only read-only tool text. |
| Cancel an order: refund, fee, standing change | no | partial | no | `cancel_input_order` is an uncovered specialist with no fields; `scheduled` is skipped by `records.ts`, so the order id is not even discoverable. |
| Shortage, strike, substitutes and price shock explained | no | partial | no | `get_input_market` returns `rationingPct`, `substitutes`, `strikeExpected` and `priceShockApplied` (`market-input-quote.ts`), but no banner or plain sentence renders them. |
| Standing drawer, history, what moves standing | no | no | no | `getInputSupplierReputationScore` / `recordInputSupplierStanding` are engine-only; nothing in `protocol.ts` carries them to the UI. |
| Inbox/Journal settlement line, delivery chip clears | partial | partial | partial | `journal-panel.tsx` records each submitted action with code and message; order settlements are write results, so `manager.ts:842` never puts them in the inbox. |
| Repeat last order / auto-reorder | no | no | no | No such control exists. |
| AI trace of quote -> order -> fill -> delivery -> settlement -> standing | no | no | no | `AIScreen.tsx` streams raw log lines; `RunDetail.tsx` transcript lists tool names only. |
| Empty states ("New supplier", "No active shortage", "No orders yet") | no | no | no | The Shop's only empty state is "No matching products." |
| Accessibility: standing not by color, units, keyboard, live region, reduced motion, plain language | partial | partial | partial | `use-focus-trap` plus Escape in the action dialog; `money()` formats cents; no standing or delivery live region and no plain-language supplier mode. |

## Gaps

- `shop-dialog.tsx` Inputs tab shows only `name · category · id` with an Order button; it has no price, stock, supplier, quote or ETA - just the static line "orders arrive next morning".
- `action-catalog.ts` defines `order-input` without `extraInputs`, so the Guided Farm order dialog has no quantity, supplier or variety control; an order opened from the Shop sends no quantity and fails with a validation error.
- `cancel_input_order`, `get_input_market`, `manage_shop` and the other supplier verbs are not in `DEFINITIONS`; they surface as raw-name specialist actions in "More chores" or `tool-index-dialog.tsx`, which prints `action.toolName`.
- `GameScreen.tsx` `recordTurnResult` throws away the rich order result (unit price, discount, deposit, requested vs fulfilled quantity, ETA, standing delta), so the Journal says only "Partially filled." or "Done."
- `view-model.ts` ignores `pendingInputs` and the inventory aggregation; there is no delivery chip or outstanding-order list anywhere.
- `records.ts` deliberately skips `scheduled`, so open input orders never appear in `records-dialog.tsx` and the player cannot copy an order id to cancel it.
- `journal-panel.tsx` inbox only shows read-only tool output (`manager.ts` `isInformationalResult`); there is no structured order card, and standing changes are never announced.
- No Relationships view exists in any screen; the only counterparty-ish panel is the crew panel (`workforce-panel.tsx`), which the prompt explicitly says the supplier should not be in.
- No live region for delivery or standing; the toaster is the only announcement and carries a single code sentence.
- The prepaid-expense ledger line the prompt asks for has no UI at all - the dashboard has no ledger view.

## Proposed UX

- **Shop -> Inputs** becomes a two-pane input market. Top: a **supplier card** for the selected product's supplier - monogram, name, standing band as word + icon + number ("Trusted - 72/100"), one "why this matters" sentence, an availability meter ("about 80 of 100 units allocatable"), the service fee ("+3% service fee") and a shock banner ("Fertilizer is rationed this week"). Below: the product list with unit, unit price, on hand, in transit and an availability badge.
- **Quote panel** (inline expansion or right drawer): quantity stepper, unit price, base price, market-index line, shock line, standing line, bulk-discount line with the next tier ("Order 20 more for 8% off"), total, quantity cap, on hand/in transit, earliest delivery day, and a caution that a seeded price or strike can still change the final order. Buttons: "Order" and "Compare suppliers".
- **Order confirmation dialog:** cash due, cash after purchase (with a warning band when it falls below the payroll reserve), delivery day, partial-fill risk ("Stock is tight - you may receive 60 of 100"), and a standing note ("Settling raises standing; cancelling docks it once"). Confirm is disabled with a reason when cash is short, while the quantity slider stays live.
- **Delivery chip** in the Guided Farm header ("2 deliveries - next tomorrow"): opens a tracker with ordered -> in transit -> arriving today -> delivered rows, filled versus unavailable units on a partial fill, and a Cancel button per order.
- **Cancel confirmation:** refund, restocking fee, cash after and standing change; after confirming, the Journal shows one line and the chip updates.
- **Standing drawer** from the supplier card: band scale (Cold / Neutral / Trusted / Preferred), recent events with day stamps, what raises or lowers standing, and recovery tips.
- **Inbox/Journal cards:** a settlement card ("120 bags of seed arrived - $480 posted") with expandable numbers, and a standing sentence ("Input supplier standing rose to Trusted - orders settle +1, cancellations -1").
- **Empty states:** "New supplier - neutral terms", "No active shortage", "No orders yet - browse inputs to start one".
- **Manual:** a Supplier section beside Holdings with the same card, an open-orders table (id, product, units, ETA, prepaid, refund if cancelled) and per-row Cancel/Reorder; the order form keeps the quote readout above the raw schema fields.
- **Primary flow:** notice low seed in inventory -> Shop -> Inputs -> pick product -> read quote -> adjust quantity -> Order -> confirm -> delivery chip -> seed arrives -> plant -> standing updates on the next quote.

## Data and server needs

- `TurnContext` additions in `protocol.ts`: `suppliers` (id, name, standingScore, standingBand, serviceFeeMultiplier, availabilityPct, activeShock), `inputOrders` (orderId, productId, quantity, fulfilledQuantity, dueDay/dueYearIndex, prepaidCents, refundIfCancelledCents, status) and an `inputMarket` block (active shocks, substitutes, on-hand/in-transit by product).
- Project `pendingInputs` from the observation into `TurnContext` and include order ids (today it carries only productId, quantity and due dates); alternatively add a dedicated `GET /api/sessions/:id/input-orders` route.
- Publish a quote read model: extend `inputMarketQuote` to include the supplier standing score, a band label and the availability share (it returns only the price multiplier today), and render it as a first-class panel; or add `POST /api/sessions/:id/input-quote` reusing the same function so the UI never estimates.
- Add `inputs` to `DRY_RUN_DOMAINS` (or rely on the quote endpoint) so Preview works for `order_input`; the domain is not dry-run capable today and `PreviewResults` shows `DRY_RUN_UNSUPPORTED`.
- Write explicit `InboxEntryView` rows for input deliveries, standing changes and cancellations instead of relying on the read-only filter in `manager.ts`.
- Surface the prepaid-expense ledger line and the refund line through a small finance/cash-flow projection or an inbox details record; there is no ledger view in the dashboard.
- Keep blind-seed redaction: the quote must not reveal the seeded strike or price-shock draw in a blind session (the read tool currently derives `strikeExpected` / `priceShockApplied` from the seed).

## Accessibility

- Keyboard path: Shop button -> tab list -> product list -> quote stepper -> Order -> dialog. `useFocusTrap` already traps the Shop and Action dialogs and `GameScreen` closes the action dialog on Escape; add Escape to the Shop dialog.
- Standing is always word + icon + number, never color alone; the availability meter has a text value.
- Money always carries `$` via `money()`; quantities carry the catalog unit (bags, gallons, tons).
- The quote is a definition list or table with a text total, not a chart; numbers use tabular figures.
- Delivery and standing changes are announced in an `aria-live="polite"` region; the toaster is the only live region today.
- Reduced motion removes any truck/route animation; the ETA text remains.
- A plain-language toggle explains "service fee" as "a small charge based on how much the supplier trusts you".

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The supplier card shows standing as word + icon + number and explains what moves it.
- [ ] The quote shows every price line and the bulk tier before purchase.
- [ ] Delivery is trackable and a partial fill shows filled versus unavailable units.
- [ ] Cancelling shows the refund, the fee and the standing change, and posts once.
- [ ] Stock-out, strike, partial fill and no-cash each name a next valid action.
- [ ] Seed cannot be planted before delivery and the UI says why.
- [ ] Delivery and price-shock events land in the Inbox and stay inspectable.
- [ ] The flow works keyboard-only, with reduced motion and color-independent standing.

## Core dependencies (out of scope)

- Supplier standing math, availability share and the service-fee multiplier are engine-owned (`input-market.ts`, `reputation.ts`); the UI must read them, never estimate them.
- Seeded price shocks, strikes, rationing and substitute lists are engine draws (`supply-shocks.ts`); the UI can explain an outcome but cannot promise a price.
- Delivery scheduling, prepayment, partial-fill and refund/restocking-fee math are engine rules (`input-market.ts`).
- Bulk-discount tiers, stock caps and the product/supplier catalog rows come from the catalog.
- If standing is not published as a read model, the card must show a generic supplier and say so honestly.
