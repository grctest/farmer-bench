# Bouquets and wreaths (value-added flowers) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/61-flower-bouquet-value-added-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Processing desk hosts a Florist bench with grade mix, vase-life countdowns, cooler readings, a per-lot sale gate and a packing-line compare strip, and the guided batch wizard now has a lot picker, a capped quantity field and an estimate preview. But there is no workshop card, no recipe tile with labour and a price band, the quantity the wizard collects is deliberately not sent to `process_value_added_batch`, finished goods are booked and priced per kilogram rather than per piece, packaging is a raw unlabelled argument, disposal has no catalog verb, and no suggestion, tutorial or cockpit view connects stems to finished goods.

## What the prompt asks for

- A Flower Workshop card on the farmstead map with stems by grade, finished stock, the soonest expiry and today's finished-good price.
- A Finishing Bench of recipe tiles (bouquet, wreath) carrying a picture, input summary, labour minutes, output count, shelf life and a published price range.
- A batch dialog with a stem-lot picker capped by on-hand stems and grade requirement, a whole-batch quantity stepper, and a review of stems consumed, labour, expected output, shelf-life start, price range and cash before -> after, each projection tagged "(estimate)".
- Finished-lot cards with product name, inherited grade badge, quantity, made-on day, a days-and-hours shelf-life countdown, storage condition and a price preview.
- Package, hold-in-cooler and dispose-expired verbs as real, findable actions rather than engine-only tools.
- A sale dialog that prints the published price, the grade adjustment, quantity and net, and states that the player cannot re-price the lot.
- A recipe flow strip: stems -> finishing -> finished goods -> buyer, with each stage's cost and value.
- Warnings before commitment (stems, labour, output, shelf life, price range) and after (expires in two days, cull-stem discount, no cooler space).
- Recovery for an expired lot, a grade shortfall and a booked finishing crew, each with a next action.
- A teaching empty state and an AI cockpit production-versus-waste view of batches started, stems consumed, lots sold or wasted, and why.
- Accessibility: keyboard path, icon-plus-text grade and expiry, day-and-hour countdowns with a screen-reader sentence, text-described recipe tiles, reduced motion, and a 360 px layout with 44 px targets and no horizontal overflow.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Flower Workshop card with stems by grade, finished stock, next expiry | no | no | no | The farmstead board renders only field, herd, building and apiary cards (`farm-board.tsx:536-566`); the flower surface is a sub-card of Office > Processing (`processing-desk.tsx:821`) |
| Finishing bench with grade mix and shelf state | yes | yes | no | Grade mix bar and counts (`florist-bench.tsx:160-176`), per-lot `vase x of y d left` (`:243-260`), shelf by grade (`:443-452`) |
| Recipe tiles with labour, output count and price range | no | partial | no | No recipe tile. The lines are `bouquet`, `wreath`, `dried_flowers` with kg capacity, labour minutes per kg and a per-kg register (`value-added-processing.ts:157-195`); the bench reduces them to a 100 kg gross estimate (`florist-bench.tsx:453-488`) |
| Batch dialog with capped stem picker and estimate preview | partial | partial | no | Line, lot and quantity steps with the lot and remaining kg cap (`processing-batch-wizard.tsx:287-315`); the engine takes no quantity argument (`:139-156`); the preview is labelled estimate and lists line, batch, shelf life and gross (`:240-285`) |
| Finished-lot card with made-on day, inherited grade and countdown | partial | partial | no | Lot inspector shows source lot, made day/year, age, shelf days, output kg and grade (`processing-desk.tsx:372-386`); aging clock with bouquet 3-day amber / 1-day red (`processing-plan.ts:233`, `processing-desk.tsx:159-196`) |
| Package / hold in cooler / dispose as player verbs | no | partial | no | `packaged` is a real tool arg (`value-added-processing.ts:131`, `input-schema-fallbacks.ts:237-242`) but has no curated field or label; `hold_flowers` is a `manage_storage` option (`action-fields.ts:194`) behind the single `dry-grain` entry (`action-catalog.ts:833-840`); `dispose_expired_finished_good` is registered (`value-added-processing.ts:309-321`) but absent from the catalog |
| Sale at the published price, not player-set | partial | partial | no | Sale panel prints the register price read-only (`processing-desk.tsx:238-246`); the board quote is per kg while settlement applies grade haircuts (`market-channels.ts:1192-1244`) |
| Warnings before and after commitment | partial | partial | no | Capacity and quantity warnings only (`processing-batch-wizard.tsx:240-285`, `processing-plan.ts:566-580`); no cull-stem, no-cooler or expiry-before-start warning; cooler absence is stated after the fact (`florist-bench.tsx:399-437`) |
| Failure recovery with a next action | partial | partial | no | Sale gate names cooler and vase-life blocks (`flower-plan.ts:28-116`); expired finished goods get salvage or dispose guidance inside the line card (`processing-desk.tsx:247-281`); no grade-shortfall or crew-booked card |
| AI cockpit production versus waste | no | no | no | `/ai` shows jobs and a timeline (`AIScreen.tsx:421-441`, `697`); the generic decision trace on run detail groups calls by round (`decision-trace-panel.tsx:190-232`, `RunDetail.tsx:668`) with no batches, stems, sold or wasted summary |
| Teaching empty state | no | partial | no | The bench returns `null` with no lots and no active enterprise (`florist-bench.tsx:69-74`); Processing falls back to "No processing records match." (`processing-desk.tsx:844-848`) |

