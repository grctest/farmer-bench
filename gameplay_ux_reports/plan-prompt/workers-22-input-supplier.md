# Input supplier counterparty - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-22-input-supplier.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The build recognises suppliers as counterparties, publishes an itemised input-price split (catalog base, market move, commodity and energy betas, supply and supplier-standing multipliers), and lists products with unit price and stock in the Shop. The missing half is the relationship: there is no supplier card that explains availability, service fees or standing consequences, no quote drawer that presents the split before purchase, and no delivery tracker or cancel flow. The most important price lines are computed in `input-price-split.ts:48-98` but the Shop only renders a price and stock (`shop-dialog.tsx:91-96`); the split is assembled in the market desk (`market-desk.tsx:943`) without a supplier-facing surface.

## What the prompt asks for

- Make the supplier a named relationship the player can see and reason about.
- Let the player quote, compare and order inputs with the full price story before committing.
- Show how standing changes availability, price and terms, and what moves standing up or down.
- Make prepayment, delivery timing, partial fills, supply shocks and substitutes legible.
- Keep every order cancellable, recoverable and posted exactly once.
- Teach bulk tier versus cash on hand versus trust.
- Provide a supplier card, a quote panel, an order confirmation dialog, a delivery tracker, a standing drawer and honest empty states.
- Preview cash before/after, delivery day, partial-fill risk and the standing consequence of cancelling.
- Show standing changes in a sentence and never silently.
- Give AI mode a quote -> order -> partial fill -> delivery -> settlement -> standing trace.

## Current UX support

Legend: yes = the flow exists and is legible end to end; partial = a generic or incomplete affordance exists; no = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Supplier recognised as a counterparty kind | yes | yes | partial | `counterparty-plan.ts:12` (`supplier`); standing row `counterparty-panel.tsx:152-186` |
| Standing band, number, causes, blacklist | partial | partial | partial | `counterparty-panel.tsx:118-125`, `:186-207`, `:217-261`; `counterparty-plan.ts:463-467` |
| Named supplier card with availability and service fee | no | no | no | Counterparty row has standing only; no availability meter or fee line |
| Itemised quote (base, market, beta, shock, standing, bulk) | partial | partial | no | `input-price-split.ts:8-20`, `:48-98`; market desk `market-desk.tsx:943` |
| Shop product list with unit price and stock | yes | yes | no | `shop-dialog.tsx:91-96`; order picker `:696` |
| Quantity bounded, unit-labelled, defaulted | partial | partial | no | Generic stepper in shared form; no plan-need default or cap message |
| Order preview of cash before/after and delivery day | partial | partial | no | Shared deal block `action-dialog.tsx:753`; generic preview `:506-555` |
| Partial-fill disclosure before order | no | no | no | `SupplyShockView.rationingPct` published `protocol.ts:3284-3295`; no order split shown |
| Delivery tracker ordered -> in transit -> delivered | no | no | no | No delivery chip; Inbox lines come from settled details `action-dialog.tsx:1006` |
| Cancel order with refund, fee and standing dock | no | no | no | No cancel surface; generic receipt `:969-1129` |
| Shock / shortage banner with substitutes | partial | partial | no | Shock lines `action-summary.ts:174-190`; shock chips `market-desk.tsx:1131-1152`; no substitutes |
| Standing change announced in a sentence | partial | partial | partial | Cause lines `counterparty-panel.tsx:234-256`; not tied to an order |
| In-dialog order receipt | partial | partial | no | Generic receipt with `Do another` `action-dialog.tsx:969-1129` |
| AI quote-to-settlement trace | no | no | partial | Decision trace `decision-trace-panel.tsx:326-335`; raw tool leaks `:332`; no price payload |

## Gaps

