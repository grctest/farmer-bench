# Flower seed and plugs - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/inputs-09-flower-seed-and-plugs.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - seed and plug SKUs exist in the catalog and the engine supports variety orders, a 10% seed deposit, next-morning delivery, lot-pinned planting and transplant batches, but the dashboard shows a flat product list with no crop-identity badge, no plug-versus-packet comparison, no deposit/ETA review and no lot picker with disabled reasons.

## What the prompt asks for

- Distinct flower seed and plug SKUs, filterable and clearly labelled with crop identity and unit type.
- Seed population and planting rate in plain language, with cost per acre.
- A real order: deposit, lead time, and delivery into a lot the player can inspect.
- The plant order gated on a matching seed lot, naming any mismatch.
- Cut flowers, sunflower flowers and oilseed sunflower kept visibly distinct everywhere.
- Guided Farm: a `Flower seed & plugs` Shop card, a `Plan flowers` flow, a lot card, a planting-wizard `Seed lot` step and an Inbox delivery notice.
- Manual: `More tools` -> `Inputs` -> `Order seed` / `View lots`, an order form with deposit and ETA, and a planting form with lot identity.
- AI cockpit: a seed trace with SKU, crop identity, order, delivery and the lot the model planted.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Distinct flower seed and plug SKUs, filterable | partial | partial | no | `seed-cut_flowers`, `seed-sunflower_flowers`, `plug-cut_flowers`, `plug-sunflower_flowers` exist (`catalog/data/products/seed.json:246-306`); the Shop seeds tab is a flat name/category/id list with a text search (`shop-dialog.tsx:64-73, 149-190`) |
| Crop identity and unit type on each SKU | no | no | no | Product rows show only category and id (`shop-dialog.tsx:164-168`); no badge for `Cut flowers`, `Sunflower flowers` or `Sunflower - oilseed` |
| Population and planting rate in plain language | partial | partial | no | Crop desk has a population gauge per crop (`crop-desk.tsx:274, 434-505`); crop seed rates are projected (`observation.ts:1150-1167`); engine band exists (`registry-work-order-planting.ts:1039-1048`) |
| Cost per acre | no | no | no | No surface multiplies price by population or acres; the population gauge has no cost line (`crop-desk.tsx:469-505`) |
| Order with deposit, lead time and ETA | partial | partial | no | `order_input` accepts quantity, variety, saved seed and delivery day (`registry/inputs.ts:158-400`); seed deposit is 10% (`input-market.ts:306-320, 1008-1010`); the Shop `Order` sends only `productId` (`shop-dialog.tsx:170-179`) |
| Delivery into an inspectable lot | partial | partial | no | Inbox entries are generic tool text (`journal-panel.tsx:281-343`); the storage desk has a lot passport (`storage-desk.tsx:82-130, 364-365`); no input-order tracking view |
| Plant gated on a matching seed lot | partial | partial | no | Engine resolves and pins the lot (`registry-work-order-planting.ts:263-270, 392-425, 505`); the planting form is a generic target select plus schema inputs (`action-dialog.tsx:152-211`) |
| Lot picker with `wrong crop` / `no quantity` reasons | no | no | no | No lot picker component; disabled reasons are absent |
| Three flower identities distinct everywhere | no | no | no | Engine keeps them separate (`schemas.ts:50-71`; `yield.ts:202-288`), but the UI prints raw ids; the flower enterprise appears only in finance (`finance-desk.tsx:728-771`) |
| AI seed trace | no | no | no | AI screen is a raw log plus a decision timeline (`AIScreen.tsx:806-820, 971-973`) |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- Identity is invisible: the catalog deliberately separates seed from plugs (`catalog/data/products/seed.json:278-306`), yet the Shop shows `seed` as the category and the raw product id, with no crop name, no unit (`seeds`, `cell`) and no tray-to-plants explanation.
- No flower shelf and no `Plan flowers` flow: the seeds tab is one alphabetical list (`shop-dialog.tsx:64-73`), and no component groups flower products or asks for acreage first.
- No comparison: there is no table of unit, population, seeds per acre, price per acre or which crop each SKU plants, even though the catalog carries the prices and the crop files carry the rates (`cut_flowers.json:33`).
- No order review: the Shop button sends only the product id (`shop-dialog.tsx:170-179`), so quantity, deposit, balance, ETA and acres covered are never shown before payment, although the engine computes a deposit (`input-market.ts:1008-1010`).
- No in-transit list and no order card: `cancel_input_order` exists (`registry/inputs.ts:492`) but nothing in the dashboard lists a pending order, its deposit or its ETA.
- No delivery notice: the Inbox renders generic `tool + code + text` (`journal-panel.tsx:281-343`), so a delivery does not read as a lot being minted.
- No lot picker: planting takes a field target and free inputs (`action-dialog.tsx:152-211`); `seedLotId` is only reachable through the Expert JSON editor, and a wrong-crop lot is refused by the engine rather than prevented in the UI (`registry-work-order-planting.ts:392-425`).
- The population warning `population_out_of_band:...` (`registry-work-order-planting.ts:1048`) has no plain-language translation (`language.ts:3-38`).
- The three sunflower-ish identities collide in text: `sunflower`, `sunflower_flowers` and `cut_flowers` are printed as ids (`yield.ts:202-288`), and only the finance desk groups the flower enterprise by crop (`finance-desk.tsx:761-770`).
- The flower enterprise (revenue, cost, margin, bunch cap) is buried in the Money desk instead of the flower flow (`finance-desk.tsx:728-771`).