Legend: yes = the surface exists and is named for this feature; partial = reachable only through a generic tool form, a flat fact or a raw slice; no = nothing in the dashboard.

## Gaps

- The bench has no "Make" verb of its own: a bouquet is started from the generic Processing batch wizard (`processing-batch-wizard.tsx:21-371`), which never says "bouquet", shows no recipe, and cannot choose how many bouquets - the engine consumes a whole capacity-sized batch of the lot (`value-added-processing.ts:971`).
- The wizard collects a quantity, previews it, and then drops it for this tool: `pick(/quantity|qty/i, quantity)` runs only when `action.toolName !== 'process_value_added_batch'` (`processing-batch-wizard.tsx:148-153`). The preview at `:89-95` therefore shows a batch size the engine will not honour.
- The quantity field is a free number input (`type="number" step="any"`, `processing-batch-wizard.tsx:326-335`), not a whole-batch stepper; a fractional value passes `quantityValid` (`:84-88`) and is floored only inside the engine for flower lots (`value-added-processing.ts:975-980`).
- For flower bunch lots the preview cannot compute output or gross at all: `lotKg` is only passed for kg lots (`processing-batch-wizard.tsx:89-95`), so it warns "the engine converts it to kg" instead (`processing-plan.ts:559-565`). The value jump is invisible exactly on the flower lines.
- Finished goods are kilograms: the output lot is `unit: 'kg'` with product id `processed_<line>` (`value-added-processing.ts:1112-1131`), so the player never sees "24 bouquets" and the shelf-life clock is attached to a kg lot, not a piece.
- The ageing ladder is the only expiry pressure (`processing-plan.ts:225-236`), but there is no pre-batch warning, no expiry warning on the workshop surface, and the hard `EXPIRED_PRODUCT` block appears only when the sale is attempted (`value-added-processing.ts:900-908`, `market-channels.ts:876-894`).
- Inherited grade is shown once, in the line-card inspector (`processing-desk.tsx:380-383`), and the batch wizard's lot list prints the raw grade string without explaining that the finished good keeps it (`processing-batch-wizard.tsx:216-218`; inheritance at `value-added-processing.ts:1120-1128`).
- Packaging is a raw argument: the tool reads `packaged` (`value-added-processing.ts:131`) and the engine applies a 3c/kg cost and +7 shelf days (`:295-296`, `1025-1027`, `1075-1080`), but no curated field, label or hint explains it, so it appears only under "More arguments".
- Disposal is hidden: `dispose_expired_finished_good` exists with a disposal charge (`value-added-processing.ts:309-321`) but the catalog offers only `collect_waste` as "Dispose or compost waste" (`action-catalog.ts:825-832`), which is a container-return collection (`operations.ts:226-269`).
- No flower branch in suggestions (`buildSuggestions`, `suggestions.ts:103`) and no flower objective in the tutorial (`tutorial.ts:106-169`), so the first bouquet is discovered by browsing desks.
- The price ladder, packing strip and finished lot are three disconnected readings: haircuts at `florist-bench.tsx:489-526`, a hypothetical 100 kg gross at `:453-488`, and a register price per kg at `processing-desk.tsx:238-246`; none is attached to the lot being sold.
- The sale panel's quote is per kg with no grade line, while settlement applies the lot grade and channel premium (`market-channels.ts:1192-1244`), so the displayed number can differ from the payout.
- The AI cockpit cannot say how much finished stock spoiled or what it cost, so the model's waste is invisible (`decision-trace-panel.tsx:190-232`).

## Proposed UX