- There is no supplier card. The counterparty panel shows standing and causes (`counterparty-panel.tsx:186-261`) but no availability meter, service fee, "why this matters" sentence or active-shock banner.
- The price split is computed but not surfaced as a quote. `inputPriceSplitRows` builds base/quote/move/beta/factor lines (`input-price-split.ts:48-98`) and the market desk calls it (`market-desk.tsx:943`), but the Shop renders only `price` and `stockQuantity` (`shop-dialog.tsx:91-96`).
- No delivery model exists to track. Orders arrive as generic action results and receipt lines from settled details (`action-dialog.tsx:1006`); there is no `ordered / in transit / delivered` chip or planting gate.
- Partial fills are published but not previewed. `SupplyShockView.rationingPct` (`protocol.ts:3290`) is rendered as a shock chip (`market-desk.tsx:1150-1152`) but never split into an order's shipped versus unavailable units.
- Cancellation, refunds and restocking fees have no player surface: no button, no reason, no once-only receipt.
- The standing consequence of an order or cancellation is not stated in a sentence; the cause feed is generic (`counterparty-panel.tsx:234-256`).
- Stock-out and strike states are not represented as disabled options with reasons; the Shop shows a number, not a reason.
- The AI trace humanizes tool names (`decision-trace-panel.tsx:48-49`) but shows the raw tool on `:332` and has no quote/standing payload.

## Proposed UX

- **Supplier card** in Shop -> Inputs and Holdings -> Relationships: supplier name, `Standing 72 - friendly`, an availability meter (`about 80 of 100 units allocatable`), service fee in words, an active-shock banner, a "why this matters" sentence and recent history. Open `Details` for the standing drawer.
- **Quote panel**: read-only line items built from the published split — `Catalog base`, `Market index`, `Commodity link`, `Energy link`, `Supply shock`, `Supplier standing`, `Bulk tier`, `Final unit price`. Lines the server did not publish read "not published", never zero. A note says which lines can still move before settlement.
- **Order dialog** reusing the shared preview + receipt shell: quantity stepper bounded by cash and stock, defaulted to the field's seed need, with `$` and units; `Cash before -> after`, delivery day, partial-fill possibility and `Cancelling docks standing by 1` above `Order`. Each movable line carries an `estimate` tag.
- **Delivery tracker**: `ordered -> in transit -> arriving today -> delivered`; a partial fill reads `60 of 100 units ship now, 40 back-ordered` with an accept/reduce/wait choice. Planting before arrival is refused with `Seed arrives on day N`.
- **Cancel dialog**: shows `Refund $Y after $Z restocking fee` and `Standing -1` before `Cancel`, ends on a receipt, and a second cancel cannot mint cash.
- **Standing drawer**: band scale, recent events (`order settled +1`, `order cancelled -1`), what raises/lowers standing and recovery tips.
- **Empty states**: `New supplier - neutral terms`, `No active shortage`, `No orders yet` — each with the next action.
- **Manual**: keep tool forms; render the same quote line table and a supplier-standing record from published data, with no id fields.
- **AI cockpit**: a trace strip per order — quote lines -> order -> fill or strike -> delivery -> settlement -> standing delta — each number linked to the settled result, with no raw tool name.

## Data and server needs

- Publish a typed supplier view: id, name, standing band, availability share, service fee, active shock and next enabling tool; the client currently reads standing only (`counterparty-plan.ts:186-191`).
- Publish the quote lines with source and as-of day, not just the final `quoteCents` (`input-price-split.ts:70-95`); mark which are estimates.
- Publish delivery state (ordered/in transit/delivered), partial-fill split and a once-only cancellation with its refund and standing dock.
- Publish substitutes and stock-out/strike reasons as bounded, named rows.
- Redaction: supplier standing is counterparty state; keep any negotiated terms or dispute notes behind a detail disclosure and off shared leaderboards.

## Accessibility

- Standing uses word + icon + number, never colour alone (`friendly - 72`).
- Money carries `$`; quantities carry units (bags, gallons, tons).
- Quote lines are a readable definition list with a text total, not a chart.
- Full keyboard path from Shop to confirm; focus is trapped in the order dialog; Escape cancels and returns focus to the product card.
- Delivery and standing changes are announced in a live region.
- Reduced motion removes any truck animation; the ETA text remains.
- Plain-language mode explains "service fee" as "a small charge based on how much the supplier trusts you".
- At 360 px quote lines and dialog stack to one column with no horizontal overflow; stepper, Order and Cancel keep 44 px targets.
- Axe is clean (no serious/critical) on the supplier card and with the dialog open; each control's name matches its visible label ("Order 25 bags of corn seed"), not an internal id.

