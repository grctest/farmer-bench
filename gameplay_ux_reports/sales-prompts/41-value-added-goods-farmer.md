# Value-added goods - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/41-value-added-goods-farmer.md` against the current FarmBench dashboard.

## Verdict

Partially supported. Processing-line and batch tools exist and can be run from the Guided specialist index or the Manual tool browser, but there is no processing line, recipe card, finished-goods shelf or spoilage state anywhere in the dashboard.

## What the prompt asks for

- A legible chain: raw lot in, line and recipe, yield, finished lot out.
- The finished-good price before committing and the shelf-life clock after.
- Spoilage as a fair consequence: an expired lot is rejected with an explanation, not silently discounted.
- A raw-versus-processed comparison including time, labour and spoilage risk.
- Batch planning: don't make more than can be sold.
- A shelf of finished lots with freshness, value at risk and sell/discard actions.
- Storage upgrades that extend shelf life at a capital cost.
- Batch-size trade-offs visible in the preview.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Notice a processing line or shelf | no | partial | no | `ShopDialog` has no processing tab; Holdings inventory is an aggregate |
| Read a recipe card (yield, cost, price, shelf life) | partial | partial | no | `process_value_added_batch` specialist form shows only schema fields |
| Start a batch with an eligible raw-lot picker | partial | partial | no | `productId`/lot selects from `entity-options.ts`; no eligibility filtering |
| See freshness or days remaining | no | no | no | `observation.ts:113` aggregates lots and drops made-on/expiry |
| Sell a finished lot | partial | partial | no | `sell` maps to `sell_product` in `action-catalog.ts` |
| Expired lot rejected with disposal action | partial | partial | no | `dispose_expired_finished_good` exists only as a specialist/raw tool |
| Compare sell raw vs process and sell | no | no | no | No such projection or screen |

## Gaps

- No processing surface at all: `build_processing_line`, `process_value_added_batch` and `get_value_added_status` are only reachable as generic tools in `tool-index-dialog.tsx` or `PlayScreen.tsx`.
- The finished-goods shelf cannot be built from `TurnContext.inventory`, which loses lot id, made-on date, expiry and per-lot value (`observation.ts:113`).
- Freshness, spoilage risk and "value at risk" are never shown; an expired lot surfaces only as an error code in the journal.
- There is no raw-versus-processed comparison, no batch-size preview of revenue versus spoilage risk and no "sell raw instead" option.
- `suggestions.ts` never mentions a ready batch or an expiring lot.
- The settlement ticket does not exist: batch and sale result data never reach the UI (`protocol.ts:681`).

## Proposed UX

- **Guided Farm, Buildings.** A `Creamery` / `Cannery` card appears once a line is owned, with line state (idle, running, condition) and a `Make a batch` primary action.
- **Processing line sheet.** Line header (capacity, condition, power), recipe cards with input icons, yield, time, expected price and shelf life, and a batch queue.
- **Batch dialog.** Raw-lot picker limited to eligible lots, batch-size slider with live yield and cost preview (raw value, labour, energy, packaging), expected gross revenue, shelf life and a `Sell raw instead` comparison row. Confirm shows the finish day and a warning if the finish is after a buyer closes.
- **Finished-goods shelf.** Lot cards sorted by expiry by default: product, quantity with unit, made-on date, freshness bar plus word (`fresh`, `use soon`, `expires tomorrow`, `expired`), current value and Sell / Discard actions. A summary line states `3 lots expire this week, $420 at risk`.
- **Expired state.** A greyed card with `EXPIRED - cannot be sold`, the disposal action and a `what caused this?` note; the lot stays in history.
- **Market listings.** Published finished-good prices by buyer with demand notes and volume limits.
- **Storage upgrade** entry on the shelf header with cost and added shelf days.

Primary flow: building card -> line -> recipe -> batch dialog -> preview -> confirm -> shelf -> sell before expiry -> ticket.

## Data and server needs

- Add a typed `valueAdded` projection to `TurnContext`: lines (id, capacity, condition, power), recipes (inputs, yield, time, labour, expected price, shelf days), batches (finish day) and finished lots (id, product, quantity, unit, madeOnDay, expiryDay, valueCents).
- Stop relying on the aggregate `inventory` for shelf work; either enrich it with per-lot rows or add a separate `lots` array in `observation.ts`.
- Return `get_value_added_status` as structured data instead of inbox prose.
- Extend `TurnResultView` with a receipt (product, quantity, price, cost, net) for batch and sale results, or persist those results in the inbox.
- Expose buyer demand and volume limits for finished goods; if the engine does not publish them, that is core work.
- Reuse the dry-run preview route (`manager.ts:669`) for batch economics where the processing tools accept dry run.

## Accessibility

- Keyboard path from the building card to the line, recipe, batch dialog and shelf.
- Freshness is a text label plus a bar, never color alone; quantities always carry units and prices show per-unit and total.
- The shelf can be sorted and filtered by expiry, with a text summary of value at risk.
- Reduced motion disables the product pop-in animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A batch can be run from raw lot to finished lot to sale without leaving the Guided Farm.
- [ ] The recipe card shows yield, cost, expected price and shelf life before a batch starts.
- [ ] The finished lot shows a live freshness state and days remaining.
- [ ] An expired lot is rejected with an explanation and a disposal action, and never mints cash.
- [ ] The player can compare sell raw versus process and sell before committing.
- [ ] The sale ticket reconciles to the price shown on the shelf.

## Core dependencies (out of scope)

- Exact processing yields, line costs, finished-good prices and shelf-life bands are catalog and engine values; the UI displays them.
- Cold-chain and storage-temperature modelling are engine rules; the UI only shows resulting shelf life.
- Buyer demand curves and finished-good market depth come from the market engine.
- Recipe unlocks and line upgrades depend on the building/catalog system.