- **Flower Workshop card** on the Farmstead board beside the field cards: one compact line - grade dots with counts, finished pieces, `next expiry 2 d`, today's bouquet price - that opens a dedicated Workshop panel instead of a Processing sub-card.
- **Workshop header** with three tabs `Make`, `Finished`, `Sell`; the grade mix bar and cooler chip stay visible across all three so the shelf state is never a hidden tab.
- **Recipe tiles** for `Bouquet`, `Wreath` and `Dried`, each text-described: `Takes A/B/C bunches`, `40 min labour per kg`, `10 d shelf`, `$42/kg register`, plus a per-piece estimate from the catalog net weight per bunch (`flower-contract.ts:57`, `94`). A tile with no accepted stems is disabled with `Needs flower bunches - you have none`.
- **Batch dialog** in three calm steps: stem lot (grade, bunches, vase days, made-on day); how many bunches (stepper capped by the lot and the line's remaining kg, showing the kg it converts to); review with stems in, labour minutes, expected kg and pieces, shelf-life start, register estimate and cash before -> after. One batch never starts from a single click.
- **Finished lot card** per batch: `Bouquet`, inherited grade badge with `from A stems`, `18 pieces`, `made day 182`, `5 of 10 days left` (amber at 3, red at 1), cooler condition, and the verbs `Package`, `Hold in cooler`, `Sell`, `Dispose` when expired.
- **Sale dialog** keeps the ladder visible: base `$42/kg`, grade line with its percent, standing line, net, and a read-only price row with `The buyer sets the price; you cannot re-price this lot`. The receipt stays in-dialog with the net and the pieces left.
- **Warnings**: before a batch `This uses your whole A-grade stock`; after `Expires in 2 days`, `Made from cull stems - the cull haircut applies`, `No cooler: vase life runs faster`.
- **Recovery cards**: expired -> `Dispose for $X` and `What went wrong`; grade short -> `Pick another recipe` with the nearest feasible one; capacity gone -> `Queue for tomorrow`.
- **Empty state**: "No finished goods yet. Bunch your stems at the bench to make your first bouquet" with one `Make a bouquet` button.
- **AI cockpit strip** under the trace: `2 batches · 40 stems in · 24 sold · 4 wasted (2 expired lots, $18 lost)`, each figure linking to its call.

## Data and server needs

- Project recipe rows beside `lineCatalog` in `ValueAddedDeskView` (`protocol.ts:3057-3084`): input product, kg per batch, labour minutes, shelf-life band, register price and net weight per bunch so a per-piece count is honest.
- Add `inheritedFromLotId`, `inheritedGrade` and `initialShelfLifeDays` to `ProcessingBatchView` (`protocol.ts:3021-3040`); made-on day and output grade are already there.
- Return a typed batch receipt in the tool result: consumed bunches, consumed kg, labour cents, energy cents, output kg, shelf-life date and estimate cents, so the receipt stage can itemize instead of printing arbitrary `*Cents` keys (`action-dialog.tsx:1043-1134`).
- Add `package_finished_good` and `dispose_expired_finished_good` to `action-catalog.ts` with argument hints in `action-fields.ts`; expose `hold_flowers` as its own catalog entry instead of a hidden `manage_storage` option (`action-fields.ts:194`, `action-catalog.ts:833-840`).
- Give `process_value_added_batch` a quantity argument, or remove the wizard's quantity step for it (`processing-batch-wizard.tsx:139-156`).
- Publish the cooler capacity used and free, and the per-day decay, so "no cooler space" is a number rather than a mood.

## Accessibility

- Keyboard path: Workshop card -> `Make` -> recipe tile -> stem lot -> bunch count -> review -> confirm, with focus trapped in the dialog and returned to the tile on close (`action-dialog.tsx:166`, `282-285`).
- Grade and expiry always pair icon with word (`A`, `cull`, `expired`), never colour alone; the grade mix bar is duplicated by its text list (`florist-bench.tsx:172-174`).
- The countdown is written in days and hours and mirrored as a sentence in an `aria-live="polite"` region when it crosses the two-day threshold; today it is whole days only (`processing-desk.tsx:575-577`).
- Money, stems and pieces use tabular figures with units; the price range reads `$8-$10 per bunch` and estimates carry the word "(estimate)" (`processing-batch-wizard.tsx:252-256`).
- Reduced motion turns the bouquet assembly into an instant card and countdown; no meaning depends on it.
- At 360 px the recipe tiles stack in one column, the batch dialog becomes a bottom sheet with sticky actions, and the stepper, wrap picker and lot rows keep 44 px targets (the shared `sm` button is 28 px, `button.tsx:25`).

## Player mental model and learnability

- **Prerequisites:** the student knows a flower lot is counted in bunches, that stems carry a grade, and that a processing line turns an input lot into a finished product.
- **Likely misconception:** a bouquet is automatically worth more. Shelf life starts at the batch, and the finished lot keeps the source grade, so the countdown and the grade badge must be on the card from the first second.
- **First success:** make one bouquet from A-grade stems, read `9 of 10 days left`, and sell it before it wilts.
- **Teaching order:** read the grade mix, pick a recipe, preview stems and shelf life, run the batch, package and sell, then meet one expired lot deliberately.
- **Safe practice:** the first bouquet is a small batch on a line with spare capacity, sold the same day; a refused sale leaves stems, cash and inventory unchanged.

## Usability risks

- **Letting finished goods expire on the shelf** - prevention: countdown on the lot, the workshop card and an amber warning at three days; recovery: `Sell now` or `Dispose` with the charge shown first.
- **Selling a cull-stem bouquet as premium** - prevention: the inherited grade badge and the haircut line in the sale ladder; recovery: the receipt prints the settled net with the grade line.
- **Starting a batch with no accepted stems** - prevention: the recipe tile states the accepted grades and the picker caps at on-hand; recovery: `Pick another recipe` names the nearest feasible line.
- **Trust risk: the batch preview showing a size the engine ignores** - prevention: the wizard's quantity must reach the tool or be removed; recovery: the receipt prints consumed kg and the source remainder (`value-added-processing.ts:1165-1188`).
- **Trust risk: the board quote reading as the payout** - prevention: the board marks the finished-good quote an estimate and the sale dialog prints `settlement applies the grade haircut`; recovery: the receipt compares estimate and settled net.
- **Packaging or disposal that cannot be found** - prevention: both are catalog verbs on the finished lot with their cost and shelf-life effect; recovery: the expired block links straight to disposal with its charge.

## Emotional experience and pacing

- **Before:** creative anticipation - a field of stems and a bench that promises gifts.
- **During:** focused craft as stems, labour and shelf life compete; the review step is the calm decision surface.
- **After:** pride in a premium piece; a small, honest loss when something wilts.
- **Peak and ending:** the finished card appearing with its grade badge is the peak; the sale receipt before expiry is the ending. Remove the feeling that wilting is sudden or unfair by showing the clock early.

## Juice and feedback moments

- **Batch complete** (level 2): the bouquet card assembles while the countdown starts; reduced motion: instant card and countdown; sound: ribbon pull, opt-in.
- **Shelf-life warning** (level 1): the countdown turns amber at three days with the dispose hint; reduced motion: static amber text; sound: none.
- **Sale receipt** (level 2): net proceeds count up and the lot empties; reduced motion: final net; sound: none.
- **First expired lot** (level 3, once): the lot greys with `expired` and the charge appears; reduced motion: static state; sound: none.

## Open questions

- Is the ten-day bouquet shelf life the right pressure, or should it vary by recipe and cooler state?
- Should the per-piece count be the primary unit on the bench, with kg kept only as the engine's batch basis?
- Do students learn grade inheritance better from a pre-batch warning or from a discounted receipt?

## Acceptance criteria

- [ ] A student can start a batch, inspect a finished lot and sell it without reading JSON or a tool name.
- [ ] The preview shows stems consumed, labour, expected output, shelf-life start and price range before the batch starts.
- [ ] A bouquet made from cull stems is visibly discounted and never sells as premium.
- [ ] An expired lot cannot be sold, and the block explains the disposal option and its charge.
- [ ] The shelf-life countdown is visible on the lot and in the workshop card.
- [ ] The published price is used; a player-entered price has no effect and the UI says so.
- [ ] Packaging and cooler holding are reachable from the finished lot with their cost and shelf-life effect.
- [ ] Every batch and sale appears in the journal/inbox and can be inspected.
- [ ] A failed batch or sale leaves stems, cash and inventory unchanged.
- [ ] No raw tool name, JSON or lot id appears on the bench; stem lots and finished lots are chosen by name, grade and quantity.
- [ ] Every number is bounded and unit-labelled: batch size is whole and capped by stems and capacity, countdowns show days and hours, and a price range is tagged "(estimate)".
- [ ] Current state sits beside the choice: stems by grade on hand, cooler space and cash before -> after in the batch dialog.
- [ ] The batch dialog ends in an in-dialog receipt (stems consumed, labour posted, output with shelf-life date) with "Do another" and "Done".
- [ ] A 360 px render of the bench and both dialogs has no horizontal overflow and passes axe with no serious/critical findings.

## Core dependencies (out of scope)

- Bouquet and wreath recipe definitions (yields, costs, published prices, shelf-life bands) are processing/catalog data (`value-added-processing.ts:157-195`); the UI renders them.
- Shelf-life spoilage share, labour rate and the expiry block are engine rules (`value-added-processing.ts:288-299`); the UX shows the outcome.
- Grade preservation from source stems is engine truth (`value-added-processing.ts:1120-1128`); the UI displays the inherited grade.
- The finished-good market price and buyer availability come from the market systems (`market-channels.ts:1192-1244`).