## Player mental model and learnability

- **Prerequisites:** the student has ordered an input and knows seed must arrive before planting.
- **Likely misconception:** the quoted price is final and the order ships whole. The quote must itemize each line and the confirmation must flag partial-fill risk.
- **First success:** quote seed, read the bulk-tier line, order, track the chip to "delivered", then plant the field.
- **Teaching order:** browse, quote, read the price lines, order and track delivery, read standing, then handle a shortage or a cancellation.
- **Safe practice:** quotes move no cash, and a cancelled order previews the fee and standing effect before confirming.

## Usability risks

- **Planting before seed arrives** - prevention: the plant action checks delivery and says "Seed arrives on day N"; recovery: the field plan stays editable while the order is in transit.
- **Cancelling and expecting a full refund** - prevention: the cancel dialog shows the restocking fee and standing dock; recovery: the receipt shows one refund and a second cancel cannot mint cash.
- **Treating a partial fill as a full delivery** - prevention: the tracker shows `60 of 100 shipped`; recovery: accept the fill, reduce the order or wait.
- **A disabled Order with no visible reason** - prevention: when cash is short or stock is gone the button states why and shows the max affordable quantity; recovery: quantity stays editable and a substitute is one click away.
- **A quote that looks settled** - prevention: index, shock and standing lines that can still move are tagged `estimate`; recovery: a stale quote blocks Order with "Prices changed. Review the new quote."

## Emotional experience and pacing

- **Before:** a practical need - the field needs seed.
- **During:** trust-building, with each quote line legible and no surprise at cash.
- **After:** reliability when the order lands, and a fair deal even when it is short.
- **Peak and ending:** delivery arriving before planting day is the peak; the next quote showing better terms from standing is the ending.

## Juice and feedback moments

- **Quote refreshes** (level 1): price lines update with the bulk tier and total; reduced motion: same; sound: none.
- **Delivery arrives** (level 2): the delivery chip goes to delivered and the Inbox line posts; reduced motion: static chip; sound: truck horn, opt-in.
- **Shortage banner** (level 1): the shock line attaches to the affected product with substitutes; reduced motion: same; sound: none.

## Open questions

- Do students understand prepayment - cash leaves before goods arrive - without a worked example?
- Is standing best taught by one cancellation penalty or by a positive first-order bonus?
- How much partial-fill risk is fair before a student feels cheated?

## Acceptance criteria

- [ ] A student can find the supplier, quote, order, track delivery and read standing without JSON or a tool name.
- [ ] The quote shows every player-relevant price line before purchase.
- [ ] Standing changes are visible, explained and never silent.
- [ ] A cancelled order refunds once, shows the fee and docks standing once.
- [ ] Stock-out, strike, partial fill and no-cash each offer a next valid action.
- [ ] Seed cannot be planted before delivery, and the UI says why.
- [ ] Delivery and price-shock events land in the Inbox and stay inspectable.
- [ ] The flow works keyboard-only, with reduced motion and colour-independent standing.
- [ ] No raw tool name, JSON or id appears; product and order are pickers and quantity is bounded, unit-labelled and defaulted.
- [ ] Cash before -> after, delivery day and partial-fill risk are visible before Order, and Order ends in an in-dialog receipt.
- [ ] A disabled Order states its reason in text and offers the next valid quantity or substitute.
- [ ] At 360 px the order dialog has no horizontal overflow, keeps 44 px targets, and axe reports no serious/critical violations.
- [ ] A test names the double-cancel guard: one refund and one standing dock per order.

## Core dependencies (out of scope)

- Supplier standing, availability share and the service-fee multiplier are engine-owned; the UI must read them, never estimate them.
- Seeded price shocks, strikes, rationing and substitute lists are engine draws; the UI can explain an outcome but cannot promise a price.
- Delivery scheduling, prepayment and refund/restocking-fee math live in the engine.
- Bulk-discount tiers and stock caps come from the catalog. If standing or delivery state is not published as a read model, the card must say "not published" rather than inventing one.
