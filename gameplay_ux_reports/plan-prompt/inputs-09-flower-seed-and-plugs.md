# Flower seed and plugs - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/inputs-09-flower-seed-and-plugs.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The dashboard has the *plumbing* for this loop but not the flower-specific shelf or identity gate. The Shop renders product cards with name, category, price/unit and on-farm stock and an `Order` button that prefills `order-input` (`src/_astro/src/components/game/shop-dialog.tsx:78-106`, `:695-696`), with a `seeds` tab filtered by category (`:257-259`) and an `inputs` category set (`:260-278`). `order_input` has quantity, a future `deliveryDay` (1-365) and quick values (`src/_astro/src/game/action-fields.ts:501-539`), and `seedLots` merges catalog products with inventory lots (`src/_astro/src/game/input-plan.ts:1040-1117`); the Florist bench shows graded flower lots with vase life and prices (`src/_astro/src/components/game/florist-bench.tsx:236-305`). Missing: no plug-tray vs seed-packet units, no population/`covers N acres`, no deposit/balance/ETA review, no three-way sunflower identity distinction, no compare cap, and the planting `seedLotId` picker prints `${productId} (${lotId})` (`src/_astro/src/game/entity-options.ts:331-339`) with no wrong-crop disabling. The glossary does define a plug (`glossary.ts:96-100`), so the vocabulary exists even where the UI does not use it.

## What the prompt asks for

- Offer distinct flower seed and plug SKUs, filterable and labelled with crop identity and unit type.
- Show seed population and planting rate in plain language, with cost per acre.
- Run a real order: deposit, lead time, delivery into a lot the player can inspect.
- Gate the plant order on a matching seed lot, and name any mismatch.
- Keep cut flowers, sunflower flowers and oilseed sunflower visibly distinct everywhere.
- Guided Farm: `Flower seed & plugs` card in the Shop; `Plan flowers` flow; lot card in inventory; planting wizard `Seed lot` step; Inbox delivery notice.
- Manual: `More tools` -> `Inputs` -> `Order seed` / `View lots`; order form with deposit and ETA; planting work-order form with lot identity.
- AI cockpit: a seed trace with SKU, crop identity, order, delivery and the lot planted.
- Quantity as whole units min 1 and supplier max with stepper and live `covers ~N acres`; label names the SKU's unit.
- Lot picker enabling only matching lots with reasons (`wrong crop`, `no quantity`) on disabled rows; compare cap `Compare (3 of 3)`.
- Flower shelf cards; comparison table; order review; in-transit list; lot card; planting lot step; expense line.
- Before-order total/deposit/balance/ETA/acres; on-order deposit and card; on-delivery one lot and balance; on-plant lot consumed once; warnings.
- In-dialog receipt for order, delivery and planting; cost per acre labelled `est.` until settled; identity repeated in review and receipt.
- Tutorials, later layers (rotation, saved seed, `Bloom planner` badge), failures, crew/automation and AI reasoning.
- Accessibility: text crop badge, spelled-out units, announced disabled reasons, keyboard tables, focus trap, reduced motion, 360 px reflow and clean axe.

## Current UX support

