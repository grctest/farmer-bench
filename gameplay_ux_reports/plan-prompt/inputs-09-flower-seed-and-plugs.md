# Flower seed and plugs - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/inputs-09-flower-seed-and-plugs.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Shop seeds shelf, the generic `order_input` form with its price/stock/total summary, seed lots with purity and licence gates on the Seed board, and a planting form that accepts a seed lot already exist; but there is no flower-specific shelf or crop filter, no unit-type labels (plug tray vs seed packet), no comparison table, no per-acre coverage readout, no deposit/lead-time staging, and the lot picker is not filtered or annotated by the crop it plants, so the three sunflower-ish identities stay indistinguishable until the engine refuses.

## What the prompt asks for

- Distinct flower seed and plug SKUs, filterable and labelled with crop identity and unit type.
- Seed population and planting rate in plain language, with the cost per acre.
- A real order: deposit, lead time, delivery into a lot the player can inspect.
- The plant order gated on a matching seed lot, with any mismatch named.
- Cut flowers, sunflower flowers and oilseed sunflower kept visibly distinct everywhere in the UI.
- Guided Farm: `Flower seed & plugs` card in the Shop, a `Plan flowers` flow, a lot card in inventory, the planting wizard's `Seed lot` step, a delivery notice in the Inbox.
- Manual: `More tools` -> `Inputs` -> `Order seed` / `View lots`, an order form with deposit and ETA, a planting work-order form with lot identity.
- AI cockpit: a seed trace with SKU, crop identity, order, delivery and the lot the model planted.
- Core loop: plan acreage -> shop by crop -> order with deposit -> take delivery -> plant the matching lot -> harvest to the cooler.
- Controls: filter by crop and unit, compare up to three SKUs, order with quantity, pay deposit, take delivery, view lot, plant, cancel an order with the refund or forfeit rule.
- Feedback: before ordering total, deposit, balance, ETA and acres covered; on delivery the lot minted once and the balance paid; warnings for a wrong-crop lot, too few acres and a delivery after the planting window.
- Failure: no seed, wrong crop, supplier maximum, cancellation terms - each specific and non-destructive.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Flower shelf with crop and unit filter | partial | partial | no | The seeds tab filters only on category containing `seed` (`shop-dialog.tsx:78-95`, rendered `:531-578`); product rows show name, category, price/unit and on-farm stock, no crop badge and no unit type |
| Compare SKUs up to three | no | no | no | No comparison surface anywhere; product rows are a flat list (`shop-dialog.tsx:531-578`) |
| Population, rate and cost per acre | no | no | no | Seed populations exist per crop in the catalog (`seed-populations.ts:163-183`) but no component divides them into acres or per-acre cost |
| Order with deposit and ETA | partial | partial | no | `order_input` with product, quantity, delivery day and refuge (`action-fields.ts:489-512`); the summary shows unit price, on-farm stock, pending and total (`action-summary.ts:75-140`); cash leaves at order (`action-fields.ts:1110-1114`); no deposit/balance split is shown |
| Delivery notice and lot to inspect | partial | partial | no | Scheduled input orders are projected (`observe.ts:329`); lots appear in inventory records and on the Seed board (`seed-production-card.tsx:36-160`); no seed-delivery Inbox notice exists |
| Lot card with crop identity and unit | partial | partial | no | Seed lots list `productId (lotId)` as picker labels (`entity-options.ts:329-337`); `SeedLotView` carries product, quantity, unit, value, variety and gates (`protocol.ts:4025-4075`), no crop-identity badge |
| Plant gated on a matching lot, mismatch named | partial | partial | no | `seedLotId` is an optional field with the hint "Optional seed lot to draw from instead of fresh dealer seed" (`action-fields.ts:528-547`); options are every seed lot, unfiltered and unannotated by crop (`entity-options.ts:329-337`) |
| Three sunflower-ish identities distinct | no | no | no | The catalog separates `sunflower`, `sunflower_flowers` and `cut_flowers` (`schemas.ts:44-70`); no component renders these as badges or names - a text search finds no flower identity in the UI outside lot quality |
| Delivery/order receipt | partial | partial | no | The generic action receipt renders settlement details (`action-dialog.tsx:883-1005`); there is no seed-specific deposit/balance/ETA receipt |
| AI seed trace | no | no | partial | `plant_` maps to crops (`decision-trace.ts:77`) but the trace records tool names and error codes only (`decision-trace.ts:120-150`) |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The flower shelf is the generic seeds list: no crop filter, no unit type, no `Compare`, and no `Covers N acres` (`shop-dialog.tsx:78-95`, `:531-578`).
- The three sunflower identities are a catalog fact with no UI voice: `sunflower` (oilseed), `sunflower_flowers` and `cut_flowers` are separate crop ids (`schemas.ts:44-70`) but the picker label is the raw `productId (lotId)` (`entity-options.ts:329-337`).
- The lot picker is not crop-aware: every seed lot is offered for every crop, with no disabled rows and no reason text, so a wrong-crop choice is only caught by the engine after submission (`action-fields.ts:528-547`).
- No comparison table, so plug trays and seed packets cannot be weighed by population or cost per acre.
- No deposit/balance/lead-time staging: the order form charges the whole cost and the receipt is generic (`action-summary.ts:75-140`).
- No seed-delivery Inbox notice linking the order to the minted lot.
- The seed expense line in the season report is not attributed to the lot it came from.
- Quantity is a plain integer with quick values 1/10/25/50/100 (`action-fields.ts:494-502`), named generically `Quantity` rather than the SKU's unit (`plug trays`, `seed packets`).
- No AI seed trace detail beyond the tool name.

