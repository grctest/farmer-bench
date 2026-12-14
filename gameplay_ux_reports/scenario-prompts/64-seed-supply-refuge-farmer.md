# Seed supply and refuge stewardship - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/64-seed-supply-refuge-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Crop desk shows a seed-lot shelf and seed rates, the Market desk lists input prices, and the engine ships ordering with deposits, stock caps, refuge gating, saved-seed licensing and relicense, but there is no Supply desk, order basket, refuge tracker, stewardship card, shock board or supply-season comparison.

## What the prompt asks for

- **Know the supply:** stock on hand, incoming orders, quotes, supplier tiers, ETAs, shocks and shortages.
- **Order early:** place seed orders with deposits, within stock caps, and cancel cleanly when plans change.
- **Meet refuge rules:** acreage evidence at order time and at planting, with shortfall codes that say what to do.
- **Survive shocks:** price spikes, strikes and rationing handled with alternates and retries, never duplicate orders.
- **Keep stewardship:** saved seed, trait licenses, germination tests and relicense actions in one place.
- **See the cost of supply:** early versus late, short versus full, cancelled versus compliant, through the season to NAV.
- Screens: Supply desk with Seed shelf, Market board, Order basket, Refuge tracker, Stewardship card, suggestion cards, journal and inbox lines.
- Honest limits: a rationed quantity is an estimate until the delivery is filled; the order row says so.
- Never hide the deposit, the restocking share on cancellation, or why a planting was refused.
- Accessibility: keyboard path, no colour-only shock or shortfall, units (bags, seeds/ac, acres, %, $), table mode, reduced motion and explained jargon.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Supply header: deposits, bags incoming, days to planting, shortage, refuge, stewardship | no | no | no | No inputs slice exists in `DeskViews` (`protocol.ts:929-963`); in-transit cash is published only by `get_input_market` (`market-input-read.ts:36-57`) |
| Market board per product: quote, trend, tier, stock band, shock, ETA | partial | partial | no | Input price rows (`market-desk.tsx:560-602`) from quotes and inventory; quote derivation exists (`market-input-quote.ts:66-180`); no tier, shock or ETA |
| Seed shelf with germ test, trait license, use-by | partial | partial | no | Seed lots table (`crop-desk.tsx:442-467`) via `seedLots` (`input-plan.ts:455-549`); shows product, quantity, value and expiry only |
| Order basket with fill state, deposit and cancel | no | partial | no | `order_input` (`inputs.ts:158-490`) and `cancel_input_order` (`:492-514`); no basket view |
| Refuge tracker: required, registered, planted, shortfall code | no | partial | no | `refugeOrderGate` (`input-market.ts:1250-1330`), 20% required (`:1155`), terms in `get_input_market` extras (`market-input-read.ts:36-57`); no UI reads them |
| Stewardship card: saved seed, licenses, germ tests, relicense | no | partial | no | Seed-lot options (`input-market.ts:288-301`) and `relicense_seed` (`inputs.ts:516-608`); no card |
| Shock, strike and rationing badges with alternates | partial | partial | no | Market events board (`market-depth.tsx:762-806`); supply-shock engine; no per-input strike badge or alternate |
| Planting refusal reason and seed consumption | partial | partial | no | Plant action (`action-catalog.ts:44-52`); seed gate and consumption (`input-market.ts:1418-1546`); seed shortage alert (`:1560-1590`) |
| Season supply comparison | no | no | no | Generic recap only (`season-recap.tsx:50`) |
| Units, tabular figures, table mode | partial | partial | no | Crop and market tables use tabular figures (`crop-desk.tsx:442-467`; `market-desk.tsx:639-665`) |

Legend: yes = the requirement is fully available in that surface; partial = a named piece is available but the core of the requirement is missing; no = nothing in that surface supports it.

## Gaps

