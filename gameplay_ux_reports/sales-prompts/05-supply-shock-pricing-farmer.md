# Supply shock pricing - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/05-supply-shock-pricing-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine rolls seeded, input-only supply shocks with multipliers, rationing and substitutes, and the Manual `get_input_market` read exposes the shock-aware quote line by line, but the Shop shows products with no prices at all and there is no shock badge, quote drawer, rationing panel, margin card or shock history on the dashboard.

## What the prompt asks for

- Input-cost shocks visible where the player buys: the Shop, the quote card and the enterprise margin card.
- Teaching that a shock changes a price for a reason and for a limited time, with a start, a magnitude and an expected end.
- Rationing shown honestly: how much is available, what a substitute costs, and what the shortfall means for the plan.
- Connecting the sale side to the input side: which enterprises still make money, which should pause.
- A response: buy before the rise, wait it out, substitute, or change what you grow.
- Every quote sourced and reproducible, so two players with the same seed see the same shock.
- Shock cards with badges, a quote drawer, a rationing panel, a margin card and a shock history.
- A partial-fill preview, a receipt that keeps the price actually paid, and attributed margin changes.

## Current UX support

Legend: **yes** = the mode shows or can do it today; **partial** = reachable but generic, incomplete or buried; **no** = absent. Modes: Guided Farm (`/game`), Manual (`/play`), AI cockpit (`/ai`).

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Shop shock cards with badges and availability | no | no | no | The Shop lists name, category and id only (`shop-dialog.tsx:159`); no price or stock is shown. |
| Quote drawer built line by line | no | partial | partial | `get_input_market` returns `basePriceCents`, `unitPriceCents`, `priceMultiplier`, `shockIds`, macro fields and discounts (`tools/registry/market-input-quote.ts:84`, `markets.ts:1995`); no component renders them. |
| Rationing panel with partial fill and substitutes | no | partial | partial | The quote carries `available`, `rationingPct` and `substitutes` (`market-input-quote.ts:212`); `placeInputOrder` can return a stock-out or a reduced fulfilable quantity (`input-market.ts:739`); only tool output. |
| Enterprise margin card before/after a shock | no | no | no | The only enterprise margin on screen is the flower budget (`finance-desk.tsx:727`). |
| Shock history | no | no | no | Shock records are persisted (`farmbench/engine/supply-shocks.ts:21`) and read by `supplyShockReadContext` (`market-rhythm.ts:337`), but never projected to the dashboard. |
| Input prices visible where buying | no | partial | no | The Market desk "Input prices" card filters `context.marketPrices` - commodity closes - by input name (`market-desk.tsx:119`), so fertilizer and diesel never appear (`observation.ts:1069`). |
| Shock cause, magnitude, start and expected end | no | partial | partial | `activeShocks` in the tool output carries the records; the quote row carries only `shockIds` and `priceMultiplier`. |
| Order preview: total, shock line, ETA, cash after | partial | partial | partial | `order-input` opens the generic `ActionDialog` (`action-catalog.ts:418`) which itemizes engine details (`action-dialog.tsx:265`); the Shop header shows cash (`shop-dialog.tsx:88`); no shock line. |
| Attributed margin change | no | no | no | No enterprise economics are surfaced, so no attribution is possible. |
| Same seed, same shocks and quotes | yes | yes | yes | `advanceSupplyShocks` draws from the run seed (`supply-shocks.ts:237`). |
| Input-only shocks never imply sale-price spikes | yes | yes | yes | The catalog is input categories only (`catalog/data/supply-shocks/shocks.json`) and `supplyShockReadContext` returns `salePriceEffect: 'none'` (`market-rhythm.ts:345`). |

## Gaps

