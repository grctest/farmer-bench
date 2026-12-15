# Supply shock pricing - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/05-supply-shock-pricing-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - supply shocks are modelled end to end (active shocks, rationing, substitutes, multipliers and partial fills in `input-market.ts:727-1021`; active shocks projected to the Market desk in `observation.ts:5178-5219`), and the desk lists them plus the order summary repeats a shock line, but the Shop itself shows only catalog base prices with no shock badge, availability, substitute or effective price, and there is no quote drawer, margin card or shock history.

## What the prompt asks for

- Make input-cost shocks visible where the player buys: Shop, quote card and enterprise margin card.
- Teach that a shock changes a price for a reason and for a limited time, with a start, a magnitude and an expected end.
- Show rationing honestly: how much is available, what a substitute costs, and what the shortfall means for the plan.
- Connect the sale side to the input side: which enterprises still make money after the shock, and which should pause.
- Let the player respond: buy before the price rises, wait it out, substitute, or change what they grow.
- Keep every quote sourced and reproducible so two players with the same seed see the same shock.
- Surfaces: Shop cards with shock badges, Margin card, plan-queue warning, Alerts; manual quote read, order form, economics report, shock history; an AI decision card with the applied multiplier in the trace.
- Bounded quantities, a product picker with effective prices, a delivery picker, and full keyboard and 360 px support.

## Current UX support

Legend: **yes** = the mode shows or can do it today; **partial** = reachable but generic, incomplete or buried; **no** = absent. Modes: Guided Farm (`/game` desks and wizards), Manual (`/play` tool index and forms), AI cockpit (`/ai` transcript and the RunDetail decision trace).

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Shock badge where the player buys | no | no | no | The Shop lists products with category and base price only (`shop-dialog.tsx:540-579`); the shock list lives on the Market desk (`market-desk.tsx:783-824`). |
| Quote explained line by line | partial | partial | partial | `get_input_market` returns base, multiplier, index, commodity move, beta, discount, final and availability (`market-input-quote.ts:180-222`); the only rendered version is the desk list and the action summary (`action-summary.ts:171-190`). |
| Availability and rationing | partial | partial | no | The desk list prints `N% supply` (`market-desk.tsx:802-806`); the order tool returns `available`, `rationingPct`, requested and fulfilled (`input-market.ts:976-1021`); the Shop shows none. |
| Substitute comparison | no | no | no | The engine returns `substitutes` (`market-input-quote.ts:214`) and uses them in rationing (`input-market.ts:733`); no surface compares them. |
| Expected end of the shock | partial | partial | no | `ends Y day` in the desk list (`market-desk.tsx:813-815`); no Shop card and no season wording. |
| Margin card before and after | no | no | no | No enterprise margin card exists; the only `Margin` labels are copper in the Animals desk (`animals-desk.tsx:739`) and futures margin (`market-depth.tsx:1226-1325`). |
| Pause an enterprise from the margin read | no | no | no | No plan change is offered from any margin surface. |
| Order preview of total and partial fill | partial | partial | partial | The action summary shows cost, cash after and delivery (`action-summary.ts:130-190`) and the dry-run preview shows engine details (`action-dialog.tsx:467-505`); no partial split or effective unit price. |
| Receipt with multiplier and supplier | partial | partial | partial | The receipt stage renders settlement details (`action-dialog.tsx:883-979`); the order result carries `priceMultiplier`, supplier and cost (`input-market.ts:986-1021`). |
| Plan-queue warning for a shocked input | no | no | no | A repo-wide search finds shock references only in the Market desk, the action summary and one diesel note (`equipment-desk.tsx:866-874`). |
| Shock history | no | no | no | `SupplyShockRecordState` persists status and expiry (`market-rhythm.ts:337-373`), but no desk projects the history. |
| Out-of-stock handled honestly | partial | partial | partial | The tool refuses with `STOCK_OUT` and a reason (`input-market.ts:740-749`); the Shop still lists every product with an Order button (`shop-dialog.tsx:540-579`). |
| Same seed, same shocks and quotes | yes | yes | yes | Shock rolls, strikes and price draws are seeded (`input-market.ts:704-714,779-796`). |
| Empty state for no shocks | partial | partial | n/a | The shock section is simply omitted when empty (`market-desk.tsx:783`); no sentence explains that normal price movement continues. |

