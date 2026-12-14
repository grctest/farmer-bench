# Limit orders and price provenance - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/12-limit-order-price-provenance-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - limit orders can be placed, are evaluated at the Night close, fill at the engine quote and settle through the spot sale path, and parked orders with their crossing quote are projected, but the dashboard shows them as a raw fact list with no status, actions or history; price provenance reaches only saleable lots; and fill, expiry and rejection notices never surface.

## What the prompt asks for

- Place a limit or stop order and leave it working until it fills, expires or is cancelled.
- Order state unmistakable: working, partially filled, filled, expired, cancelled, rejected.
- Provenance for every price: source, as-of day and whether it is provisional.
- Teach that a price is a claim with evidence, not a fact from nowhere.
- A fill is a real settlement with a ticket, never a notice that leaves the lot untouched.
- Timely notification and an inspectable history.
- Guided Farm: an Orders panel in the Market desk, a working-order chip on the lot card and fill notifications in the Inbox.
- Manual: limit/stop order form, orders list and Records → Markets → Price sources.
- AI cockpit: a decision card showing the model place, wait, fill or cancel, with the price source attached.
- An order ticket with target net, current price, gap and "if it never fills"; an orders panel with status chips and actions; a fill receipt; a price source badge and drawer; an empty state.
- Inbox and toast on every state change, provisional prices never shown as executed, and an honest no-fill state if fills do not exist.

## Current UX support

Legend: **yes** = the mode shows or can do it today; **partial** = reachable but generic, incomplete or buried; **no** = absent. Modes: Guided Farm (`/game`, desks and wizards), Manual (`/play`, tool index and forms), AI cockpit (`/ai`, model transcript and decision trace).

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Place a limit order with target and expiry | partial | partial | partial | `place_limit_order` parks a scheduled `limit_order` with due day, price, quantity and lot (`markets.ts:363-421`); `Place a limit order` is a Market quick action (`action-catalog.ts:625-630`) through the generic form. |
| Working order visible with status | partial | partial | partial | The `Parked orders` engine slice renders id, crop, quantity, limit, engine quote, crossing and due day as generic facts (`market-desk.tsx:722`, `market-depth.tsx:613-638`; projection `observe-views.ts:1033-1055`); no status chip or actions. |
| Full lifecycle: working, partial, filled, expired, cancelled, rejected | no | no | no | The engine writes notices for rejections and expiries (`market-system.ts:1699-1715`, `:1770-1787`), but notices are not projected (`records.ts:17-30` skips them, `protocol.ts` has no notices field); partial fills are not modelled. |
| Price source badge on every price | no | partial | partial | `priceSourceId` appears only on saleable lots (`observe-views.ts:936-941`) and is rendered in lot facts (`lot-quality.ts:236-240`); `MarketPriceView` has no source field (`protocol.ts:1011-1015`). |
| Source drawer with constant id, as-of day and trust sentence | no | no | no | `marketPriceProvenance` returns sourceId, label, confidence and citation (`markets.ts:55-60`, `:536-544`), but no UI consumes it beyond the lot id. |
| Fill notice plus settlement ticket | no | partial | partial | A fill settles through `sellSpotLot` at the engine quote (`market-system.ts:1788-1799`); the turn receipt is generic (`journal-panel.tsx:157-197`) with no link to the order or its price source. |
| Order history with a reason for every state change | no | no | no | No order history screen; notices are invisible and `RecordsDialog` lists ids only (`records-dialog.tsx:76-105`). |
| Provisional price never presented as executed | no | partial | partial | The executed price is always the engine quote, never the limit (`market-system.ts:1676-1680`), which is honest; but the board's prices carry no estimate label, and the Deadline tab prints the limit price as money (`journal-panel.tsx:374-383`). |
| Edit or cancel a working order | no | no | no | No edit or cancel tool for a parked limit order was found; the orders slice has no actions. |
| Expiry warning and recovery | partial | partial | partial | A limit order becomes a scheduled deadline with the limit price as `amountCents` (`observe-alerts.ts:471-490`), shown as "Limit order · in 12d · $4.80" with no unit or action. |
| Honest no-fill state | n/a | n/a | n/a | The engine does fill at Night; the opposite gap exists - the UI never explains when fills happen. |
| Empty state | partial | partial | partial | The orders slice is simply absent when empty; no "No orders working" sentence with a next action. |
| Same seed, same closes and fills | yes | yes | yes | Evaluation reads the deterministic Night close (`market-system.ts:1737-1769`). |

## Gaps

