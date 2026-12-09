# Flower seed and plugs - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/inputs-09-flower-seed-and-plugs.md` against the current FarmBench dashboard.

## Verdict

Partially supported - flower seed and transplants can be ordered and planted through generic forms, but there is no crop-identity badge, plug-vs-packet comparison, deposit/lead-time review or lot picker in the planting flow.

## What the prompt asks for

- Distinct flower seed and plug SKUs, filterable and clearly labelled with crop identity and unit type.
- Seed population and planting rate in plain language, with the cost per acre.
- A real order: deposit, lead time, delivery into a lot the player can inspect.
- Gate the plant order on a matching seed lot, and name any mismatch.
- Keep cut flowers, sunflower flowers and oilseed sunflower visibly distinct everywhere in the UI.
- Guided Farm: `Flower seed & plugs` card in the Shop, a `Plan flowers` flow, a lot card in inventory, the planting wizard's `Seed lot` step, a delivery notice in the Inbox.
- Manual: `More tools` -> `Inputs` -> `Order seed` / `View lots`, an order form with deposit and ETA, and a planting work-order form with lot identity.
- AI cockpit: a seed trace with SKU, crop identity, order, delivery and the lot the model planted.
- Flower shelf, comparison table, order review, in-transit list, lot card, planting lot step, expense line, warnings and specific failures.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Filter and compare flower SKUs | partial | partial | no | `shop-dialog.tsx` Seeds tab filters by name only; products are id/name/category, so a plug tray and a seed packet look alike |
| Distinguish crop identity (cut flowers, sunflower flowers, oilseed) | no | partial | no | Crop identity exists on lots and products in the engine, but the UI renders only the product name/id |
| Show population and cost per acre | no | no | no | No population or cost-per-acre display; `get_seed_population_guide` is a read tool dumping text into the inbox |
| Order with deposit, lead time and ETA | partial | partial | partial | `order_input` (`inputs.ts`) has order fields, but the form shows raw keys; no deposit/ETA review card exists |
| Take delivery into an inspectable lot | partial | partial | partial | Deliveries arrive as inventory; `records-dialog.tsx` lists lot ids and `holdings-card.tsx` aggregates them by product |
| Plant with a matching lot and mismatch reason | partial | partial | partial | `plant_transplants` / `plant_field` take a lot id through a generic entity picker with no crop badge or disabled reason |
| Expense line in the season report | no | no | no | No season report in Guided Farm; `RunDetail.tsx` shows the final score only |
| AI seed trace | no | no | no | `AIScreen.tsx` logs only; `RunDetail.tsx` transcript lists tool names and codes |

## Gaps

- `src/_astro/src/components/game/shop-dialog.tsx` has no flower shelf, no unit type and no crop badge; the three sunflower-ish SKUs are indistinguishable.
- `src/_astro/src/components/forms/schema-form.tsx` renders lot fields without crop identity, quantity left or disabled reasons.
- `src/_astro/src/game/action-catalog.ts` has `order-input` and `plant` but no `Plan flowers` flow or delivery notice step.
- `src/_astro/src/components/play/holdings-card.tsx` aggregates lots by product and unit, hiding lot origin SKU, identity and quantity.
- Order review (deposit, balance, ETA, acres covered) does not exist; the form is flat.
- In-transit orders are only visible through Records or the inbox, with no list.
- The season expense line is absent, and the AI cockpit has no seed trace.

## Proposed UX

- **Flower shelf (Shop > Seeds > Flowers):** cards with a crop badge (`Cut flowers`, `Sunflower flowers`, `Sunflower - oilseed`), unit (`Seed packet`, `Plug tray`), price, `Seeds per unit`, `Covers N acres` and `Compare`.
- **Comparison table:** unit, population, seeds per acre, price per acre and the crop each SKU plants.
- **Order review:** quantity, subtotal, deposit percentage and amount, balance on delivery, lead time and ETA day before `Pay deposit`.
- **In-transit list:** order id, crop, units, ETA, deposit paid and balance due.
- **Lot card (inventory):** lot id, crop identity badge, unit, quantity, origin SKU and price.
- **Planting wizard lot step:** only matching lots enabled; disabled rows carry `wrong crop` or `no quantity`.
- **Delivery notice:** an Inbox entry on the ETA day that links to the lot and the planting action.
- **Warnings:** `This lot is sunflower (oilseed), not sunflower flowers`, `Order covers 1.4 acres - you planned 2`, `Delivery after the planting window`.
- **Failure copy:** `No cut-flower seed in inventory` offers the flower shelf; `This lot is a different crop` shows both identities side by side; `The supplier cannot fill this quantity (max N units)` offers the maximum; a cancelled order shows the refund or forfeit rule before confirming.
- **Expense line:** seed cost in the season report with the lot it came from.
- **AI cockpit:** a seed trace with SKU, crop identity, order, delivery and the lot planted.

## Data and server needs

- Product metadata for flower SKUs: crop identity, unit type, seeds per unit, price and plug/packet classification in `TurnContext.products` (`protocol.ts`).
- Lot rows (id, crop, unit, quantity, origin SKU, price) rather than only the aggregated inventory projection in `observation.ts`.
- Order state (deposit, balance, ETA, in-transit) in `TurnContext` or a `orders` block.
- Extend `PreviewResult.details` for `order_input` and planting calls: deposit, balance, acres covered, lot identity and mismatch reason.
- A season expense line from the run report.
- `suggestions.ts` delivery and planting-window rules.

## Accessibility

- Crop identity is a text badge with the full crop name, never colour alone.
- Units are spelled out (`plug tray`, `seed packet`) and population shows `seeds per unit` and `seeds per acre`.
- The lot picker announces why a row is disabled.
- Tables are keyboard-navigable; the order form traps and restores focus.
- Reduced motion keeps the shelf static.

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

- Flower SKUs, populations, supplier prices, deposit percentage, lead times and seed expense are engine and catalog data.
- Lot identity and the planting gate are engine rules; the UI can only show the verdict it gets.
- Saved-seed and relicensing rules for flowers are engine rules where they exist.
- Whether plugs exist as a distinct unit is a catalog decision.