## Proposed UX

- **Flower shelf** (Shop > Seeds > Flowers): crop chips `Cut flowers`, `Sunflower flowers`, `Sunflower - oilseed`, then cards: `Annual cut flower seed mix · Seed packet · $0.08/seed · 45,000 seeds/ac · covers 0.9 ac · Compare`, `Annual cut flower plugs · Plug tray (50 cells) · $22.50/tray · covers 0.1 ac · Compare`.
- **Comparison sheet**: up to three columns with `Unit`, `Seeds or cells per unit`, `Seeds per acre`, `Price per acre`, `Crop it plants`, and a `Plugs establish faster; seed is cheaper per acre` note that is clearly an estimate.
- **Order review**: `2 plug trays · $45.00 subtotal · deposit $4.50 · balance $40.50 on delivery · lead 6 days · ETA Day 24 · covers 0.2 ac`.
- **In-transit list** on the Shop and the flower card: `Order id · crop badge · units · ETA · deposit paid · balance due`, with `Cancel` showing the refund/forfeit rule before confirming.
- **Delivery notice** in the Inbox: `Flower plugs delivered - LOT-42 minted` linking to the lot passport, with the crop identity and quantity.
- **Lot card** (storage desk and planting step): `LOT-42 · Cut flowers · plug tray · 100 cells · from plug-cut_flowers · $45.00`.
- **Planting wizard `Seed lot` step**: only matching lots enabled; disabled rows carry `Wrong crop (sunflower - oilseed)` or `No quantity left`; the review repeats the lot's crop.
- **Identity language everywhere**: a text badge with the full crop name, never colour alone; `Sunflower - oilseed` is never shortened to `Sunflower` beside the ornamental crop.
- **Flower plan card**: acres planned, acres covered by orders and lots, bunches expected against the demand cap, reusing the enterprise numbers from the finance desk (`finance-desk.tsx:728-771`).
- **Primary flow**: open the flower card -> filter to cut flowers -> compare a packet with a plug tray -> order two trays -> read deposit and ETA -> take delivery -> match the lot in the planting wizard -> harvest and read the season expense.
- **AI cockpit**: a seed trace row per order and planting (`Day | SKU | Crop | Order | Lot | Field`), with the identity check result, no celebration.

## Data and server needs

- Project seed inventory as typed lots with lot id, product id, crop id, unit, quantity, value and origin SKU; the frontend currently guesses lots from products and records (`input-plan.ts:455-549`).
- Add product-level unit, seeds-per-unit and price-per-unit to the products projection (`observation.ts:1168-1175` already sends id, name and category).
- Project pending input orders with id, product, quantity, deposit paid, balance due, ETA day and cancellable state; `cancel_input_order` already exists (`registry/inputs.ts:492`).
- Project the population band per crop (`registry-work-order-planting.ts:1039-1048`) so the comparison can show a band rather than a single number.
- Translate `population_out_of_band`, seed-chain and lot-mismatch codes into player sentences (`language.ts:3-38`).
- Carry lot identity and origin SKU from delivery into the storage lot view (`storage-desk.tsx:82-130`) and the planting result.
- Expose the flower enterprise by crop in the flower flow, not only under Money (`finance-desk.tsx:728-771`).

## Accessibility

- Crop identity is a text badge with the full crop name; the three sunflower-ish crops are never distinguished by colour or icon alone.
- Units are spelled out (`plug tray`, `seed packet`, `cell`) and population shows both `seeds per unit` and `seeds per acre`.
- The lot picker announces why a row is disabled through `aria-describedby`, not a hover-only tooltip.
- Tables are keyboard-navigable with captions and row scopes; the order form traps and restores focus.
- Reduced motion keeps the shelf static; the delivery notice is a text change, not a flash.

## Player mental model and learnability

- **Prerequisites:** the student knows flowers are planted, later cooled and sold, and that seed arrives in lots.
- **Likely misconception:** all sunflowers are the same crop. The shelf and lot cards must keep `Cut flowers`, `Sunflower flowers` and `Sunflower - oilseed` distinct in text everywhere.
- **First success:** filter the shelf to cut flowers, order two plug trays, and take delivery of one lot marked `identity confirmed`.
- **Teaching order:** read the crop badge -> compare a plug tray with a seed packet -> order with a deposit -> take delivery -> match the lot at planting.
- **Safe practice:** the comparison table and the order review show price, population and acres before the deposit is paid.