## Gaps

- The Shop is a catalog browser: it maps `context.products` and reads `basePriceCents` only (`shop-dialog.tsx:61-77`), so it cannot show the effective, shocked price, live stock or a substitute; ordering opens the generic form (`:559-570`).
- The only shock surface is the Market desk list, which prints the raw `shockId` in mono, the category id, severity as a percent, the multiplier and `N% supply`, and joins category ids instead of product names (`market-desk.tsx:787-817`).
- The shock line in the order dialog comes from the desk slice, not the authoritative quote (`action-summary.ts:171-190`), while the price is computed by `order_input` from shocks, macro coupling, standing and discount (`input-market.ts:751-831`); the two can disagree.
- No quote drawer: the base, multiplier, coupling, standing, bulk discount and final price returned by `get_input_market` are never rendered as a build-up with sources (`market-input-quote.ts:187-201`).
- No substitute comparison even though the engine publishes substitutes and their use in rationing (`input-market.ts:733-738`).
- No partial-fill preview: the tool splits requested and fulfilled (`input-market.ts:976-1021`), but the form shows a quantity and the summary a total.
- No enterprise margin card and no pause/replant choice; enterprise economics exist only as engine models, not as a desk.
- No plan-queue warning when a chore's cost changes.
- No shock history timeline; expired shocks are tracked in state but not shown (`market-rhythm.ts:360`).
- An out-of-stock product is only discovered on submit; the Shop card has no disabled state or notify action.
- Diesel's supply-shock and macro split is explicitly not published on the equipment desk (`equipment-desk.tsx:866-874`), so a fuel move can only be shown as a total change (`input-plan.ts:1187-1262`).
- The shock read is input-only (`market-rhythm.ts:342-350` sets `context: 'input-cost'` and `salePriceEffect: 'none'`), but nothing on the player surface says so, inviting the assumption that sale prices also spike.

## Proposed UX

- **Shop shock card.** Product name and unit, effective unit price, a shock chip (`+12% · diesel`), an availability bar (`380 of 500 units`), a one-line why and a `Buy` or `Notify me` action. No new panel: it upgrades the existing product row.
- **Quote drawer.** Opened from the card: catalog base, supply-shock multiplier, market coupling adjustment, supplier standing, bulk discount, final unit price, each with a source badge and as-of day; collapsible but keyboard reachable.
- **Rationing panel.** `Available 380 of 500. 120 short. A substitute covers 60 at +$0.18/unit.` with `Order partial` and `Choose substitute`.
- **Margin card** on the farm HUD. One row per enterprise: estimated revenue, input cost now, input cost before the shock, margin now and break-even yield; a tone pill always paired with words.
- **Order dialog.** Effective unit price, shock line, delivery ETA, cash after and the partial split in one block; a `price updated` line if the quote changed before confirmation; the receipt repeats the multiplier actually paid.
- **Plan-queue warning.** A chore priced with a shocked input shows the delta and a link to the quote.
- **Shock history.** A timeline of shock id, category, multiplier, start, expected end and affected products, in plain names.
- **Primary flow.** See the chip in the Shop → open the build-up → compare the substitute → read the margin card → order with the split visible → receipt → plan queue updates.
- **Empty state.** `No supply shocks right now. Input prices still move with markets.` instead of an omitted section.

## Data and server needs

- Feed the live input quote into the Shop instead of catalog `basePriceCents`; the data already exists in `get_input_market` (`market-input-quote.ts:180-222`).
- Project substitutes, available units, rationing and shock end into the desk; `SupplyShockView` carries multiplier, rationing, products and expiry (`protocol.ts:2776-2787`) but not substitutes or stock.
- Make the order preview use the same quote path as `order_input` (`input-market.ts:751-831`), so the previewed unit price equals the receipted one.
- Project a partial-fill split and a re-quote signal into the preview.
- Enterprise margin inputs and outputs from the engine's economics model, with the shock multiplier applied.
- A plan-cost delta hook so the plan queue can name affected chores.
- A shock history slice from persisted shock records (`market-rhythm.ts:337-373`).
- Per-product out-of-stock state in the Shop projection.

## Accessibility