Legend: yes = working surface today; partial = reachable but missing the decision-critical piece; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Flower shelf with crop badge and unit | partial | partial | no | Shop cards show `name`, `category`, `price/unit`, `on farm` (`shop-dialog.tsx:78-106`); no flower badge/unit filter |
| Plug vs seed-packet unit labels | no | no | no | `unit` is a free string on the product record (`shop-dialog.tsx:243-253`); glossary defines `plug` (`glossary.ts:96-100`) but no UI translation |
| Population / `covers N acres` | no | no | no | `order_input.quantity` hint mentions seeds/tonnes/litres/bushels (`action-fields.ts:506-515`), no population or acres readout |
| Filter to `Cut flowers` | no | partial | no | Shop `seeds` tab filters category contains `seed` (`shop-dialog.tsx:257-259`); no flower sub-filter |
| Compare up to 3 SKUs | no | no | no | No compare control on product cards (`shop-dialog.tsx:99-106`) |
| Order with deposit / balance / ETA | partial | partial | no | `deliveryDay` field (1-365) and quantity (`action-fields.ts:506-524`); no deposit or balance concept in the form |
| Delivery into a unique lot | partial | partial | no | `seedLots` merges products and inventory records (`input-plan.ts:1040-1117`); no delivery notice wired (`inbox-card.tsx:36`) |
| Lot picker with identity/remaining | partial | partial | no | `seedLotId` options are `${productId} (${lotId})` (`entity-options.ts:331-339`); picker is optional on `plant_field` (`action-fields.ts:546-548`) |
| Wrong-crop lot disabled with reason | no | no | no | No matching/disabling logic; the picker lists all seed lots (`entity-options.ts:333-339`) |
| Three sunflower identities distinct | no | no | no | Crop classification knows `sunflower` and `flower` words (`lot-quality.ts:707`, `:735`, `:791`) but no UI surfaces three identities |
| Florist lot card | yes | partial | partial | Graded lots with `lotId`, grade, unit, vase life, price (`florist-bench.tsx:236-305`); sale gate (`flower-plan.ts:28`) |
| Expense in season report | partial | partial | partial | Journal/records generic (`journal-panel.tsx`, `records-dialog.tsx`); flower price note (`flower-plan.ts:102`) |
| No ids on player surfaces | no | partial | no | Lot card prints raw `lotId` (`florist-bench.tsx:238`, `:302`) and picker labels append ids (`entity-options.ts:333-339`) |
| In-dialog receipt | partial | partial | no | Generic `ReceiptStage` (`action-dialog.tsx:1043`) |
| Delivery notice / automation | no | partial | no | `inbox-card.tsx:36` exists but no flower-delivery notice; glossary covers vase life (`glossary.ts:860-875`) |

## Gaps

- **No flower-specific shelf.** Product cards carry only name, category, price/unit and stock (`shop-dialog.tsx:78-106`); there is no crop badge, plug/seed-packet unit chip, seeds-per-unit, population or cost-per-acre line.
- **No order economics.** `order_input` has quantity and `deliveryDay` but no deposit percentage, balance due, supplier lead time or acres covered (`action-fields.ts:501-539`).
- **No compare cap or comparison table.** Nothing on the shelf implements `Compare (3 of 3)` or a population/price-per-acre table.
- **No identity gate at planting.** `seedLotId` is optional (`action-fields.ts:546-548`) and the picker lists every lot by `productId (lotId)` (`entity-options.ts:331-339`); a wrong-crop lot is neither disabled nor named as a mismatch.
- **Sunflower near-collision is unresolved.** The classifier distinguishes `sunflower` from flower words (`lot-quality.ts:707`, `:735`, `:791`) but no product or lot card names `Cut flowers`, `Sunflower flowers` and `Sunflower - oilseed` distinctly.
- **Raw ids on surfaces.** Lot card prints `lotId` (`florist-bench.tsx:238`, `:302`) and the picker appends ids (`entity-options.ts:333-339`).
- **Delivery is not a visible event.** No Inbox notice or in-transit list exists for a flower order (`inbox-card.tsx:36`).
- **AI trace lacks identity.** No SKU/lot/identity-check payload reaches the cockpit.

## Proposed UX

