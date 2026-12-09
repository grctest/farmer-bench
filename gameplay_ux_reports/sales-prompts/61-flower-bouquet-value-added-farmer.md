# Bouquets and wreaths (value-added flowers) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/61-flower-bouquet-value-added-farmer.md` against the current FarmBench dashboard.

## Verdict

Partially supported - `process_value_added_batch`, `build_processing_line`, `get_value_added_status` and `dispose_expired_finished_good` exist, but there is no Flower Workshop card, recipe bench, shelf-life countdown or batch preview in the dashboard.

## What the prompt asks for

- A Flower Workshop card showing raw stems by grade, finished stock, soonest expiry and today's finished-good price.
- A Finishing Bench with recipe tiles (bouquet/wreath): inputs, labour minutes, output count, shelf life and published price range.
- A batch dialog with a stem picker and a preview of stems consumed, labour, expected output and shelf life.
- A Finished Lot card with inherited grade badge, made-on date, shelf-life countdown, storage condition and price preview.
- A sale dialog that names the published price and says a player-entered price has no effect.
- Warnings before expiry, a hard block after expiry with a Dispose action, and a visible reason for refused lots.
- Journal/inbox entries for every batch and sale, with no state change on failure.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Start a finishing batch | partial | partial | no | `process_value_added_batch` via "More tools"; no Workshop card in `src/_astro/src/islands/GameScreen.tsx` |
| Recipe detail (yield, labour, price) | no | no | no | Generic `SchemaForm` (`src/_astro/src/components/forms/schema-form.tsx:830`); no recipe projection |
| Finished lot with shelf-life countdown | no | no | no | Inventory aggregated in `src/_elysia/app/src/sessions/observation.ts:113`; no expiry field |
| Sell finished goods | partial | partial | no | `sell_product` (`action-catalog.ts:311`); `settle_specialty_contract` for contract flower sales |
| Expired-lot block + dispose | partial | partial | no | `dispose_expired_finished_good` exists; block reason only as a raw code |
| Batch preview | partial | partial | no | Preview only returns `changedSections` and primitive details (`manager.ts:669-734`) |
| Journal/inbox receipt | partial | partial | partial | `TurnResultView` envelope (`protocol.ts:681`); inbox excludes non-informational sale tools (`manager.ts:205`) |

## Gaps

- No Workshop card or processing verb in `action-catalog.ts`; `process_value_added_batch` is only in the alphabetical "More tools" list.
- `TurnContext` has no recipe catalog, no finished-good lot rows and no shelf-life data (`protocol.ts:647`), so the bench and countdown cannot be rendered.
- `TurnContext.inventory` (`observation.ts:113`) loses lot ids, inherited grade, made-on day and expiry, so the stem picker and Finished Lot card have nothing to show.
- The batch form gives no cost/output preview; `PreviewResults` shows only changed section names unless the tool returns primitive details.
- Expiry is only discovered when a sale fails; there is no proactive warning or visible dispose path.
- No copy explains grade inheritance or the published-price rule.

## Proposed UX

- **Flower Workshop card**: raw stems by grade, finished pieces, "next expiry in 2 days" badge and a best-seller hint.
- **Finishing Bench**: recipe tiles with picture, input summary, labour, output, shelf life and price range; a details expander shows a flow strip stems -> finishing -> goods -> buyer.
- **Batch dialog**: stem-lot picker grouped by grade, batch count stepper, and a preview panel (stems consumed, labour cost, expected output, shelf life, price range) before Start.
- **Finished Lot card**: product, inherited grade, quantity, made-on, countdown "5 of 10 days left", storage condition and a Sell button.
- **Sale dialog**: published price, grade adjustment if any, quantity and net, with the note "The market sets this price; a typed price is ignored".
- **Expired state**: lot is greyed with "Expired - cannot be sold", a Dispose button and a one-line lesson ("Next time, sell before day 10").
- **Primary flow**: Workshop card -> recipe tile -> batch dialog -> preview -> start -> finished lot -> sell before expiry -> receipt in journal/inbox.

## Data and server needs

- Add `RecipeView`: `recipeId`, `name`, `kind` (bouquet/wreath), `inputs` (product, grade, quantity), `labourMinutes`, `outputQuantity`, `shelfLifeDays`, `priceRangeCents`.
- Add `FinishedLotView`: `lotId`, `productId`, `grade`, `quantity`, `madeDay`, `expiresDay`, `storageCondition`, `previewPriceCents`, `sellable`.
- Add `ValueAddedStatusView` to `TurnContext` (lines, queue, capacity) sourced from `get_value_added_status`.
- Return a batch/sale `PreviewResult.details` with `stemsConsumed`, `labourCents`, `outputQuantity`, `expiresDay`, `priceCents`; add the same fields to the turn result or an inbox receipt.
- Keep writes on `POST /api/sessions/:id/turns`; reads can extend `GET /api/sessions/:id` or a new `GET /api/sessions/:id/value-added`.

## Accessibility

- Keyboard path: Workshop card -> recipe tile -> batch dialog -> Preview -> Start, with `useFocusTrap` and visible focus.
- Grade and expiry use icon plus text, never colour alone; the countdown is also a plain sentence for screen readers.
- Recipe tiles have text descriptions, not image-only labels; numbers use tabular figures with units.
- Reduced motion disables the wrapping animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The preview shows stems consumed, labour, expected output and shelf life before the batch starts.
- [ ] A bouquet made from cull stems is visibly discounted and never sells as premium.
- [ ] An expired lot cannot be sold, and the block explains the dispose option.
- [ ] The shelf-life countdown is visible on the lot and on the Workshop card.
- [ ] A failed batch or sale leaves stems, cash and inventory unchanged.

## Core dependencies (out of scope)

- Bouquet and wreath recipe definitions (yields, costs, published prices, shelf-life bands) are processing/catalog data.
- Shelf-life spoilage share, labour rate and the expiry block are engine rules.
- Grade preservation from source stems is engine truth; the UI only displays the inherited grade.
- Finished-good market price and buyer availability come from the market systems.
