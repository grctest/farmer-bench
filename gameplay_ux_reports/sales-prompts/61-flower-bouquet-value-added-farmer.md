# Bouquets and wreaths (value-added flowers) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/61-flower-bouquet-value-added-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - flower bunch lots can be processed on an owned line, finished goods carry a grade and a shelf life, and the Processing desk already has a guided batch wizard with a preview, but the flower-specific promise (recipe tiles, a shelf-life countdown, an inherited-grade warning and a published price band) is not surfaced anywhere.

## What the prompt asks for

- A Flower Workshop card with raw stems by grade, finished stock, soonest expiry and today's best price.
- A Finishing Bench with recipe tiles: picture, input summary, labour, output count, shelf life and price range.
- A batch dialog with a stem picker, capped at what is on hand.
- A Finished Lot card with product name, inherited grade badge, quantity, made-on date, shelf-life countdown, storage condition and price preview.
- A sale dialog with the published price, any grade adjustment, quantity and net proceeds, and a note that the player cannot set the price.
- Packaging, cooler storage and disposal of expired lots as real verbs.
- Warnings before commitment: stems consumed, labour, expected output, shelf life and price range.
- Warnings after commitment: expiry in two days, made from cull stems, no cooler space.
- Failure recovery: expired lot, not enough A-grade stems, crew fully booked, each with a next action and nothing consumed.
- An AI cockpit production view: batches started, stems consumed, lots sold or wasted, and why.
- A teaching empty state: "No finished goods yet. Bunch your stems at the bench."

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Flower Workshop card | no | no | no | No card; the Processing desk is the only surface (`office-dialog.tsx:116-122`) |
| Recipe tiles with inputs and price range | no | partial | no | `process_value_added_batch` is one catalog action (`action-catalog.ts:558-563`); the wizard picks a lot, not a recipe (`processing-batch-wizard.tsx:31-45`) |
| Batch dialog with stem picker and cap | partial | partial | no | The wizard caps quantity at the lot (`processing-batch-wizard.tsx:45-56`) and previews plan lines (`:90-120`); no flower-specific recipe or grade requirement |
| Finished Lot card with grade and countdown | partial | partial | no | Processing hints show grade and shelf life when present (`processing-desk.tsx:99-133`); no countdown, made-on date or expiry badge |
| Inherited grade and cull-stem warning | no | no | no | Grade preservation is engine truth; no UI names it before or after a batch |
| Sale at published price, price read-only | partial | partial | no | `sell_direct` accepts finished goods (`market-channels.ts:465-520`); the form does not explain that a typed price is ignored |
| Packaging and cooler storage | no | partial | no | Cooler hold is `manage_storage action=hold_flowers` (`market-channels.ts:763-773`); no catalog entry and no packaging verb |
| Dispose expired lots | no | partial | no | `dispose_expired_finished_good` exists as the enabling tool for spoiled graded lots (`observe-views.ts:5092`); absent from `action-catalog.ts` |
| Warnings (expiry, cull stems, no cooler) | no | no | no | No pre-commit or post-commit warning surface |
| AI cockpit production view | no | no | partial | Decision trace lists calls (`decision-trace-panel.tsx:107-158`); no yield or waste summary |
| Empty state | no | partial | no | Processing says "No processing records match" (`processing-desk.tsx:190-195`), not a teaching state |

Legend: yes = the surface exists and is named; partial = the capability exists only through a generic tool form, a flat fact or inbox text; no = nothing in the dashboard.

## Gaps