- There is no Supply desk. `DeskViews` has no inputs slice (`protocol.ts:929-963`), so the seed economy is scattered across Crop, Market, Storage and generic action dialogs.
- No supply header: cash committed to deposits, bags incoming and days to planting are never shown together. `inputOrdersInTransitCents` and `scheduledInputOrders` exist (`input-market.ts:1560-1585`) but no component reads them.
- The market board is a flat product-price list (`market-desk.tsx:560-602`) with no macro component, supplier tier, stock band, shock badge with remaining days or ETA.
- The seed shelf merges lots by product id (`input-plan.ts:459-489`), summing quantities and keeping only the earliest expiry, so variety, lot identity, germ test date and trait license cannot be shown.
- No order basket: pending orders with ordered versus delivered, deposit and cancel are invisible until an order arrives or a record is opened.
- No refuge tracker, so the 20% requirement and the `REFUGE_REQUIRED` / `REFUGE_SHORTFALL` codes only appear as a raw order rejection.
- No stewardship card: saved seed, trait license state, germ tests and the relicense quote are buried in order-form options.
- No shock board with remaining days and an alternate path; a supplier strike is a generic market event.
- Deposits are never surfaced in the cash plan, so the 10% seed deposit (`input-market.ts:311-325`) is a surprise.
- No partial-fill labelling on an order row even though the engine fills partially.
- Glossary has no entries for refuge, stewardship, germ test, rationing or trait license.

## Proposed UX

- **Supply desk** as a new office tab (or a Seed sub-tab of Market): a header strip with deposits committed, bags incoming, days to planting, a shortage badge, a refuge chip and a stewardship chip, each chip opening its panel.
- **Seed shelf**: one row per seed lot with product, variety, quantity and unit, germ test date, trait license state and a use-by note; saved-seed rows are visually distinct and link to Relicense.
- **Market board**: one row per product - today's quote with its base, macro, tier and shock components on hover or expand, a trend arrow with a word, supplier tier, stock band, a shock badge with days remaining and an ETA when rationed.
- **Order basket**: pending orders with fill state (ordered, partial, delivered), deposit, delivery day and Cancel; cancelling opens a refund preview with the restocking share; a duplicate order is merged visibly rather than doubled.
- **Order dialog**: product, quantity with tier steps, supplier, variety, refuge acres, unit price with components, deposit, delivery date, stock cap remaining, refuge requirement and total; the confirm restates the deposit.
- **Refuge tracker**: required share, registered acres, planted acres, shortfall and a code with one line of advice; Register opens a form that persists the evidence.
- **Stewardship card**: saved seed flagged, licensed traits, germ tests and the relicense action with its engine quote.
- **Suggestion cards**: supplier strike with the ETA change and alternate; refuge shortfall with acres needed; cap reached with a plant-first option.
- **Primary flow:** map -> office -> Supply -> market row -> order basket -> set quantity and refuge -> preview -> confirm -> delivery day -> inventory updates -> plant -> refuge checked again -> shortfall or success in the journal.
- Empty state: "No seed in the shed. Open the market board to order before planting." with the market verb inline.

## Data and server needs

- A typed `inputs` or `supply` slice in `DeskViews` (`protocol.ts:929-963`) fed from `inputMarketObservation` (`input-market.ts:1560-1585`) and the `get_input_market` quote payload (`market-input-quote.ts:66-180`).
- Per-product quote components (base, macro adjustment, supplier tier, shock multiplier, rationing), stock band, ETA, cap remaining and remaining shock days instead of a bare price.
- Seed lots with lot identity, variety, germ test date, trait license state and expiry - the current merge by product id (`input-plan.ts:459-489`) must not lose them.
- Pending orders with ordered versus delivered, deposit cents, delivery day, cancel eligibility and restocking share.
- Refuge state (required pct, registered acres, planted acres, shortfall) from `refugeOrderGate` (`input-market.ts:1250-1330`) and the persisted refuge evidence.
- Stewardship state per lot with the relicense quote from `relicenseSeedLot` (`input-market.ts:528-537`).
- Season comparison aggregates (early versus late, short versus full, cancelled versus compliant) as engine scoring, not UI arithmetic.
- Keep the order preview honest: a rationed quantity is labelled an estimate until the delivery fills.

## Accessibility

- Keyboard path: office dialog -> Supply -> market row -> order basket -> dialog -> review -> confirm; focus is trapped and restored (`office-dialog.tsx:305`).
- No colour-only shock or shortfall: each badge has a word and an icon; the refuge chip carries its number.
- Units everywhere: bags, seeds/ac, acres, %, $ with tabular figures.
- The market board has a table mode; the refuge tracker has a text summary.
- Reduced motion stops the price-tick animation; the arrow and number remain. Sound is opt-in.
- 8th-grade copy with first-use explanations for refuge, stewardship, germ test, rationing and trait license.

## Player mental model and learnability

- **Prerequisites:** seed costs money, arrives later, can run out, and some seed has legal conditions.
- **Likely misconception:** ordering once is enough. The desk must show incoming versus on hand, and the refuge gate must explain that evidence is required at order and at planting.
- **First success:** an order that arrives before planting day and plants without a refusal.
- **Teaching order:** read supply -> order -> plant -> refuge -> stewardship -> shocks.
- **Safe practice:** practice mode; an order can be cancelled with its refund preview, and a planting can be previewed before it binds.

