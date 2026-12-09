# Young-stock product sales - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/46-calf-piglet-product-farmer.md` against the current FarmBench dashboard.

## Verdict

Partially supported. Calf quotes and generic livestock/product sales exist, but there is no young-stock list, species product card, grade multiplier display or honest no-market state, so a piglet with no product looks the same as a beef calf until the sale fails.

## What the prompt asks for

- Each young animal treated as a product with a species, grade and buyer.
- Honest coverage: if a species has no catalog product, say so and offer a real alternative.
- Grade multipliers that visibly change the quote per species.
- A simple sale: choose animals, preview, confirm, settle.
- Cow-calf and farrow-to-feeder loops taught as separate enterprises.
- The species named in the sale dialog and on the ticket.
- Only the chosen species leaving its cohort.
- A failed sale leaving the herd unchanged and naming the species.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Young-stock list with species, age, weight, grade | partial | partial | no | Farm board herds and Holdings `Animals` rows show species and head only (`holdings-card.tsx:47`) |
| Product card with quote | partial | partial | no | `get_calf_quote` read tool in the tool index; text in the inbox |
| Species-named sale dialog | partial | partial | no | `sell` maps to `sell_product`; herd target labels come from `herdTargets` in `action-catalog.ts:357` |
| Grade multiplier visible | no | no | no | Grade is engine-side; only the result message may mention it |
| Honest no-market state | no | no | no | A missing product surfaces as a tool error code |
| Settlement ticket with species | no | no | no | `TurnResultView.results` (`protocol.ts:681`) has name/code/message only |
| Only the chosen species leaves | partial | partial | no | Engine enforces the cohort, but the UI shows no before/after cohort count |

## Gaps

- No young-stock surface: no rows, filters or status (`saleable`, `too young`, `no market`).
- `get_calf_quote` is a text read; the quote, grade and weight are never shown beside the animal.
- No species-to-product mapping in the UI, so the player cannot tell which catalog product a species will sell as.
- The no-market case is an error code after submit, not a full card with alternatives (`See pig enterprise`, `Keep`).
- The grade multiplier is invisible before and after the sale.
- The sale dialog title is the generic `Sell product`, not `Sell beef calves`; the species is only a select label.
- No ticket and no cohort reconciliation.

## Proposed UX

- **Guided Farm, Herd screen > Young stock.** A card lists saleable calves and piglets with columns: species icon plus name, tag, age, weight, grade and status chip.
- **Product card per species.** Catalog product name, species badge, grade band, current buyer quote, a `what affects this price` line and a `Sell` action. If no product exists, the card is a full no-market state with `See the pig enterprise` and `Keep` actions, not a disabled button.
- **Sale dialog.** Title names the species (`Sell beef calves`), animal picks with weights, a grade multiplier row, quantity, buyer line, fees and net. Confirm is disabled until at least one animal is chosen.
- **Preview and ticket.** The preview shows gross, multiplier, fees and net; the ticket repeats species, head, total weight, grade, price per cwt, gross, fees and net, and shows the cohort count before and after.

Primary flow: herd -> Young stock -> species product card -> select animals -> preview -> confirm -> ticket.

## Data and server needs

- Return `get_calf_quote` as structured data (species, grade, weight, multiplier, quote) for the product card.
- Add a `youngStock` projection: per species, the product id or null, saleable head, average weight, grade, quote, minimum sale weight and days-to-saleable.
- Map species to catalog products in `TurnContext.products` (product rows currently carry only id, name and category).
- Extend `TurnResultView` with a receipt (species, head, weight, grade, price, fees, net) or persist the sale ticket in the inbox.
- Expose cohort counts per species from the herd projection so the dialog can show what will leave.

## Accessibility

- Keyboard path from the herd screen to the product card and sale dialog.
- Species use icon plus text, never color alone.
- Weights show lb and kg; money shows per-head and total.
- The no-market state is a full card so screen readers announce it.
- Reduced motion removes the calf icon animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A beef calf can be sold from the herd screen without a tool name.
- [ ] Each species is named in the dialog and on the ticket.
- [ ] A species with no product shows an honest unavailable state and an alternative.
- [ ] The grade multiplier is visible and changes the quote.
- [ ] A failed sale leaves the herd unchanged and names the species.

## Core dependencies (out of scope)

- Catalog product rows per species (including any piglet product) are catalog work; the UX must handle both present and missing rows.
- Species mapping, grade multipliers and live-animal weights come from the livestock engine.
- Buyer demand for young stock comes from the market engine.
- Breeding and weaning ages come from the herd model.