## Proposed UX

- **Flower seed & plugs card (Shop > Seeds, filtered to flowers):** rows with a crop badge (`Cut flowers`, `Sunflower flowers`, `Sunflower - oilseed`), a unit chip (`Seed packet`, `Plug tray`), price per unit, `Seeds per unit`, `Covers N ac (est.)` and a `Compare` toggle capped at three with a visible `Compare (3 of 3)` message.
- **Comparison table:** unit, population, seeds per acre, price per acre (`est.` until the supplier invoice settles), and the crop each SKU plants; the table stays a real table with headers and reflows to labelled cards at 360 px.
- **Order review:** quantity stepper bounded to supplier maximum with the unit named from the SKU (`plug trays`), subtotal, deposit percentage and amount, balance on delivery, lead time and ETA day; `Pay deposit` stays disabled until the review is complete.
- **Order receipt and in-transit list:** `2 plug trays ordered - deposit $Y paid`, balance due, ETA, acres covered; the row links to the Inbox notice and, after delivery, to the lot.
- **Lot card:** lot id, crop identity badge, unit, quantity, origin SKU and price; the seed board's existing gates (`seed-production-card.tsx:66-160`) stay as the purity/licence layer.
- **Planting form seed-lot step:** only lots for the chosen crop are enabled; others stay listed, greyed, with `wrong crop` or `no quantity` in text and in the accessible name; the default skips them.
- **Mismatch recovery:** a side-by-side `You picked Sunflower - oilseed; this field is planted to Sunflower flowers` with a link to the shelf filtered to the right crop.
- **Primary flow:** plan flower acres from the field card -> filter the shelf to cut flowers -> compare a tray with a packet -> order with deposit -> take delivery -> plant the matching lot -> read the receipt.
- **AI cockpit:** a seed group listing the SKU, crop identity, order and delivery ids, and the lot the model planted, with the identity check it passed or failed.

## Data and server needs

- Extend `SeedLotView` (`protocol.ts:4025-4075`) with the crop identity and a planting-gate verdict so the picker can disable rows with a reason instead of the engine refusing late.
- The seed shelf needs per-SKU population and unit type; populations exist (`seed-populations.ts:163-183`) but the product projection does not carry them to the shop (`shop-dialog.tsx:60-78` reads only id, name, category, unit, price and stock).
- Order staging needs deposit, balance and lead time fields on the order result; today the handler settles the full cost (`action-fields.ts:1110-1114`).
- A delivery notice needs the scheduled-order projection (`observe.ts:329`) surfaced as an Inbox item with the lot id.
- The season report needs the seed expense attributed to its lot, from the ledger posting the order already creates.
- A `flower` identity label helper (the three crop ids) belongs in `language.ts` or `species-label.ts` so every surface uses the same words (`schemas.ts:44-70`).

## Accessibility

