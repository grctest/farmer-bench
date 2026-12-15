# Input supplier counterparty - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-22-input-supplier.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Market desk lists input catalog prices with a price split from the input-market readout and active supply shocks, and the Shop opens the order form with quantity and delivery hints; but there is no supplier card with standing, no quote panel with bulk tiers, no partial-fill or strike preview, no delivery tracker, and no cancel-order surface even though the engine supports partial fills, restocking fees and standing.

## What the prompt asks for

- Make the supplier a named relationship the player can see and reason about, not hidden state.
- Let the player quote, compare and order inputs with the full price story before committing.
- Show plainly how standing changes availability, price and terms - and what moves standing up or down.
- Make prepayment, delivery timing, partial fills, supply shocks and substitutes legible.
- Keep every order cancellable, recoverable and posted exactly once.
- Teach the economics: bulk tier versus cash on hand versus trust.
- Provide a supplier card, a quote panel, an order confirmation, a delivery tracker, a standing drawer and empty states.
- Preview cash before -> after, delivery day, partial-fill risk and the standing consequence of cancelling; end Order in an in-dialog receipt with "Order another".
- Recover from no cash, stock-out, partial fill, strike, cancellation and low standing with a next valid action.
- Keep the flow keyboard-only, with reduced motion, color-independent standing, units on every number and a bounded, unit-labelled quantity.
- Give AI mode a trace of quote -> order -> partial fill or strike -> delivery -> settlement -> standing change.

## Current UX support

Legend: yes = the flow exists and is legible end to end; partial = a generic or incomplete affordance exists; no = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Supplier card: standing word+icon+value, why sentence, availability meter, service fee, shock banner, history | partial | no | no | Supplier id text `market-desk.tsx:779-783`; standing factor in the split `:855-859`; optional counterparty row `counterparty-panel.tsx:98-130`; engine per-supplier standing `reputation.ts:381-429`; no availability meter or service fee |
| Browse inputs: category, product, unit, price, stock | yes | yes | partial | Shop Inputs tab `shop-dialog.tsx:81-100,531-580`; input price list `market-desk.tsx:748-805`; inventory table `:993-1026` |
| Request quote with itemized lines, no cash moves | partial | partial | no | `get_input_market` `markets.ts:2028-2085`; split rows `input-price-split.ts:45-96`; rendered capped at 12 `market-desk.tsx:806-871`; no per-product quote panel |
| Adjust quantity: bulk tier and totals refresh | partial | partial | no | Quantity field `action-fields.ts:494-503`; bulk tier only a lesson sentence `:1106-1109`; engine tier lookup `input-market.ts:669-673` |
| Place order with cash before/after, delivery day, partial-fill risk, standing note | partial | partial | no | Generic action preview `action-dialog.tsx:457-505`; receipt `:883-981`; lessons `action-fields.ts:1106-1109`; delivery hint `:504-512` |
| Track delivery: ETA, in transit, delivered | partial | partial | no | Scheduled input delivery `input-market.ts:910-930`; inbox line only; arrived stock appears in inventory `market-desk.tsx:993-1026`; no delivery chip |
| Cancel order with refund, restocking fee and standing dock | partial | no | no | Engine `cancel_input_order` `inputs.ts:492-505`; fee message `input-market.ts:497`; the tool is referenced nowhere in `_astro` |
| Supplier standing view: band, history, what moves it | partial | no | no | Counterparty row only; engine key and writer `reputation.ts:381-396,405-429`; no drawer or history |
| Read a shock: rationing, substitutes, affected products | partial | partial | no | Shock list `market-desk.tsx:872-909` with category, severity, multiplier, rationing and expiry; substitutes are engine-only `supply-shocks.ts` |
| Partial fill / strike / stock-out with a next action | partial | partial | no | Codes `language.ts:6,34,218`; `PARTIAL_FILL` counted as success `outcome-banner.tsx:74`; engine fill `input-market.ts:152-174`; no pre-order preview |
| Planting before delivery is blocked and explained | yes | yes | n/a | Hint "Seed must already be in inventory" `hints.ts:6-7`; lesson "Inputs arrive the next morning" `action-fields.ts:1106-1107`; engine delivery scheduling `input-market.ts:1070-1100` |
| Prepayment made understandable | partial | partial | no | Lesson line `action-fields.ts:1108`; prepaid ledger entry `input-market.ts:920-930`; no worked example on the form |
| Empty states: "New supplier - neutral terms", "No active shortage", "No orders yet" | no | no | no | Shop says "No matching products" `shop-dialog.tsx:573-577`; nothing else exists |
| AI trace of quote -> order -> fill -> delivery -> standing | no | no | partial | Generic decision trace `decision-trace-panel.tsx:163-237` in `RunDetail.tsx:580`; no order or standing detail |