## Usability risks

- **Planting a look-alike lot** - prevention: the wizard enables only matching lots and greys others with `wrong crop`; recovery: the mismatch dialog shows both identities side by side (`registry-work-order-planting.ts:392-425`).
- **Ordering more than the plan can plant** - prevention: the review shows acres covered against planned acreage; recovery: the warning names the gap and the order can still be changed before paying.
- **Losing track of a deposit** - prevention: the in-transit list shows deposit paid, balance due and ETA; recovery: the delivery notice links the order to the minted lot (`input-market.ts:306-320`).
- **Trust risk: price per acre looks exact** - prevention: it is labelled an estimate from the catalog price and reference rate, with the rate shown; recovery: the actual seed expense appears in the journal and the season report (`registry-work-order-planting.ts:539-557`).

## Emotional experience and pacing

- **Before:** the candy-store feeling of the flower shelf, with plugs and packets side by side.
- **During:** careful ordering - units, population, deposit, ETA.
- **After:** anticipation until the delivery notice, then the small ritual of matching the lot at planting.
- **Peak and ending:** delivery day is the peak; the bloom reaching the cooler and the season expense is the ending. Remove the feeling of buying an anonymous bag.

## Juice and feedback moments

- **Order placed** (level 2): the order card appears and the Inbox gets an ETA line; reduced motion: instant card; sound: none.
- **Delivery arrives** (level 3, milestone): the lot card is minted once with `identity confirmed`; reduced motion: instant lot card; sound: none.
- **Wrong-crop lot disabled** (level 1): the row greys with the reason text; reduced motion: same; sound: none.

## Open questions

- Is a plug tray intuitively "one unit" to a student, or should the card always translate it to acres?
- Should the three sunflower identities be renamed to remove the near-collision entirely?
- What should happen to a deposit when the planting window closes before delivery?
- Does the flower plan card belong in the Shop, the Crops desk or the finance flower panel?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can tell the three sunflower-ish SKUs apart and explain which field each plants.
- [ ] A wrong-crop lot cannot be planted, with a reason shown.
- [ ] The order shows deposit, balance, lead time and acres covered before the player pays.
- [ ] Delivery creates exactly one lot with a crop identity.
- [ ] The seed expense appears once in the season report.
- [ ] Rejections are specific and non-destructive.

## Core dependencies (out of scope)

- The flower SKUs, populations, supplier prices, deposit percentage, lead times and seed expense are engine and catalog data (`catalog/data/products/seed.json:246-306`; `input-market.ts:306-320`).
- Lot identity and the planting gate are engine rules; the UI can only show the verdict it gets (`registry-work-order-planting.ts:392-425`).
- Saved-seed and relicensing rules for flowers are engine rules where they exist.
- Whether plugs behave as a distinct unit for yield and establishment is a catalog and engine decision.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-07-inputs-water-and-sensors.md`):
  - variety chooser
- **Still open** (this report's own Gaps):
  - Identity is invisible: the catalog deliberately separates seed from plugs (`catalog/data/products/seed.json:278-306`), yet the Shop shows `seed` as the category and the raw product id, with no crop name, no unit (`seeds`, `cell`) and no tray-to-plants explanation. - still open
  - No flower shelf and no `Plan flowers` flow: the seeds tab is one alphabetical list (`shop-dialog.tsx:64-73`), and no component groups flower products or asks for acreage first. - still open
  - No comparison: there is no table of unit, population, seeds per acre, price per acre or which crop each SKU plants, even though the catalog carries the prices and the crop files carry the rates (`cut_flowers.json:33`). - still open
  - No order review: the Shop button sends only the product id (`shop-dialog.tsx:170-179`), so quantity, deposit, balance, ETA and acres covered are never shown before payment, although the engine computes a deposit (`input-market.ts:1008-1010`). - still open
  - No in-transit list and no order card: `cancel_input_order` exists (`registry/inputs.ts:492`) but nothing in the dashboard lists a pending order, its deposit or its ETA. - still open
  - No delivery notice: the Inbox renders generic `tool + code + text` (`journal-panel.tsx:281-343`), so a delivery does not read as a lot being minted. - still open
  - No lot picker: planting takes a field target and free inputs (`action-dialog.tsx:152-211`); `seedLotId` is only reachable through the Expert JSON editor, and a wrong-crop lot is refused by the engine rather than prevented in the UI (`registry-work-order-planting.ts:392-425`). - still open
  - The population warning `population_out_of_band:...` (`registry-work-order-planting.ts:1048`) has no plain-language translation (`language.ts:3-38`). - still open
  - The three sunflower-ish identities collide in text: `sunflower`, `sunflower_flowers` and `cut_flowers` are printed as ids (`yield.ts:202-288`), and only the finance desk groups the flower enterprise by crop (`finance-desk.tsx:761-770`). - still open
  - The flower enterprise (revenue, cost, margin, bunch cap) is buried in the Money desk instead of the flower flow (`finance-desk.tsx:728-771`). - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