- Supply shocks are not in `TurnContext.desks`: the raw `observation.supplyShocks` is delivered (`observe.ts:251`) but nothing renders it, and `buildDesks` has no shock view (`observation.ts:605`).
- The Shop shows no price, stock or shock state (`shop-dialog.tsx:159`), so the player buys blind and cannot see rationing.
- The Market desk "Input prices" card is sourced from the commodity close table, not the input market (`market-desk.tsx:119`); it is effectively always empty.
- The rich `get_input_market` quote - base, multiplier, macro adjustment, stock, rationing, substitutes, ETA - exists only as Manual/AI tool text.
- No enterprise margin model reaches the UI except flowers (`finance-desk.tsx:727`), so neither the before/after margin card nor the attributed line can be built.
- `inputMarketObservation` (in-transit exposure, scheduled deliveries, seed-shortage alerts) is only wired into the `get_input_market` extras (`tools/registry/market-input-read.ts:43`).
- No shock history, no start/end display, no alert when a shock begins or expires.
- No partial-fill messaging in the order dialog; the player learns about a shortfall from the preview details, if at all.
- No receipt surface that keeps the multiplier after the shock expires.

## Proposed UX

- **One Shop card earns its place**: product name and unit price, a shock chip (`Diesel +12% · supply shock`), an availability line ("380 of 500 L"), a why line ("Regional fuel rationing until day 214"), and `Order` or `Notify me`. Do not add a second shock-only screen.
- **Quote drawer** behind `Details`: a line-by-line build-up - catalog base, supply-shock multiplier, market-coupling adjustment, supplier standing, bulk discount, final unit price - each with a source badge and an as-of day. Collapsed by default, keyboard reachable, and the final line is the only bold one.
- **Rationing panel** inside the drawer: "Available 380 of 500 units. 120 short. Manure covers 60 units at +$0.18/unit." Buttons: `Order partial` and `Choose substitute`.
- **Margin card** in the Money desk, with one compact strip on the farm HUD only while a shock is active: one row per enterprise - revenue estimate, input cost now, input cost before the shock, margin now, break-even yield - and a red/amber pill always paired with words.
- **Order preview**: quantity, unit price, shock line, delivery ETA, cash after the order, and an explicit partial-fill line ("You asked for 500; 380 ship today, 120 later").
- **Receipt** keeps the applied multiplier and supplier even after the shock expires, with a "shock ended day 203" note.
- **Shock history** in the Info desk (or Money) as a small table: shock id, category, multiplier, start, expected end, affected products, and what you did.
- **Empty state**: "No supply shocks right now. Input prices still move with markets."

## Data and server needs

- A bounded `desks.inputs` (or `desks.market.supplyShocks`) projection: active shocks (`shockId`, name, category, multiplier, `rationingPct`, substitutes, `startedDay`, `expiresDay`, affected product ids) and per-product quote lines (`productId`, `basePriceCents`, `shockMultiplier`, `macroAdjustmentCents`, `finalUnitPriceCents`, `available`, `onHand`, `etaDay`, `priceProvenance`, `asOfDay`).
- Those values already exist in `inputMarketQuote` (`market-input-quote.ts:84`); the work is a typed projection, not new economics.
- Project `inputMarketObservation` - in-transit cents, scheduled deliveries, seed-shortage alerts (`input-market.ts:1570`) - so the Shop can warn about a pending seed order.
- Enterprise margin before/after a shock requires an engine economics read per enterprise; only the flower budget is projected today (`finance-desk.tsx:727`). Until it exists, the margin card must say "not modelled" rather than estimate silently.
- Partial-fill details from `placeInputOrder` need to be in the preview result with shipped/back-ordered quantities and the refund or credit rule.
- Shock records already carry start and expiry (`supply-shocks.ts:21`); a history projection is a bounded read of persisted records.
- Keep `salePriceEffect: 'none'` explicit in the projection so the UI can state that these shocks never move sale prices (`market-rhythm.ts:345`).

## Accessibility

- Shock direction is text and icon ("+12%"), never colour alone.
- Prices always show the unit and the effective quantity basis; the same unit appears on the card, the drawer and the order.
- The quote build-up can be collapsed but stays keyboard reachable, and each line's source badge is text.
- Delivery dates are day numbers plus season names, not only "soon".
- Reduced motion disables the availability-bar animation; the bar always has a text twin.
- Tables have captions and scope headers; the drawer traps focus and returns it to the card.

## Player mental model and learnability