- **`Flower seed & plugs` shelf (reuse `Shop`):** product cards with a text crop badge (`Cut flowers`, `Sunflower flowers`, `Sunflower - oilseed`), a spelled-out unit (`Plug tray`, `Seed packet`), `Seeds per unit`, `Covers N acres`, price and `Compare`; filter chips by crop and unit replacing the generic seed tab (`shop-dialog.tsx:257-278`).
- **Comparison table:** up to three selections with a visible `Compare (3 of 3)` refusal on a fourth; columns unit, population, seeds/acre, price/acre (labelled `est.`) and the crop each SKU plants, using `<th scope>` headers (`components/ui/table.tsx`).
- **Order review (one shell, `ActionDialog`, `action-dialog.tsx:115`):** quantity as whole units with the SKU's unit named, bounds min 1 and supplier max, quick chips and a live `covers ~N acres`; a deal block with subtotal, deposit amount, balance on delivery, lead time and ETA day before `Pay deposit`. Repeat the crop-identity badge in the review.
- **Delivery / Inbox:** on the ETA, an `inbox-card.tsx:36` notice that mints one lot, pays the balance and links to the lot card; an in-transit list shows deposit paid, balance due and ETA countdown.
- **Planting lot step:** a picker that enables only matching lots by crop identity, unit and remaining quantity, with disabled rows keeping `wrong crop` / `no quantity` in text and in the accessible name (`entity-options.ts:331-339` needs a gate). Use the `EntityPicker` primitive (`game-ui.tsx:1071`).
- **Florist lot card:** keep grade, unit, vase life and price (`florist-bench.tsx:236-305`) but replace the raw `lotId` with a crop identity and unit; add the seed expense line to the season report (`records-dialog.tsx`).
- **Receipts:** order (`2 plug trays ordered - deposit $Y paid`, balance, ETA, acres), delivery (`identity confirmed`) and planting (lot consumed and acres) all via `ReceiptStage` (`action-dialog.tsx:1043`), with `Do another` paths.
- **Modes:** Guided Farm gets the shelf, comparison and lot step; Manual gets `More tools` -> `Inputs` -> `Order seed` / `View lots` with schema forms (`schema-form.tsx`) and the planting work-order form; AI cockpit gets a seed trace with SKU, identity, order, delivery and lot (`decision-trace-panel.tsx`).

## Data and server needs

- Publish flower SKUs with crop identity, unit type, seeds per unit and supplier price (`shop-dialog.tsx:236-255` has only name/category/unit/price/stock).
- Publish deposit percentage, lead time, ETA and acres-covered for an order; `deliveryDay` exists (`action-fields.ts:516-524`) but no deposit/balance.
- Publish a lot identity gate with a verdict and reason so the planting picker can disable wrong-crop lots (`entity-options.ts:331-339`).
- Publish the three sunflower identities as distinct crop ids; the classifier currently groups them (`lot-quality.ts:707`, `:791`).
- Publish a delivery notice and a unique lot id, with the lot presented by identity not id (`florist-bench.tsx:238`).
- Surface the seed expense in the season report with the lot it came from (`records-dialog.tsx`, `src/_elysia/app/src/sessions/observation.ts:2853-3047` seed desk view).
- Only RNG-seed keys are redacted (`src/_elysia/app/src/sessions/observation.ts:255-278`), so player seed lots stay visible.

## Accessibility

- Crop identity is a text badge with the full crop name, never colour alone (`shop-dialog.tsx:88-97`).
- Units are spelled out (`plug tray`, `seed packet`) and population shows seeds/unit and seeds/acre.
- The lot picker announces why a row is disabled, using the reason in its accessible name (`entity-options.ts:331-339` needs a reason field).
- Tables use `<th scope>` headers and keyboard navigation (`components/ui/table.tsx`); the order form traps and restores focus (`action-dialog.tsx:76`, `:284`).
- Reduced motion keeps the shelf static (`hooks/use-reduced-motion.ts`).
- At 360 px shelf cards, comparison table and order review reflow without overflow (table becomes labelled cards); `Compare` toggles and quantity steppers keep 44 px targets.
- Axe clean on shelf, review and lot picker; the focus path from the Inbox notice to the lot card returns correctly (`inbox-card.tsx:36`).

## Player mental model and learnability

- **Prerequisites:** the student knows flowers are planted, cooled and sold, and that seed arrives in lots (`glossary.ts:860-875`).
- **Likely misconception:** all sunflowers are the same crop. The shelf and lot cards must keep `Cut flowers`, `Sunflower flowers` and `Sunflower - oilseed` distinct in text (`lot-quality.ts:707`, `:791`).
- **First success:** filter the shelf to cut flowers, order two plug trays and take delivery of one lot with `identity confirmed`.
- **Teaching order:** read the crop badge, compare a plug tray with a seed packet, order with a deposit, take delivery, match the lot at planting.
- **Safe practice:** the comparison table and order review show price, population and acres before the deposit is paid.