- Crop identity is a text badge with the full crop name, never colour alone; the badge is present in the shelf, the review, the lot card and the picker.
- Units are spelled out (`plug tray`, `seed packet`) and population shows `seeds per unit` and `seeds per acre`.
- Disabled lot rows announce their reason in the accessible name, not only visually.
- The comparison table has a caption, column headers and keyboard navigation; at 360 px it becomes labelled cards with no horizontal overflow.
- Every `Compare` toggle and quantity stepper keeps a 44 px target.
- The order form traps focus and restores it to the originating product row on close; Escape closes with a discard guard when a quantity is entered.
- Axe reports no serious/critical violations on the shelf, the review and the lot picker.

## Player mental model and learnability

- **Prerequisites:** the student knows flowers are planted, cooled and sold, and that seed arrives in lots.
- **Likely misconception:** all sunflowers are the same crop. The shelf, the lot card and the picker must keep `Cut flowers`, `Sunflower flowers` and `Sunflower - oilseed` distinct in text everywhere.
- **First success:** filter the shelf to cut flowers, order two plug trays and take delivery of one lot with `identity confirmed`.
- **Teaching order:** read the crop badge -> compare a tray with a packet -> order with a deposit -> take delivery -> match the lot at planting.
- **Safe practice:** the comparison table and the order review show price, population and acres before the deposit is paid.

## Usability risks

- **Planting a look-alike lot** - prevention: the picker enables only matching lots and greys others with `wrong crop`; recovery: the mismatch view shows both identities side by side.
- **Ordering more than the plan can plant** - prevention: the review shows acres covered against planned acreage; recovery: the warning names the gap and the order can be changed before paying.
- **Losing track of a deposit** - prevention: the in-transit list shows deposit paid, balance due and ETA; recovery: the delivery notice links to the order and the lot.
- **Trust risk: reading a lot price as an acre cost** - prevention: the card always pairs price per unit with `Covers N acres` and the per-acre figure labelled `est.` until delivery; recovery: the comparison table recomputes from the actual lot quantity.
- **A greyed-out lot with an invisible reason** - prevention: every disabled row says `wrong crop` or `no quantity` in text; recovery: the mismatch view links to the shelf filtered to the right crop.

## Emotional experience and pacing

- **Before:** the candy-store feeling of the flower shelf.
- **During:** careful ordering - units, population, deposit, ETA.
- **After:** anticipation until the delivery notice, then the small ritual of matching the lot at planting.
- **Peak and ending:** delivery day is the peak; the bloom at harvest closing the loop with the cooler is the ending.
- **Feeling to remove:** the suspicion that the numbers on the packet mean nothing until the field is planted.

## Juice and feedback moments

- **Order placed** (level 2): the order card appears and the Inbox gets an ETA; reduced motion: instant card; sound: none.
- **Delivery arrives** (level 3): the lot card is minted once with `identity confirmed`; reduced motion: instant lot card; sound: none.
- **Wrong-crop lot disabled** (level 1): the row greys with the reason text; reduced motion: same; sound: none.

## Open questions

- Is a plug tray intuitively "one unit" to a student, or should the card always translate it to acres?
- Should the three sunflower identities be renamed to remove the near-collision entirely?
- What should happen to a deposit when the planting window closes before delivery?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can tell the three sunflower-ish SKUs apart and explain which field each plants.
- [ ] A wrong-crop lot cannot be planted, with a reason shown in text and in the accessible name.
- [ ] The order shows deposit, balance, lead time and acres covered before the player pays.
- [ ] Delivery creates exactly one lot with a crop identity, and the seed expense appears once in the season report.
- [ ] Rejections are specific and non-destructive.
- [ ] The order form uses one shell with the planting form, and no raw SKU id, tool name or JSON is shown where a crop identity and unit label will do.
- [ ] Quantity is a bounded whole number with the SKU's unit named.
- [ ] Ordering, delivery and planting each end in a receipt, and the per-acre figure is labelled `est.` until the lot settles it.
- [ ] At 360 px the comparison table reflows without overflow and axe is clean for serious/critical.

## Core dependencies (out of scope)

- The flower SKUs, populations, supplier prices, deposit percentage, lead times and seed expense are engine and catalog data (`seed-populations.ts:163-183`, `schemas.ts:44-70`).
- Lot identity and the planting gate are engine rules; the UI can only show the verdict it gets.
- Saved-seed and relicensing rules for flowers are engine rules where they exist.
- Whether plugs exist as a distinct unit is a catalog decision.