- The batch wizard is generic: it chooses the first action matching `process|batch|packag|...` (`processing-batch-wizard.tsx:36-41`) and never shows a bouquet or wreath recipe, its yield, labour or price band.
- Shelf life is a fact only when the record already has it; a freshly made lot has no countdown, no amber warning at two days and no hard block message.
- Inherited grade is invisible: a bouquet made from cull stems looks like any finished lot until its price disappoints.
- The cooler gate (`market-channels.ts:763-773`) names `hold_flowers`, but the action catalog has no such verb, so the player is told to use something they cannot find.
- Expired lots can only be disposed of through a raw tool; no card explains the disposal charge.
- `postharvest` is an untyped `unknown` slice (`protocol.ts:956-960`), so graded lots, shelf life and spoiled flags never reach a typed component.
- `suggestions.ts:97-341` never suggests finishing stems, selling before expiry or disposing a spoiled lot.
- The AI cockpit has no notion of waste: it cannot say how many finished lots expired.

## Proposed UX

- **Flower Workshop card (Guided Farm, farmstead map).** `A-grade 220 stems · 14 finished · next expiry 2 days · bouquets $9.40`. Tip: "Finished pieces earn more - if they sell in time."
- **Finishing Bench.** Recipe tiles `Bouquet` and `Wreath`, each with an input summary (`12 A-grade stems`), labour `20 min`, output `1`, shelf life `10 days` and a price range `$8-$10`. Tiles are disabled with a reason when stems are short.
- **Batch dialog.** Stem lot picker with grade and count, a quantity stepper capped at the lot, and a preview: stems consumed, labour, expected output, shelf life and price range. Confirm is a single button.
- **Finished Lot card.** Product name, inherited grade badge (`A` or `C - from cull stems`), quantity, made-on day, `5 of 10 days left` countdown with an amber state at two days, storage condition, `Package`, `Hold in cooler`, `Sell`, `Dispose`.
- **Sale dialog.** Published price, grade adjustment, quantity and net, with `The price comes from the market, not from you` on the read-only price row.
- **Warnings.** Before: `This batch will use all 12 A-grade stems`. After: `Expires in 2 days`, `Made from cull stems - it will sell at a heavy discount`, `No cooler space; shelf life is ticking faster`.
- **Empty state.** "No finished goods yet. Bunch your stems at the bench to make your first bouquet."
- **Primary flow:** workshop card -> recipe tile -> batch preview -> confirm -> finished lot -> sell before expiry -> receipt.

## Data and server needs

- Type the `postharvest` slice (`protocol.ts:956-960`) into finished lots: lotId, productId, grade, inheritedFrom, madeOnDay, shelfLifeDays, daysLeft, spoiled, coolerSlot, priceCents, gradeAdjustmentCents and enabling tools.
- Expose the flower recipe set (inputs, yield, labour minutes, shelf life, price band) from the processing catalog rather than hardcoding it in the client.
- Return the batch receipt (stems consumed, labour, output lot ids, shelf life) in `InboxEntryView.details` with stable keys.
- Add `hold_flowers`, `package_finished_good` and `dispose_expired_finished_good` to the action catalog, with `finished_grade` and `expiry` hints in `hints.ts:3-30`.
- Surface the cooler capacity and the shelf-life penalty when no cooler slot is free.
- Redaction: keep spoilage shares and labour rates in the catalog; publish the applied values.

## Accessibility

- Keyboard path: workshop card -> recipe tile -> batch dialog -> confirm, with focus trapping and a visible ring.
- Grade and expiry use icon plus text; the countdown is written in days and also as a sentence for screen readers.
- Recipe tiles carry text descriptions, not image-only labels.
- Money and counts use tabular figures with units; the price range is text (`$8-$10 per bouquet`).
- Reduced motion disables the wrapping animation; the countdown and ticket appear at their final values.
- Expired lots are marked with the word `expired`, not only grey.

## Player mental model and learnability

- **Prerequisites:** the student knows stems have grades and that a finished good is made from inputs at a processing station.
- **Likely misconception:** a bouquet is worth more automatically. Shelf life runs from the moment it is made, so the finished lot must show a countdown and its inherited grade from the first second.
- **First success:** make one bouquet from A-grade stems, read the countdown, and sell it before it wilts.
- **Teaching order:** pick a recipe, preview inputs and shelf life, run a batch, package and sell, then meet an expired lot.
- **Safe practice:** the first bouquet tutorial uses a small batch and a buyer available that day; a failed batch leaves stems and cash unchanged.