## Usability risks

- **Planting a look-alike lot** - prevention: wizard enables only matching lots and greys others with `wrong crop` (`entity-options.ts:331-339` needs a gate); recovery: mismatch dialog shows both identities side by side.
- **Ordering more than the plan can plant** - prevention: review shows acres covered against planned acreage; recovery: the warning names the gap and the order can change before paying.
- **Losing track of a deposit** - prevention: in-transit list shows deposit paid, balance due and ETA (`action-fields.ts:516-524`); recovery: delivery notice links to order and lot.
- **Lot price read as acre cost** - prevention: card shows price per unit beside `Covers N acres` and an `est.` per-acre figure (`shop-dialog.tsx:91-96`); recovery: comparison recomputes from the actual lot quantity.
- **Greyed lot with invisible reason** - prevention: disabled rows say `wrong crop` or `no quantity` in text; recovery: mismatch view shows both identities and links to the right shelf filter.
- **Delivery notice easy to miss** - prevention: Inbox notice pinned until taken (`inbox-card.tsx:36`); recovery: order card offers `Take delivery` when ETA passes.

## Emotional experience and pacing

- **Before:** the candy-store feeling of the flower shelf.
- **During:** careful ordering - units, population, deposit, ETA.
- **After:** anticipation until delivery, then the small ritual of matching the lot at planting.
- **Peak and ending:** delivery day is the peak; the bloom at harvest closing the loop with the cooler is the ending (`florist-bench.tsx:236-305`).
- **Feeling to remove:** the dread of planting a whole field of the wrong sunflower.

## Juice and feedback moments

- **Order placed** (level 2): the order card appears and the Inbox gets an ETA; reduced motion: instant card; sound: none.
- **Delivery arrives** (level 3): the lot card is minted once with `identity confirmed`; reduced motion: instant lot card; sound: none.
- **Wrong-crop lot disabled** (level 1): the row greys with reason text; reduced motion: same; sound: none.

## Open questions

- Is a plug tray intuitively "one unit" to a student, or should the card always translate to acres (`glossary.ts:96-100`)?
- Should the three sunflower identities be renamed to remove the near-collision (`lot-quality.ts:707`, `:791`)?
- What should happen to a deposit when the planting window closes before delivery (`action-fields.ts:516-524`)?

## Acceptance criteria

- [ ] A student can tell the three sunflower-ish SKUs apart and explain which field each plants.
- [ ] A wrong-crop lot cannot be planted, with a reason shown (`entity-options.ts:331-339` needs a gate).
- [ ] The order shows deposit, balance, lead time and acres covered before the player pays.
- [ ] Delivery creates exactly one lot with a crop identity.
- [ ] The seed expense appears once in the season report.
- [ ] Rejections are specific and non-destructive.
- [ ] No raw SKU id, tool name or JSON appears where a crop identity and unit label will do (`florist-bench.tsx:238`).
- [ ] Quantity is a bounded whole number with the SKU's unit named, and the review shows deposit, balance, ETA and acres covered before `Pay deposit`.
- [ ] Ordering, delivery and planting each end in a receipt, and the per-acre figure is labelled `est.` until the lot settles (`action-dialog.tsx:1043`).
- [ ] Disabled lot rows keep their reason in text and in the accessible name; at 360 px the comparison table reflows without overflow.
- [ ] A test names "a sunflower-oilseed lot cannot be planted as sunflower flowers".

## Core dependencies (out of scope)

- Flower SKUs, populations, supplier prices, deposit percentage, lead times and seed expense are engine and catalog data.
- Lot identity and the planting gate are engine rules; the UI can only show the verdict it gets (`entity-options.ts:331-339`).
- Saved-seed and relicensing rules for flowers are engine rules where they exist (`src/_elysia/app/src/sessions/observation.ts:2853-3047`).
- Whether plugs exist as a distinct sellable unit is a catalog decision (`shop-dialog.tsx:236-255`).
