# Supply shock pricing - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/05-supply-shock-pricing-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The server publishes a real `SupplyShockView` with category, severity, price multiplier, rationing percentage, affected products/categories and an expiry day (`src/_elysia/app/src/protocol.ts:3284-3295`), and the market desk renders shock chips with `price ×` and `N% supply` (`market-desk.tsx:1131-1152`). The price-split module already separates catalog base from supply, market, standing and bulk factors (`input-price-split.ts:8-20`, `:48-98`). What is missing is the decision layer: no quote drawer that builds the final price line by line with a source and as-of day, no rationing panel with substitutes or partial-fill split, no enterprise margin card, and no order receipt that repeats the multiplier actually paid.

## What the prompt asks for

- Make input-cost shocks visible in the Shop, the quote card and the enterprise margin card.
- Teach that a shock has a start, a magnitude and an expected end.
- Show rationing honestly: available units, substitute cost and the shortfall's plan effect.
- Connect sale side to input side: which enterprises still pay after the shock.
- Let the player buy now, wait, substitute or change what they grow.
- Keep every quote sourced and reproducible for the same seed.
- Provide a Shop shock card, quote drawer, rationing panel, margin card and shock history.
- Preview effective unit price, shock line, delivery ETA and cash after the order.
- Show a partial fill explicitly and keep the price paid even if the shock expires mid-order.
- Give AI mode a decision card reading a shocked quote, comparing substitutes and changing an order.

## Current UX support

Legend: yes = the flow exists and is legible end to end; partial = a generic or incomplete affordance exists; no = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Shock published with category, magnitude and expiry | partial | partial | no | `protocol.ts:3284-3295` (category, severity, priceMultiplier, expiresDay); dev sample `dialog-context.ts:494-501` |
| Shock badge on a Shop card | partial | no | no | `market-desk.tsx:1131-1152`; Shop products show only price/stock `shop-dialog.tsx:91-96` |
| Quote drawer with base, multiplier, standing, bulk lines | partial | partial | no | `input-price-split.ts:8-20`, `:48-98`; called at `market-desk.tsx:943`; not rendered as a drawer |
| Shock source and as-of day per line | no | no | no | Split rows carry only numbers and a source label `input-price-split.ts:20`; no as-of field |
| Rationing panel with substitutes | partial | no | no | `rationingPct` chip `market-desk.tsx:1150-1152`; no substitute list |
| Partial-fill split before ordering | no | no | no | No order split; shared preview `action-dialog.tsx:506-555` |
| Enterprise margin card before/after shock | no | no | no | No margin rows in `market-desk.tsx`; no enterprise economics view |
| Shock history in Records | no | no | no | Only live shock chips are rendered `market-desk.tsx:1131-1152` |
| Order preview with effective price and cash after | partial | partial | no | Shared deal block `action-dialog.tsx:753`; generic preview `:506-555` |
| Order receipt repeats the applied multiplier | partial | partial | no | Generic receipt `action-dialog.tsx:969-1129`; lines from settled details `:1006` |
| Quantity bounded by availability, unit-labelled | partial | partial | no | Order picker `shop-dialog.tsx:696`; no availability cap or shortfall chips |
| AI shocked-quote decision card | no | no | partial | Decision trace `decision-trace-panel.tsx:326-335`; raw tool leaked `:332`; no multiplier payload |

## Gaps

- Shock chips exist but are not tied to a product card. `market-desk.tsx:1131-1152` lists shocks globally; the Shop shows only `priceCents` and `stockQuantity` (`shop-dialog.tsx:91-96`), so a player cannot see the multiplier where they buy.
- The quote drawer is absent. `inputPriceSplitRows` produces the right lines (`input-price-split.ts:48-98`) and the market desk calls it (`market-desk.tsx:943`), but no surface presents them with a source badge and as-of day.
- Rationing is a chip, not a panel. `rationingPct` (`protocol.ts:3290`, `market-desk.tsx:1150-1152`) is never turned into "380 of 500 available, 120 short, substitute covers 60 at +$0.18/unit".
- There is no partial-fill preview. The shared action preview (`action-dialog.tsx:506-555`) has no order split, so a back-order can be mistaken for a full delivery.
- No enterprise margin view exists. A repo-wide search of `market-desk.tsx` finds no margin, revenue or break-even rows, so the prompt's central teaching device is missing.
- No shock history view: the only rendering is the live chip list.
- The receipt is generic (`action-dialog.tsx:969-1129`); it cannot guarantee that the multiplier in the preview equals the one paid.
- The AI trace shows a humanized tool (`decision-trace-panel.tsx:149`) but also the raw tool on `:332`, with no shocked quote or comparison payload.

## Proposed UX