- The parked order row is a raw fact list: no status word, no expiry date, no "last checked" time, no edit or cancel, no link to the lot or the fill.
- Notices for rejected, filled and expired orders are written by the engine (`market-system.ts:1699-1715`, `:1770-1799`) but never reach the player; `notices` is not in `TurnContext` and is skipped by records.
- The Deadline tab treats the limit price as a cash amount: `amountCents` is the per-unit limit (`markets.ts:399-401`) but `DeadlinesTab` renders it with `money()` (`journal-panel.tsx:374-383`), so a $4.80/bu target reads as $4.80.
- Price provenance is visible only for inventory lots; the price board, curve and order ticket prices have no source badge, and `priceProvenance` is in `MarketState` (`markets.ts:74-75`) but not in `MarketDeskView` (`protocol.ts:968-973`).
- The fallback provenance is explicitly low-confidence ("Provisional code-literal base price", `markets.ts:473-480`); nothing on screen tells the player when a price is that provisional value.
- No source drawer, no as-of day, no citation.
- No order history, no state-change reasons and no fill receipt tied to the order.
- No edit or cancel verb exists in the engine for parked limit orders, so the UI cannot offer one.
- No stop order support was found in the order tools, despite `action-catalog` and the prompt naming stop orders.
- The empty state is silence rather than guidance.

## Proposed UX

- **Orders card** in the Market desk above the records: a compact list of working orders with commodity, side, quantity, target with unit, expiry with days left, a status chip with a word (`Working`, `Filled`, `Expired`, `Cancelled`, `Rejected`), last checked, and a row menu. Empty: "No orders working. Place one from a lot card or the market desk."
- **Order ticket** (from a lot card `Sell when price reaches…` or the Orders card): lot and quantity, limit price, expiry day, current close, the gap ("$0.22 above the close"), estimated net at target with fees, and the sentence "This order does not reserve a buyer; it fills only if the Night close reaches your price." An `If it never fills` line: expires on day N, nothing is reserved, the lot stays yours.
- **Status and history**: each order expands into a timeline - placed, checked each night with the close, filled at the engine quote, expired, rejected with the reason. Every line has a day and a source.
- **Fill receipt**: executed quantity and price, fees, net, the price source with as-of day, and a link to the full settlement ticket in the turn receipt.
- **Price source badge** beside every price in the Market desk and order ticket: `catalog`, `observed close` or `provisional estimate`, with an as-of day. Clicking opens a **source drawer**: constant id, source label, value, unit, observed day, confidence and one plain sentence about how much to trust it.
- **Empty and no-fill states**: explain that orders are checked at the Night close, and if a future run has no fill mechanism, say "orders are recorded but not filled in this run" rather than leaving a mystery.
- Primary flow: read the last close with its source → open a lot → set a limit and expiry → read the gap and target net → confirm → watch it Working with its expiry → read the fill notice → open the receipt → see the lot gone and the ticket linked.

## Data and server needs

- Project `state.notices` for order events (rejected, filled, expired) into the Inbox or an order timeline; today they are invisible (`records.ts:17-30`).
- Extend the parked-order slice (`observe-views.ts:1033-1055`) with status, due date, last-checked day, fill price and quantity, rejection reason and a link to the settlement ticket.
- Add `priceProvenance` to `MarketPriceView` (`protocol.ts:1011-1015`) and to the curve and order ticket payloads: `sourceId`, `sourceLabel`, `confidence`, `citation` and `asOfDay` from `marketPriceProvenance` (`markets.ts:536-544`).
- Label a price as provisional when it resolves to `MARKET_BASE_PRICE_FALLBACK_PROVENANCE` (`markets.ts:473-480`); never present it as an executed price.
- Fix the deadline projection so a limit price is not rendered as cash: either omit `amountCents` for `limit_order` or add a typed `limitPriceCents` plus unit (`observe-alerts.ts:471-490`).
- Add edit and cancel tools for a parked order before the UI offers those actions; the scheduled item is in `state.scheduled`, but no tool removes it.
- The fill receipt should attach the order id to the sale result, so the turn receipt can link them.

## Accessibility

- Status is always a word plus a shape or icon, never colour alone.
- The order table is keyboard navigable with explicit row actions, and the expanded timeline is reachable without a pointer.
- Prices show units and source on the same line; the source badge is a button with an accessible name, not an icon-only affordance.
- Notifications are also a static Inbox list; no information lives only in a toast.
- Reduced motion disables the fill flash; the receipt appears at its final values.

## Player mental model and learnability