## Gaps

- The supplier is an id string and an optional counterparty row, not a relationship card: standing, availability share and the service-fee multiplier are engine-owned (`input-market.ts:685-706`, `reputation.ts:381-429`) but appear only if an inbox readout happens to carry them (`input-price-split.ts:76-79`).
- The quote is a flat capped list (`market-desk.tsx:812-864`): no per-product quote, no bulk-tier table, no ETA, no on-hand and in-transit beside the price.
- The order form is generic - product, quantity, optional delivery day (`action-fields.ts:489-527`) - and the bulk/prepay caveat is a lesson sentence, not a deal.
- No partial-fill risk is shown before ordering, and `PARTIAL_FILL` is treated as success by the outcome banner (`outcome-banner.tsx:74`); the shortfall is buried in receipt details.
- There is no delivery tracker: scheduled deliveries are engine state (`input-market.ts:910-930`) with an inbox line, not a chip reading ordered -> in transit -> arriving today -> delivered.
- Cancel is engine-only: `cancel_input_order` exists (`inputs.ts:492-505`) and computes the refund and restocking fee, but no control references it, so neither the fee nor the standing dock can be previewed.
- Supplier standing has no home: the engine keys it per supplier (`reputation.ts:381-429`), while the UI has no band, history or recovery tips.
- The shock banner names categories rather than products, lists no substitutes, and is not attached to the affected quote line (`market-desk.tsx:872-909`).
- A disabled `Order` never states why; the product list button has no reason and no max-affordable quantity (`shop-dialog.tsx:559-570`).
- No empty state says `New supplier - neutral terms` or `No orders yet`, so the relationship reads as empty rather than new.

## Proposed UX

- **Supplier card (Shop -> Inputs, top):** `🌾 Prairie Seed & Supply · supplier`, standing `54 - Neutral` as word, icon and value, `about 80 of 100 units allocatable`, service fee `+2%`, `No active shortage` banner, and `Details` opening the standing drawer.
- **Quote panel per product:** unit price, base price, market-index line, shock line, standing line, bulk-discount line and total; a quantity stepper bounded by today's allocatable share with the cap reason in text; on hand and in transit; earliest delivery day; a note naming what can still change.
- **Order confirmation:** `Cash $12,400 -> $10,150`, `Delivery day 43`, `May partially fill: 100 units requested`, `Cancelling docks standing 1`, and a disabled `Order` that states its reason and offers the max affordable quantity or a substitute.
- **Delivery tracker chip:** `Ordered -> In transit -> Arriving today -> Delivered`, with `60 of 100 shipped` on a partial fill and a link to the Inbox line.
- **Standing drawer:** the band scale, recent events (`order settled +1`, `order cancelled -1`), what raises or lowers standing, and one recovery tip.
- **Cancel dialog:** `Refund $Y after a $Z restocking fee. Standing -1.` before the confirm, and a receipt that shows one refund.
- **Shock banner attached to the product:** rationing percentage, affected products and substitutes with a one-click `Quote substitute`.
- **Empty states:** `New supplier - neutral terms`, `No active shortage`, `No orders yet`.
- **Manual:** render the quote readout as a definition list beside `order_input`, with index, shock, standing and bulk lines labelled.
- **AI cockpit:** an order trace line per turn - quote, order, fill or strike, delivery, settlement, standing delta - each linked to the settled result.

## Data and server needs

- Project per-supplier standing (score, band, availability share, service-fee multiplier) from `reputation.ts:381-429` and `input-market.ts:685-706` into a typed `supplier` slice.
- Project the `get_input_market` quote as a typed slice: unit price, index/shock/standing lines, bulk tiers, ETA, availability, on-hand, in-transit and substitutes (`markets.ts:2028-2085`).
- Project scheduled input deliveries with their state - ordered, due day, requested versus fulfilled quantity, delivered - from the scheduled items (`input-market.ts:910-930`).
- Expose `cancel_input_order` in the action catalog with a preview of refund, restocking fee and standing delta (`inputs.ts:492-505`).
- Attach supply shocks to affected product ids and substitutes; `SupplyShockView` already carries `affectedProductIds` and categories (`protocol.ts:2809-2820`).
- Surface the order result's supplier standing delta and price multiplier (`input-market.ts:991-1000`) in the receipt instead of dropping non-cents keys.

## Accessibility

