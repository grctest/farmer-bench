# Wool, fish and carcass grading - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/21-wool-fish-carcass-grading-farmer.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** Shearing, fish harvest and product sales exist as tools and the engine quotes graded lots, but no screen shows a grade, dressing yield, processor acceptance or a ticket, so the player sells blind.

## What the prompt asks for

- An animal-products shelf grouped by product (wool, fish, carcass) with total quantity, average grade and estimated value.
- A lot card with product, quantity and unit, grade badge, dressing-yield gauge, origin animal or pond and freshness.
- A processor ticket with gross weight, grade, yield, dockage, net and a clear accepted/rejected stamp.
- A sale dialog with a buyer picker showing per-unit bids, a net estimate and a "what affects this price" expander.
- Only products that truly exist and can be sold are shown; unowned ones say which animal produces them.
- Warnings for live-weight rejection, low yield and "no buyer takes this product".
- A rejection keeps the lot and returns it with the reason and a retry-at-another-processor path.
- An empty state and a journal/inbox result linked back to the lot.
- An AI cockpit that shows the model's shear/harvest/grade/sell calls with grades and realized cash.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Animal-products shelf with grade and value | no | partial | no | Holdings inventory rows show product, quantity, value and lot count only (`src/_astro/src/components/play/holdings-card.tsx`); no grade or yield |
| Lot card with grade badge and yield gauge | no | no | no | No lot detail component; `SalesObservation.saleableLots` in `src/farmbench/engine/observe.ts` carries grade and quality fields but is unrendered |
| Processor ticket with line items and stamp | no | no | no | `send_to_processing`, `process_harvest_lot` and `get_processor_queue` are specialist tools only; inbox text is the only result |
| Buyer comparison before selling | no | partial | no | `sell_fish`, `sell_product` forms are generic `SchemaForm` fields; no bids or net comparison |
| Warnings and rejection recovery | partial | partial | no | Engine errors surface as toast/inbox text (`manager.ts` `describeData`); no lot is kept visible after a rejection |
| Journal/inbox result linked to lot | partial | partial | no | `JournalPanel` inbox tab shows the text blob; no link back to a lot |

## Gaps

- Holdings and `TurnContext.inventory` aggregate by `productId + unit` in `src/_elysia/app/src/sessions/observation.ts`, discarding lot identity, grade and yield.
- No animal-products shelf, processor card or ticket component exists in `src/_astro/src`; `action-catalog.ts` has no shear, fish-harvest or process verbs.
- `ActionDialog` and `SchemaForm` render whatever fields the schema declares but cannot show a grade badge, acceptance odds or a stamp.
- `PreviewResults` only prints primitive `details`; a ticket with gross/yield/dockage/net has no structured renderer.
- The processor queue is not in `TurnContext`, so the player cannot see lead times before committing.

## Proposed UX

- **Animal products shelf** (Guided Farm, Holdings): grouped rows for Wool, Fish and Carcass with total quantity, grade mix (`2 A, 1 B`) and estimated value; each group expands to lot cards.
- **Lot card**: product name, `24.5 kg`, grade badge with word (`A - prime`), dressing-yield gauge labelled `62%`, origin (`Pond 2`, `Herd H-4`) and freshness. Footer actions `Sell`, `Deliver to processor`.
- **Processor card**: queue length, lead time, acceptance minimum grade and a `Deliver` button. The delivery dialog previews `Accepted`, `Docked` or `Rejected` with the reason and the yield line before confirmation.
- **Processor ticket** (drawer): header with date, processor and lot; lines for gross weight, grade, yield, dockage and net; a large `ACCEPTED` or `REJECTED` stamp; `Open lot` if rejected.
- **Sale dialog**: lot picker, buyer rows with per-unit bid and net estimate, and a `What affects this price?` expander listing grade, yield and buyer premium.
- **Empty state**: `No animal products ready. Shear, harvest or process an animal first.`
- **Primary flow**: shelf -> lot -> Sell/Deliver -> preview with grade and yield -> confirm -> ticket/receipt -> lot updates in the shelf.

## Data and server needs

- Project lot-level animal product inventory (lot id, product, quantity, unit, grade, yield, origin, freshness) into `TurnContext` instead of the aggregated `inventory` rows.
- Expose `sales.saleableLots` (grade, quality fields, `netQuoteCentsPerUnit`, `traceable`, `enablingTool`) and `sales.disposal`/`culls` from `observe.ts`.
- Add a `processor` projection: queue, lead time, acceptance minimums and `enablingTool` (`get_processor_queue`, `send_to_processing`).
- Return structured ticket lines from processing and sale tools so `InboxEntryView.details` can render gross/yield/dockage/net; `PreviewResult` needs a structured ticket payload, not primitives only.
- Redaction: keep grade thresholds and buyer bid formulas hidden; show applied values.

## Accessibility

- Grade badges use letter + word + shape; yield gauges carry a percentage.
- Units are explicit on every number (kg, lb, head, bu) and never switch silently.
- Tables offer a plain-language summary above a sortable grid.
- Keyboard path: shelf -> product group -> lot -> Sell/Deliver -> confirm.
- Reduced motion disables shearing and filleting animations.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every product shown on the shelf can actually be sold somewhere.
- [ ] Grade and dressing yield appear on the lot, the quote and the receipt.
- [ ] The receipt net equals the processor ticket total.
- [ ] A processor rejection is visible, explained and keeps the lot.
- [ ] Unit of measure is consistent through the whole flow.
- [ ] The player can compare the same product across buyers before committing.

## Core dependencies (out of scope)

- Which animal products exist, their units, grade tables and price constants are catalog and engine truth.
- Dressing yields, fish grade thresholds and processor acceptance rules are engine calibration.
- Animal feeding, breeding and health effects on grade come from the livestock systems.