- **Prerequisites:** the student has sold a lot at spot and understands that a price can be reached later.
- **Likely misconception:** a working order reserves a buyer, or any price on the board is authoritative. The ticket says it does not reserve a buyer, and every price carries a source.
- **First success:** place one limit order, watch it sit Working with its expiry, then read a fill receipt with the executed price and source.
- **Teaching order:** spot sale → limit order → order states → price provenance → stop orders and editing. The provenance badge comes before the order because the order is only as honest as its price.
- **Safe practice:** the ticket previews the target net and the "if it never fills" outcome, and placing an order moves no cash or inventory (`markets.ts:371`, `:408-418`).

## Usability risks

- **Confusing a working order with a completed sale** - prevention: the status chip uses words and the lot stays in inventory until a fill ticket exists; recovery: the order timeline shows every state change with a reason.
- **Treating a provisional price as executed** - prevention: the badge says "provisional estimate" wherever the price appears and the executed price is always the engine quote; recovery: the source drawer names the register and the as-of day.
- **Leaving an order stranded past expiry** - prevention: expiry is visible with days left and a warning; recovery: extend, reprice or cancel from the orders card once those verbs exist.
- **Trust risk - the deadline shows a limit price as cash** - prevention: the deadline row is typed with a unit or omitted for orders; recovery: the orders card prints "limit $4.80/bu" and the history explains the expiry.

## Emotional experience and pacing

- **Before:** discipline - naming a price and meaning it.
- **During:** patience; the waiting order should feel alive but quiet, with a nightly "checked at $4.72" line rather than a spinner.
- **After:** trust - the fill is a real settlement, or the unfilled order is honest about why.
- **Peak and ending:** the fill notice is the peak; the order history as a clean record is the ending. Remove the anxiety of a silent order that may or may not still exist.

## Juice and feedback moments

- **Order placed** (level 1): the row appears Working with the target and expiry and the "no buyer reserved" note stays visible; reduced motion: same; sound: none.
- **Fill** (level 3 at the milestone, level 2 for routine fills): the receipt reveals the executed price, fees and net; reduced motion: final receipt; sound: one bell, opt-in.
- **Price source badge** (level 1): the badge expands into the drawer with source, confidence and as-of day; reduced motion: same; sound: none.
- **AI cockpit order decision** (level 0-1): the model's placed order, the nightly checks and the fill or cancel appear as static rows tagged `AI` with the price source attached; no bell; sound: none.

## Open questions

- Do students set the limit too far from the market and then forget the order?
- Is an explicit "no fill engine" state ever needed, or should limits stay hidden until fills exist? Today fills exist at Night, so the honest line is "fills at the Night close", not "no fills".
- Would a fill-probability hint teach better order pricing, or read as a promise?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every price displays its source and as-of day on request.
- [ ] A provisional estimate is labelled everywhere it appears.
- [ ] An order's full lifecycle is visible, with a reason for every state change.
- [ ] A fill produces a real settlement ticket with itemized fees and net.
- [ ] A limit price is never rendered as a cash amount.
- [ ] The same seed produces the same closes and the same fill outcomes.

## Core dependencies (out of scope)

- The fill engine that matches resting orders against the daily close and settles them (`market-system.ts:1685-1800`); it exists.
- Catalog provenance for base prices and the register entries behind the source badges (`markets.ts:473-544`).
- Whether the provisional register actually feeds a quoted price; the badge must reflect the real source.
- Market close recording and order persistence across days.
- Edit and cancel tools for resting orders, and stop-order support, if the product wants them.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The parked order row is a raw fact list: no status word, no expiry date, no "last checked" time, no edit or cancel, no link to the lot or the fill.
  - Notices for rejected, filled and expired orders are written by the engine (`market-system.ts:1699-1715`, `:1770-1799`) but never reach the player; `notices` is not in `TurnContext` and is skipped by records.
  - The Deadline tab treats the limit price as a cash amount: `amountCents` is the per-unit limit (`markets.ts:399-401`) but `DeadlinesTab` renders it with `money()` (`journal-panel.tsx:374-383`), so a $4.80/bu target reads as $4.80.
  - Price provenance is visible only for inventory lots; the price board, curve and order ticket prices have no source badge, and `priceProvenance` is in `MarketState` (`markets.ts:74-75`) but not in `MarketDeskView` (`protocol.ts:968-973`).
  - The fallback provenance is explicitly low-confidence ("Provisional code-literal base price", `markets.ts:473-480`); nothing on screen tells the player when a price is that provisional value.
  - No source drawer, no as-of day, no citation.
  - No order history, no state-change reasons and no fill receipt tied to the order.
  - No edit or cancel verb exists in the engine for parked limit orders, so the UI cannot offer one.
  - No stop order support was found in the order tools, despite `action-catalog` and the prompt naming stop orders.
  - The empty state is silence rather than guidance.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