- **Shop shock card**: product name, unit price, a shock chip `+12% · fuel`, an availability bar (`380 of 500 units`), a "why" line, and `Buy` / `Notify me`. Read the multiplier from the published shock rows, not an estimate.
- **Quote drawer** opened by `Details`: a line-by-line build-up — `Catalog base`, `Supply shock ×1.12`, `Market coupling`, `Supplier standing`, `Bulk discount`, `Final unit price` — each with a source badge and as-of day. Movable lines are tagged `estimate`.
- **Rationing panel**: `Available 380 of 500. 120 short. A substitute covers 60 units at +$0.18/unit.` with `Order partial` and `Choose substitute`.
- **Margin card** on the HUD: one row per enterprise with revenue estimate, input cost now, cost before the shock, margin now and break-even; a red/amber pill is paired with words (`Fertilizer +18% reduced corn margin by $41/acre`).
- **Order dialog** reusing the shared preview + receipt: quantity bounded by availability and defaulted to the plan's need, effective unit price repeated beside it, partial-fill split (`380 today / 120 later`), delivery ETA and cash after. The receipt keeps the multiplier actually paid even if the shock expires mid-order.
- **Shock history** in Records: a timeline of category, multiplier, start, expected end and affected products, with a text summary.
- **Empty state**: `No supply shocks right now. Input prices still move with markets.`
- **Manual**: keep quote and order forms; render the same line table and a shock-history table from published data.
- **AI cockpit**: a decision card — model reads shocked quote, compares substitutes, changes order — with the applied multiplier in the trace and no raw tool id.

## Data and server needs

- Publish shock rows with `startDay` and an expected-end sentence in words, not only `expiresYearIndex/expiresDay`, and a named substitute list with cost per usable unit.
- Publish the per-product quote lines with source and as-of day. `input-price-split.ts:70-95` reads details that may be absent; absent lines must read "not published", never zero.
- Publish rationing as an available/short split and an order partial-fill quote; publish the receipt's applied multiplier so it can be reconciled to the preview.
- Publish enterprise cost/revenue/margin rows before and after the shock. Today no such view exists.
- Redaction: shocks are public market state; substitute and supplier terms are farm-private and stay behind the quote detail.

## Accessibility

- Shock direction is text and icon (`+12%`), never colour alone.
- Prices always show the unit and effective quantity basis.
- The quote build-up is collapsible but keyboard reachable; `Details` opens it and Escape returns focus to the card.
- Delivery dates are written as day numbers and season names, not only relative ("soon").
- Reduced motion disables the availability-bar animation.
- At 360 px the quote build-up, rationing panel and margin rows stack as labelled lines with no horizontal overflow; steppers keep 44 px targets; axe is clean for serious/critical; the availability bar's name includes "380 of 500 units".

## Player mental model and learnability

- **Prerequisites:** the student buys inputs in the Shop and can read a quote with a unit price.
- **Likely misconception:** a shocked price is the new normal, or the shock also moves sale prices. The drawer shows start, magnitude and expected end; the UI never implies output-commodity shocks.
- **First success:** read a shocked quote line by line, compare a substitute, and place one order with the multiplier on the receipt.
- **Teaching order:** read the shock badge, open the quote build-up, compare a substitute, order, then read the margin card.
- **Safe practice:** the drawer is read-only and the order preview shows effective price and partial fill before cash moves.

## Usability risks

- **Ordering without seeing the shock line** - prevention: the multiplier is on the card and repeated in the preview; recovery: the receipt keeps the price actually paid.
- **Assuming a partial fill is a full order** - prevention: the preview says `380 can ship today, 120 later`; recovery: the order card shows shipped versus back-ordered and the credit rule.
- **Losing the quote's reasoning** - prevention: each line names its source and as-of day; recovery: the drawer reopens from the receipt.
- **A sold-out product shown as orderable at $0.00** - prevention: out-of-stock rows print `Sold out until day 214` and are disabled with that reason, never a zero price; recovery: substitutes and notify-me.
- **A back-order read as a full delivery** - prevention: the preview and receipt both split shipped/back-ordered; recovery: cancel the remainder.

## Emotional experience and pacing

- **Before:** a squeeze - diesel is up and the plan is in question.
- **During:** analytic and a little tense while comparing cost per acre.
- **After:** control - the player absorbed it or re-planned with a reason.
- **Peak and ending:** the margin card showing which enterprise still pays is the peak; the shock expiring in history is the ending.

## Juice and feedback moments

- **Shock badge appears** (level 1): chip shows multiplier and category; reduced motion: same; sound: none.
- **Quote drawer opens** (level 1): lines build in order with source badges; reduced motion: all lines at once; sound: none.
- **Order receipt** (level 2): applied multiplier and supplier post to the receipt; reduced motion: static receipt; sound: none.

## Open questions

- Does a red margin pill make students pause an enterprise, or do they ignore it until cash is short?
- Is "wait it out" ever the right choice, and does the UI say so honestly?
- Do students read substitute prices as cost per usable unit or as sticker price?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every shocked input shows multiplier, category and an expected end.
- [ ] The quote drawer explains the final price line by line with source and as-of day.
- [ ] Rationing, substitutes and partial fill are shown before the order.
- [ ] The margin card shows how the shock changes enterprise profitability.
- [ ] The same seed produces the same shocks and quotes.
- [ ] No raw tool name, JSON or shock id appears; the shock reads as a category and percent.
- [ ] The order dialog repeats effective price and shock line next to quantity, and the receipt's multiplier matches the preview.
- [ ] Quantity is bounded by availability and unit-labelled, and a partial fill is split in preview and receipt.
- [ ] An out-of-stock product is disabled with a stated reason and a notify action, never $0.00.
- [ ] At 360 px the drawer and dialog have no horizontal overflow and axe is clean for serious/critical.

## Core dependencies (out of scope)

- Seeded shock rolls, catalog shock definitions, duration and multipliers.
- Whether the shock catalog includes output-commodity shocks; if input-only, the UI must not imply sale prices can spike from the same system.
- The supplier price-shock draw on the live quote path, input stock caps and enterprise economics models that turn input costs into margins.