- **Prerequisites:** the student buys inputs in the Shop and can read a quote with a unit price.
- **Likely misconception:** a shocked price is the new normal, or the shock also applies to sale prices. The drawer must show start, magnitude and expected end, and the UI must not imply output-commodity shocks.
- **First success:** read a shocked quote line by line, compare a substitute, and place one order with the multiplier visible on the receipt.
- **Teaching order:** shock badge, quote build-up, substitute comparison, order, then the margin card.
- **Safe practice:** the quote drawer is read-only, and the order preview shows the effective price and any partial fill before cash moves.

## Usability risks

- **Ordering without seeing the shock line** - prevention: the multiplier is on the card and repeated in the order preview; recovery: the receipt keeps the price actually paid even if the shock expires.
- **Assuming a partial fill is a full order** - prevention: the preview says "380 ship today, 120 later"; recovery: the order card shows shipped versus back-ordered and the refund rule.
- **Losing the quote's reasoning** - prevention: each line names its source and as-of date; recovery: the drawer reopens from the receipt.
- **Reading a shock as a sale-price boost** - prevention: the drawer says "input cost only; sale prices are not affected"; recovery: the receipt and the market board show no sale-price change.

## Emotional experience and pacing

- **Before:** a squeeze - diesel is up and the plan is in question.
- **During:** analytic and a little tense while comparing cost per acre.
- **After:** control - the player either absorbed it or re-planned with a reason.
- **Peak and ending:** the margin card showing which enterprise still pays is the peak; the shock expiring in the history is the ending.

## Juice and feedback moments

- **Shock badge appears** (level 1): the chip shows the multiplier and category; reduced motion: same; sound: none.
- **Quote drawer opens** (level 1): lines build in order with source badges; reduced motion: all lines at once; sound: none.
- **Order receipt** (level 2): the applied multiplier and supplier post to the receipt; reduced motion: static receipt; sound: none.

## Open questions

- Does a red margin pill make students pause an enterprise, or do they ignore it until cash is short?
- Is "wait it out" ever the right choice, and does the UI say so honestly?
- Do students read substitute prices as cost per usable unit, or as sticker price?

## Acceptance criteria

- [ ] A student can order an input without reading JSON or a tool name.
- [ ] The order keeps its preview and confirmation before cash moves.
- [ ] The order and its shock context are visible in the journal/inbox and can be inspected.
- [ ] Every shocked input shows the multiplier, the affected category and an expected end.
- [ ] The quote drawer explains the final price line by line.
- [ ] Rationing and substitutes are shown before the order, including a partial-fill preview.
- [ ] The margin card shows how a shock changes enterprise profitability, or says it is not modelled.
- [ ] The same seed produces the same shocks and the same quotes.

## Core dependencies (out of scope)

- The seeded supply-shock rolls, catalog shock definitions, duration and multipliers (`supply-shocks.ts:237`).
- Whether the shock catalog ever includes output-commodity shocks; if it is input-only, the UI must not imply sale prices can spike from the same system.
- The supplier price-shock draw on the live quote path and the input stock caps (`input-market.ts:759`).
- Enterprise economics models that turn input costs into margins.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - Supply shocks are not in `TurnContext.desks`: the raw `observation.supplyShocks` is delivered (`observe.ts:251`) but nothing renders it, and `buildDesks` has no shock view (`observation.ts:605`).
  - The Shop shows no price, stock or shock state (`shop-dialog.tsx:159`), so the player buys blind and cannot see rationing.
  - The Market desk "Input prices" card is sourced from the commodity close table, not the input market (`market-desk.tsx:119`); it is effectively always empty.
  - The rich `get_input_market` quote - base, multiplier, macro adjustment, stock, rationing, substitutes, ETA - exists only as Manual/AI tool text.
  - No enterprise margin model reaches the UI except flowers (`finance-desk.tsx:727`), so neither the before/after margin card nor the attributed line can be built.
  - `inputMarketObservation` (in-transit exposure, scheduled deliveries, seed-shortage alerts) is only wired into the `get_input_market` extras (`tools/registry/market-input-read.ts:43`).
  - No shock history, no start/end display, no alert when a shock begins or expires.
  - No partial-fill messaging in the order dialog; the player learns about a shortfall from the preview details, if at all.
  - No receipt surface that keeps the multiplier after the shock expires.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