- Standing is word, icon and number, never colour alone.
- Money carries `$` and quantities carry units (bags, gallons, tons).
- Quote lines are a definition list or readable table with a text total, not a chart.
- Full keyboard path from Shop to confirm; focus is trapped in the order dialog and Escape cancels.
- Delivery and standing changes are announced in a live region.
- Reduced motion removes truck animation while the ETA text remains.
- Plain-language mode explains "service fee" as "a small charge based on how much the supplier trusts you".
- At 360 px quote lines and the order dialog stack to one column with no horizontal overflow; stepper, `Order` and `Cancel` keep 44 px targets.
- Axe is clean of serious/critical violations; each control's accessible name matches its visible label ("Order 25 bags of corn seed"), never an internal order id.

## Player mental model and learnability

- **Prerequisites:** the student has ordered an input before and knows seed must arrive before planting.
- **Likely misconception:** the quoted price is the final price and the order ships whole. The quote must itemize each line and the confirmation must flag partial-fill risk.
- **First success:** quote seed, read the bulk-tier line, order, track the delivery chip to `delivered`, then plant the field.
- **Teaching order:** browse -> quote -> read the price lines -> order and track delivery -> read standing -> handle a shortage or a cancellation.
- **Safe practice:** quotes move no cash, and a cancelled order previews the restocking fee and standing effect before the player confirms.

## Usability risks

- **Planting before the seed arrives** - prevention: the plant action checks delivery and says `Seed arrives on day N`; recovery: the field plan stays editable while the order is in transit.
- **Cancelling and expecting a full refund** - prevention: the cancel dialog shows the restocking fee and the standing dock; recovery: the receipt shows one refund, and a second cancel cannot mint cash.
- **Treating a partial fill as a full delivery** - prevention: the tracker says `60 of 100 shipped`; recovery: accept the fill, reduce the order or wait for the rest.
- **A disabled Order with no visible reason** - prevention: when cash is short or stock is gone the button carries the reason in text and shows the max affordable quantity; recovery: the quantity stays editable and a substitute is one click away.
- **A quote that looks settled** - prevention: index, shock and standing lines that can still move are labelled `estimate` and visually distinct; recovery: a stale quote blocks `Order` with `Prices changed. Review the new quote.`

## Emotional experience and pacing

- **Before:** a practical need - the field needs seed.
- **During:** trust-building, with each quote line legible and no surprise at cash.
- **After:** reliability when the order lands, and a fair deal even when it is short.
- **Peak and ending:** the delivery arriving before planting day is the peak; the next quote showing better terms from standing is the ending.

## Juice and feedback moments

- **Quote refreshes** (level 1): price lines update with the bulk tier and the total; reduced motion: same; sound: none.
- **Delivery arrives** (level 2): the delivery chip goes to delivered and the Inbox line posts; reduced motion: static chip; sound: truck horn, opt-in.
- **Shortage banner** (level 1): the shock line attaches to the affected product with substitutes listed; reduced motion: same; sound: none.

## Open questions

- Do students understand prepayment - cash leaves before the goods arrive - without a worked example?
- Is standing best taught by one cancellation penalty, or by a positive first-order bonus?
- How much partial-fill risk is fair before a student feels cheated?

## Acceptance criteria

- [ ] A student can find the supplier, quote, order, track delivery and read standing without JSON or a tool name.
- [ ] The quote shows every player-relevant price line before purchase.
- [ ] Standing changes are visible, explained and never silent.
- [ ] A cancelled order refunds once, shows the fee, and docks standing once.
- [ ] Stock-out, strike, partial fill and no-cash each offer a next valid action.
- [ ] Seed cannot be planted before its delivery, and the UI says why.
- [ ] Delivery and price-shock events land in the Inbox and stay inspectable.
- [ ] The flow works keyboard-only, with reduced motion and color-independent standing.
- [ ] No raw tool name, JSON or id appears on the supplier card, quote or order dialog; product and order are pickers and the quantity is bounded, unit-labelled and defaulted.
- [ ] Cash before -> after, delivery day and partial-fill risk are visible before Order, and Order ends in an in-dialog receipt with "Order another".
- [ ] A disabled Order states its reason in text and offers the next valid quantity or substitute.
- [ ] The order dialog at 360 px has no horizontal overflow, keeps 44 px targets, and axe reports no serious/critical violations.
- [ ] A test names the double-cancel guard: one refund and one standing dock per order.

## Core dependencies (out of scope)

- Supplier standing, availability share and the service-fee multiplier are engine-owned; the UI must read them, never estimate them (`reputation.ts`, `input-market.ts`).
- Seeded price shocks, strikes, rationing and substitute lists are engine draws; the UI can explain an outcome but cannot promise a price (`supply-shocks.ts`).
- Delivery scheduling, prepayment and refund/restocking-fee math live in the engine (`input-market.ts:910-1035`).
- Bulk-discount tiers and stock caps come from the catalog (`catalog/products.ts`).
- If standing is not published as a read model, the card can only show a generic supplier and must say so honestly.
