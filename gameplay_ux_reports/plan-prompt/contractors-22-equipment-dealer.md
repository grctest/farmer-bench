# Equipment dealer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-22-equipment-dealer.md` against the current FarmBench dashboard.

## Verdict

Partially supported - the buy, repair, cancel and auction tools plus machine condition are reachable, but the showroom, quote builder, financing calculator and order tracker the prompt is built around do not exist.

## What the prompt asks for

- Dealer advice that shows accuracy, bias, seller-conflict and owner-hours cost, with a route to a second opinion.
- A quote builder for new or used machines with factory options, calibration kit, delivery estimate and fees.
- A new-versus-used comparison: price, condition, hours, warranty, delivery.
- A financing calculator with down payment, term, payment schedule, total interest and cash-flow preview before ordering.
- An order tracker with delivery date and work-window overlap warning, plus cancel/relist with terms and refund preview.
- A repair bay with machine health, faults, repair quote, downtime and a repair-versus-replace hint.
- An auction tab with expected range, fees and net proceeds.
- Ledger/NAV visibility for every purchase with the loan as a liability, plus empty states and failure recovery (no cash, late delivery, duplicate order).

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Dealer advice with accuracy, bias and conflict badge | partial | partial | no | `get_advice` only appears as a "More tools" specialist (`action-catalog.ts:624-640`); `InboxCard` shows tool, text and details, not source quality (`inbox-card.tsx`) |
| Machine list with condition and downtime | no | partial | no | `HoldingsCard` equipment rows show `cond` and `down` (`holdings-card.tsx:64-81`); Guided Farm's board shows fields, herds and buildings only (`farm-board.tsx`) |
| Buy machine with options, used flag and financing | partial | yes | partial | `buy-machine` maps to `buy_machine` (`action-catalog.ts:276-281`); `SchemaForm` renders the catalog schema; Preview works because machinery is a dry-run domain (`registry.ts:218-230`) |
| Itemized quote with delivery and fees | partial | partial | no | `ActionDialog` shows inputs plus whatever primitive `PreviewResult.details` returns (`action-dialog.tsx:130-135`); no quote entity in `protocol.ts` |
| Compare new versus used | no | no | no | `used` is just a schema field in `buy_machine`; no comparison surface in either island |
| Financing calculator | no | no | no | Only `session.debtCents` in the header (`PlayScreen.tsx:461-465`) and Hud (`farm-summary.tsx:60-62`) |
| Order tracker and delivery/work-window warning | partial | partial | no | `cancel_machine_order` exists as a tool; no order list or timeline, and `records.ts` exposes orders only as ids |
| Repair bay | partial | yes | no | `repair_machine` shortcut sits in `HoldingsCard` (`holdings-card.tsx:140-146`); same tool is a Guided Farm specialist |
| Auction and relist | no | partial | no | `sell_machine` shortcut exists; `list_machine_auction`, `relist_machine_auction` and `get_auction_quote` are only tool-browser entries |
| Ledger and NAV per purchase | partial | partial | no | Cash/debt/NAV badges (`PlayScreen.tsx:461-465`, `farm-summary.tsx:60-62`); no per-purchase ledger line or loan liability breakdown |

## Gaps

- Guided Farm's Shop → Equipment tab is one button that opens a generic schema form (`shop-dialog.tsx:124-133`); there are no machine cards, delivery ETA, order list or machinery panel on the farm screen.
- `ActionDialog` has Preview and "Do it" but no second confirmation, no total cost line and no comparison view (`action-dialog.tsx:133-175`).
- Advice cannot be previewed: `get_advice` is in the observe domain, which does not accept `dry_run` (`registry.ts:218-230`), so the fee, lag and owner-hours never appear before the charge.
- `RecordsDialog` is a flat id directory (`records-dialog.tsx`), so orders, loans and auction listings can be found but carry no terms.
- The journal only shows a code and message per call (`protocol.ts:681-688`, `language.ts:32-38`); a purchase's price, delivery date and loan cost are invisible.
- No used/new comparison, financing projection, auction tab or repair-versus-replace.

## Proposed UX

- Replace Shop → Equipment with a **Machinery dealer** dialog with four tabs: Showroom, Orders, Repair, Auction.
- Showroom cards: machine name, tier, new/used, price, lead time, condition/hours and a "good for" line. Each card has **Ask for advice** and **Build a quote**.
- Advice card: plain-language recommendation, accuracy band ("usually right, sometimes optimistic"), a "Dealer sells machines" conflict badge (icon + text), fee and owner-hours, and **Get a second opinion** linking to the advisor tray.
- Quote builder: editable line items (machine, factory options, calibration kit, delivery, fees), live total, and a New/Used toggle that turns the sheet into two columns (price, condition, hours, delivery, warranty).
- Finance tab in the quote: down payment, rate, term, monthly/per-season payment, total interest and cash after purchase, with a **Pay cash / Finance / Hire contractor** comparison.
- Order tracker: timeline from ordered → queued → delivered, the work-window overlap warning, and **Cancel** / **Relist** showing fee and refund before a confirm step.
- Repair bay: health bar, fault list, repair quote, downtime and a repair-versus-replace hint.
- Primary flow: a work order needs a machine → "Machine unavailable" suggestion → showroom → advice → quote → compare new/used → finance → preview + confirm → order tracker → the machine binds to the work order.
- Empty states: "No quote yet - pick a machine to start one", "No orders in progress - browse the showroom". Late-delivery copy: "Delivery misses your planting window by 4 days. Hire a contractor for $X or cancel for $Y."

## Data and server needs

- `TurnContext`: machine hours, tier, delivery ETA, order queue position, per-machine loan balance and payment; dealer inventory with new/used price, lead time and option list; advice-source metadata (accuracy, bias, cost, lag, owner hours, conflict) already exists in the engine (`src/farmbench/engine/info-network.ts`) but is not projected.
- Protocol: `MachineOrderView`, `DealerQuoteView`, `LoanProjectionView`, `AuctionListingView`; `PreviewResult.details` is primitive-only, so a structured quote preview needs a new field; extend `TurnResultView` with per-call data summaries so the journal can show price and delivery date.
- Routes: `GET /api/sessions/:id/dealer` (showroom, orders, auction), `POST /api/sessions/:id/dealer/quote` (server-side quote and finance projection), reuse `POST /api/sessions/:id/turn` for buy/finance/cancel, `GET /api/sessions/:id/advice` for delivered signals.
- Redactions: `records.ts` skips `market`, `reputation` and the ledger (`records.ts:15-29`), so dealer, auction and loan data cannot be reconstructed from Records; project it explicitly instead.

## Accessibility

- Quote table with labeled columns and a spoken total; the new/used columns read row by row.
- Conflict and accuracy badges use icon + text, never color alone.
- The financing chart has a table alternative; money uses grouped digits and units, percentages are labeled.
- Full keyboard path showroom card → quote → finance → confirm with a trapped focus, visible focus ring, Esc to cancel and a confirmation step separate from preview; the delivery timeline honors reduced motion.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Advice shows accuracy, bias, seller conflict and cost before it is requested.
- [ ] The loan preview shows payment, term and total interest before ordering.
- [ ] A delivery that misses the work window is warned with a contractor alternative.
- [ ] Auction, relist and repair fees are shown before they are charged.

## Core dependencies (out of scope)

- Machine catalog tiers, lead times, used condition and the repair cost model.
- The advice accuracy/bias draw and the conflict representation.
- Equipment-loan pricing and settlement, and auction/relist fee rules.
- Scheduler work-order binding and delivery.