## Usability risks

- **Letting finished goods expire** - prevention: the countdown appears on the lot, the card and a two-day warning; recovery: `Sell now` or `Dispose` with the charge shown.
- **Selling a cull-stem bouquet as premium** - prevention: the inherited grade badge and the heavy-discount warning; recovery: the sale preview shows the actual price before confirmation.
- **Starting a batch without enough A-grade stems** - prevention: the tile shows the grade requirement and the picker caps at available; recovery: `Pick another recipe` suggests an alternative.
- **Typing a price** - prevention: the price row is read-only with a reason; recovery: the receipt shows the settled engine price.
- **Trust risk: assuming shelf life pauses in storage** - prevention: the countdown shows the effective rate with and without a cooler; recovery: the lot card explains the difference.

## Emotional experience and pacing

- **Before:** creative anticipation - what can I make from this field?
- **During:** focused craft as inputs, labour and shelf life are weighed.
- **After:** pride in a premium piece; a small loss when something wilts.
- **Peak and ending:** the finished lot appearing with its grade badge is the peak; the sale receipt before expiry is the ending. Remove the feeling that wilting is sudden or unfair.

## Juice and feedback moments

- **Batch complete** (level 2): the bouquet card assembles while the countdown starts; reduced motion: instant card and countdown; sound: ribbon pull, opt-in.
- **Shelf-life warning** (level 1): the countdown turns amber at two days with a dispose hint; reduced motion: static amber text; sound: none.
- **Sale receipt** (level 2): net proceeds resolve and the lot empties; reduced motion: final net; sound: none.
- **First expired lot** (level 3, milestone once): the lot greys with `expired` and the disposal charge appears, then returns to level 1; reduced motion: static state; sound: none.

## Open questions

- Is a ten-day shelf life the right pressure, or should it vary more by recipe?
- Should packaging change price enough to matter, or is it cosmetic?
- Do students learn grade inheritance better from a warning or from a discounted receipt?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can start a batch, inspect a finished lot and sell it without JSON.
- [ ] The preview shows stems consumed, labour, expected output and shelf life.
- [ ] A bouquet made from cull stems is visibly discounted and never sells as premium.
- [ ] An expired lot cannot be sold, and the block explains disposal.
- [ ] The countdown is visible on the lot and in the workshop card.
- [ ] A player-entered price has no effect and the UI says so.
- [ ] A failed batch or sale leaves stems, cash and inventory unchanged.

## Core dependencies (out of scope)

- Bouquet and wreath recipe definitions (yields, costs, prices, shelf-life bands) are processing/catalog data.
- Shelf-life spoilage share, labour rate and the expiry block are engine rules.
- Grade preservation from source stems is engine truth.
- Finished-good market price and buyer availability come from the market systems.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The batch wizard is generic: it chooses the first action matching `process|batch|packag|...` (`processing-batch-wizard.tsx:36-41`) and never shows a bouquet or wreath recipe, its yield, labour or price band.
  - Shelf life is a fact only when the record already has it; a freshly made lot has no countdown, no amber warning at two days and no hard block message.
  - Inherited grade is invisible: a bouquet made from cull stems looks like any finished lot until its price disappoints.
  - The cooler gate (`market-channels.ts:763-773`) names `hold_flowers`, but the action catalog has no such verb, so the player is told to use something they cannot find.
  - Expired lots can only be disposed of through a raw tool; no card explains the disposal charge.
  - `postharvest` is an untyped `unknown` slice (`protocol.ts:956-960`), so graded lots, shelf life and spoiled flags never reach a typed component.
  - `suggestions.ts:97-341` never suggests finishing stems, selling before expiry or disposing a spoiled lot.
  - The AI cockpit has no notion of waste: it cannot say how many finished lots expired.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