- Shock direction is text and icon (`+12%`), never colour alone.
- Prices always show the unit and the effective quantity basis.
- The quote build-up can be collapsed but stays keyboard reachable.
- Delivery dates are written as day numbers and season names, not only "soon".
- Reduced motion disables availability-bar animation.
- Keyboard path: Shop card → quote drawer → substitutes → order form → Review → receipt; Enter opens the drawer, Escape closes it, focus returns to the card.
- At 360 px the quote build-up, rationing panel and margin rows stack as labelled lines without horizontal overflow, quantity steppers keep 44 px targets, and axe is clean for serious/critical; the availability bar's name includes `380 of 500 units`, not just its width.

## Player mental model and learnability

- **Prerequisites:** the student buys inputs in the Shop and can read a quote with a unit price.
- **Likely misconception:** a shocked price is the new normal, or the shock also applies to sale prices. The drawer shows the start, magnitude and expected end, and the UI states that shocks are input-cost only.
- **First success:** read a shocked quote line by line, compare a substitute, and place one order with the multiplier visible on the receipt.
- **Teaching order:** read the shock chip, open the build-up, compare a substitute, order, then read the margin card.
- **Safe practice:** the quote drawer is read-only, and the order preview shows the effective price and partial fill before cash moves.

## Usability risks

- **Ordering without seeing the shock line** - prevention: the multiplier is on the card and repeated in the order preview; recovery: the receipt keeps the price actually paid even if the shock expires.
- **Assuming a partial fill is a full order** - prevention: the preview says `380 can ship today, 120 later`; recovery: the order card shows shipped versus back-ordered and the refund rule.
- **Losing the quote's reasoning** - prevention: each line names its source and as-of date; recovery: the drawer reopens from the receipt.
- **A sold-out product shown as orderable** - prevention: out-of-stock rows print `Sold out until day 214`, are disabled with that reason and offer notify, never a zero price; recovery: the substitute list.
- **Trust risk - a back-order read as a full delivery** - prevention: the preview splits today's and later units and the receipt keeps the split with the credit rule; recovery: the order card lists shipped versus back-ordered with a cancel for the remainder.

## Emotional experience and pacing

- **Before:** a squeeze - diesel is up and the plan is in question.
- **During:** analytic and a little tense while comparing cost per acre.
- **After:** control - the player either absorbed it or re-planned with a reason.
- **Peak and ending:** the margin card showing which enterprise still pays is the peak; the shock expiring in the history is the ending.

## Juice and feedback moments

- **Shock badge appears** (level 1): the chip shows the multiplier and category; reduced motion: same; sound: none.
- **Quote drawer opens** (level 1): lines build in order with source badges; reduced motion: all lines at once; sound: none.
- **Order receipt** (level 2 in Guided Farm, level 1 in Manual, 0-1 in the cockpit): the applied multiplier and supplier post to the receipt; reduced motion: static receipt; sound: none.

## Open questions

- Does a red margin pill make students pause an enterprise, or do they ignore it until cash is short?
- Is "wait it out" ever the right choice, and does the UI say so honestly?
- Do students read substitute prices as cost per usable unit, or as sticker price?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every shocked input shows the multiplier, the affected category and an expected end.
- [ ] The quote drawer explains the final price line by line.
- [ ] Rationing and substitutes are shown before the order, including a partial-fill preview.
- [ ] The margin card shows how a shock changes enterprise profitability.
- [ ] The same seed produces the same shocks and the same quotes.
- [ ] No raw tool name, JSON or shock id appears on a Shop card or order dialog; the shock reads as a category and a percent.
- [ ] The order dialog repeats the effective unit price and shock line next to the quantity choice, and the receipt's multiplier matches the preview exactly.
- [ ] Quantity is bounded by availability and unit-labelled, and a partial fill is split in the preview as well as the receipt.
- [ ] An out-of-stock product is disabled with a stated reason and a notify action, never shown at $0.00.
- [ ] At 360 px the quote drawer and order dialog have no horizontal overflow and axe is clean for serious/critical.

## Core dependencies (out of scope)

- The seeded supply-shock rolls, catalog shock definitions, duration and multipliers (`input-market.ts:727-755`).
- Whether the shock catalog includes output-commodity shocks; it is input-only today (`market-rhythm.ts:342-350`), and the UI must not imply sale prices can spike from the same system.
- The supplier price-shock draw on the live quote path and the input stock caps (`input-market.ts:775-802`).
- Enterprise economics models that turn input costs into margins.