## Usability risks

- **A partial fill is read as a full delivery** - prevention: the order row shows ordered versus delivered; recovery: a shortfall badge links to the planting risk.
- **A shock is assumed permanent** - prevention: the shock badge shows remaining days; recovery: the trend view shows reversion.
- **Refuge is typed once and trusted forever** - prevention: the tracker shows registered versus actually planted; recovery: the gate names the shortfall and the acres needed.
- **Trust risk: a deposit is forgotten in the cash plan** - prevention: the header shows cash committed to deposits; recovery: the order basket lists each deposit and the next cash move.

## Emotional experience and pacing

- **Before:** responsible planning - the season starts with a market and a shed.
- **During:** the alert calm of a buyer working quotes and ETAs, with a spike of tension at a strike.
- **After:** relief when the seed arrives and the field is planted; satisfaction when refuge passes without a scramble.
- **Peak and ending:** the peak is planting on time with no shortage; the ending is the season supply ledger. Remove hoarding anxiety: caps and buffer limits are shown as honest constraints.

## Juice and feedback moments

- **Seed arrives** (level 2): the shelf row fills to the delivered quantity and the incoming badge clears; reduced motion: final numbers; sound: none.
- **Refuge passes** (level 2): the tracker turns to met with the acre numbers; reduced motion: static state; sound: none.
- **Supplier shock** (level 1): the market row shows the strike badge and the ETA change with an arrow; reduced motion: static badge; sound: none.
- **Planting on time** (level 3): the stand card and the supply ledger settle together at the end of the order cycle; reduced motion: final cards; sound: none.

## Open questions

- Is refuge best taught at order time, at planting, or both with the same code?
- Should stock caps be visible from the start or discovered when reached?
- Does the deposit mechanic teach cash planning, or add friction for beginners?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] On-hand and incoming seed are shown separately before any order.
- [ ] The order preview shows unit price, deposit, delivery date and refuge requirement.
- [ ] A partial fill is shown as partial, with the planting risk it creates.
- [ ] Refuge evidence is tracked at order and at planting, with the shortfall code and advice.
- [ ] A saved-seed or unlicensed lot is refused with the relicense path and quote.
- [ ] Shock badges show remaining days and an alternate path.

## Core dependencies (out of scope)

- Supplier pricing, macro adjustment, shocks, strikes and rationing are engine models (`input-market.ts`, `supply-shocks.ts`); the UI displays their outputs.
- Stock caps, deposits and delivery timing are engine rules.
- Refuge percentage, stewardship audit and trait-license gates are engine authority.
- Seed inventory consumption at work-order binding and NAV treatment are engine truth.
- The UI cannot invent a future quote or a strike end date; if the engine does not publish them, the surface says so.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): flower stand/lot detail; workspace tabs; ~75 code sentences.
- **Still open:**
  - There is no Supply desk. `DeskViews` has no inputs slice (`protocol.ts:929-963`), so the seed economy is scattered across Crop, Market, Storage and generic action dialogs.
  - No supply header: cash committed to deposits, bags incoming and days to planting are never shown together. `inputOrdersInTransitCents` and `scheduledInputOrders` exist (`input-market.ts:1560-1585`) but no component reads them.
  - The market board is a flat product-price list (`market-desk.tsx:560-602`) with no macro component, supplier tier, stock band, shock badge with remaining days or ETA.
  - The seed shelf merges lots by product id (`input-plan.ts:459-489`), summing quantities and keeping only the earliest expiry, so variety, lot identity, germ test date and trait license cannot be shown.
  - No order basket: pending orders with ordered versus delivered, deposit and cancel are invisible until an order arrives or a record is opened.
  - No refuge tracker, so the 20% requirement and the `REFUGE_REQUIRED` / `REFUGE_SHORTFALL` codes only appear as a raw order rejection.
  - No stewardship card: saved seed, trait license state, germ tests and the relicense quote are buried in order-form options.
  - No shock board with remaining days and an alternate path; a supplier strike is a generic market event.
  - Deposits are never surfaced in the cash plan, so the 10% seed deposit (`input-market.ts:311-325`) is a surprise.
  - No partial-fill labelling on an order row even though the engine fills partially.
  - Glossary has no entries for refuge, stewardship, germ test, rationing or trait license.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
